import { initializeApp, getApps, type FirebaseOptions } from 'firebase/app';
import { getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, reload, type User } from 'firebase/auth';
import { getFirestore, initializeFirestore, connectFirestoreEmulator, doc, getDocFromServer, setDoc, serverTimestamp, onSnapshot, type Timestamp, type Unsubscribe } from 'firebase/firestore';
import { workspaceApi } from "./workspaceApi";
import { assertId } from "./ids";



export type Member = { role: 'member'|'admin'; status: 'pending'|'active'|'suspended'|'revoked'; tier: number; expiresAt: Timestamp|null };
export type PortalState = { kind: 'loading'|'guest'|'unverified'|'unregistered'|'pending'|'denied'|'active'|'error'; user?:User; member?:Member; error?:string };
export type Config = { firebase:FirebaseOptions; siteId:string; emulator?:boolean };
export function message(error:unknown):string {
  const code = typeof error==='object' && error && 'code' in error ? String(error.code):'';
  if(code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Unable to sign in with those credentials.';
  if(code.includes('email-already-in-use')) return 'An account already exists. Sign in or reset your password.';
  if(code.includes('weak-password')) return 'Choose a stronger password.';
  if(code.includes('too-many-requests')) return 'Too many attempts. Try again later.';
  if(code.includes('permission-denied')) return 'You do not have permission to access this content.';
  return 'The request could not be completed. Check your connection and try again.';
}
const emulatorApps=new Set<string>();

export function createPortal({firebase,siteId,emulator=false}:Config) {
  assertId(siteId);
  if(!firebase.apiKey || !firebase.projectId || !firebase.authDomain || !firebase.appId) throw new Error('Firebase web configuration is incomplete.');
  // Only public Firebase web configuration is accepted, never service-account credentials.
  const name = `membership-${firebase.projectId}-${firebase.appId}`;
  const app=getApps().find(a=>a.name===name) ?? initializeApp(firebase,name);
  const auth=getAuth(app);
  // Framer preview can run behind a buffering proxy. Close the transport response
  // after each server event rather than relying on a continuously open stream.
  // Use the same settings on repeated initialization; emulators retain their default transport.
  const db=emulator?getFirestore(app):initializeFirestore(app,{experimentalForceLongPolling:true,experimentalAutoDetectLongPolling:false});
  if (emulator && firebase.projectId!=="demo-membership") throw new Error("Emulator mode requires a demo project.");
  if (emulator && !emulatorApps.has(name)) { connectAuthEmulator(auth,"http://127.0.0.1:9199",{disableWarnings:true});connectFirestoreEmulator(db,"127.0.0.1",8180);emulatorApps.add(name); }
  if (!emulator && emulatorApps.has(name)) throw new Error("Demo app cannot connect to a live service.");

  const membership=(uid:string)=>doc(db,'sites',siteId,'members',uid);
  const showMember=(user:User,member?:Member):PortalState=>{
    if(!member) return {kind:'unregistered',user};
    if(member.status==='pending') return {kind:'pending',user,member};
    if(member.status!=='active' || (member.expiresAt && member.expiresAt.toMillis()<=Date.now())) return {kind:'denied',user,member};
    return {kind:'active',user,member};
  };
  function subscribe(next:(state:PortalState)=>void):Unsubscribe {
    let stop:Unsubscribe|undefined, seq=0, timer:ReturnType<typeof setTimeout>|undefined, connectionTimer:ReturnType<typeof setTimeout>|undefined, connectionTimedOut=false;
    const clearConnectionTimer=()=>{clearTimeout(connectionTimer);connectionTimer=undefined;connectionTimedOut=false;};
    const waitForServer=(run:number,user?:User)=>{
      if(connectionTimer!==undefined)return;
      connectionTimer=setTimeout(()=>{if(run===seq){connectionTimedOut=true;next({kind:'error',user,error:'Unable to reach the membership service. Check your connection, then retry.'});}},15000);
    };
    waitForServer(seq,auth.currentUser??undefined);
    const unsubscribe=onAuthStateChanged(auth,async user=>{
      const run=++seq; stop?.(); clearTimeout(timer); clearConnectionTimer(); next({kind:'loading'});
      if(!user){next({kind:'guest'});return;}
      waitForServer(run,user);
      try {
        await reload(user);
        if(run!==seq)return;
        if(!user.emailVerified){clearConnectionTimer();next({kind:'unverified',user});return;}
        // A refreshed ID token contains the verified-email claim used by the rules.
        await user.getIdToken(true);
        if(run!==seq)return;
        stop=onSnapshot(membership(user.uid),{includeMetadataChanges:true},snap=>{
          if(run!==seq)return;
          clearTimeout(timer);
          // Cached membership is not an authorization signal. Never show stale private data.
          if(snap.metadata.fromCache || snap.metadata.hasPendingWrites){if(!connectionTimedOut)next({kind:'loading'});waitForServer(run,user);return;}
          clearConnectionTimer();
          const m=snap.exists()?snap.data() as Member:undefined;
          next(showMember(user,m));
          if(m?.expiresAt && m.status==='active') {
            const delay=m.expiresAt.toMillis()-Date.now();
            if(delay>0 && delay<=2147483647) timer=setTimeout(()=>{if(run===seq)next({kind:'denied',user,member:m});},delay);
          }
        },error=>{if(run===seq){clearConnectionTimer();clearTimeout(timer);next({kind:'error',user,error:message(error)});}});
      } catch(error) { if(run===seq){clearConnectionTimer();next({kind:'error',user,error:message(error)});} }
    });
    return ()=>{seq++;stop?.();clearTimeout(timer);clearConnectionTimer();unsubscribe();};
  }
  return {
    subscribe, auth, workspace: workspaceApi(db,auth,siteId),
    async login(email:string,password:string){await signInWithEmailAndPassword(auth,email.trim(),password);},
    async register(email:string,password:string){const {user}=await createUserWithEmailAndPassword(auth,email.trim(),password);await sendEmailVerification(user);},
    async recovery(email:string){await sendPasswordResetEmail(auth,email.trim());},
    async resend(){if(auth.currentUser)await sendEmailVerification(auth.currentUser);},
    async logout(){await signOut(auth);},
    async requestMembership(){const user=auth.currentUser;if(!user)throw new Error('Sign in first.');await reload(user);if(!user.emailVerified)throw new Error('Verify your email first.');await user.getIdToken(true);const target=membership(user.uid);const existing=await getDocFromServer(target);if(!existing.exists())await setDoc(target,{role:'member',status:'pending',tier:0,expiresAt:null,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});const api=workspaceApi(db,auth,siteId);if(!(await api.profile()))await api.saveProfile('');},
    async getContent(id:string){assertId(id);const snap=await getDocFromServer(doc(db,'sites',siteId,'bodies',id));if(!snap.exists())throw new Error('Content unavailable.');return String(snap.data().text??'');}
  };
}
