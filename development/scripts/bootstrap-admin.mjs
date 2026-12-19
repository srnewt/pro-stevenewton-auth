import {parseArgs} from 'node:util';
import {initializeApp,applicationDefault,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
const {values:v}=parseArgs({options:{project:{type:'string'},site:{type:'string'},email:{type:'string'},apply:{type:'boolean',default:false},confirm:{type:'string'}}});
if(!v.project||!v.site||!v.email||!/^[a-zA-Z0-9_-]{1,128}$/.test(v.site))throw new Error('Usage: node scripts/bootstrap-admin.mjs --project PROJECT --site SITE --email VERIFIED_ADMIN_EMAIL [--apply --confirm PROJECT]');
if(v.apply&&v.confirm!==v.project)throw new Error('Explicit project confirmation required for writes.');
const demo=v.project.startsWith('demo-');
const firestoreHost=process.env.FIRESTORE_EMULATOR_HOST,authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(demo?(!['127.0.0.1:8180','localhost:8180'].includes(firestoreHost)||!['127.0.0.1:9199','localhost:9199'].includes(authHost)):Boolean(firestoreHost||authHost))throw new Error('Demo projects must use both local emulators, production must use neither.');
const app=initializeApp(demo?{projectId:v.project}:{projectId:v.project,credential:applicationDefault()});
try {
  const user=await getAuth(app).getUserByEmail(v.email);
  if(!user.emailVerified||user.disabled)throw new Error('Initial administrator must be an existing, enabled and email-verified Auth identity.');
  const db=getFirestore(app),site=db.doc(`sites/${v.site}`),member=site.collection('members').doc(user.uid),profile=site.collection('profiles').doc(user.uid);
  // Read-only by default. No credentials, UID or personal address are printed.
  const [s,m,p]=await Promise.all([site.get(),member.get(),profile.get()]);
  if(s.exists&&typeof s.get('enabled')!=='boolean')throw new Error('Existing site has an unrecognized schema. Review manually.');
  if(m.exists&&(m.get('role')!=='admin'||m.get('status')!=='active'))throw new Error('Existing membership is not an active administrator. Refusing to overwrite it.');
  console.log(JSON.stringify({project:v.project,site:v.site,verifiedExistingAuthUser:true,siteExists:s.exists,adminExists:m.exists,profileExists:p.exists,willWrite:v.apply}));
  if(v.apply){
    // Do not enable a new site's public or private access as a side effect of bootstrap.
    const stamp={createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
    const batch=db.batch();if(!s.exists)batch.create(site,{enabled:false});if(!m.exists)batch.create(member,{role:'admin',status:'active',tier:3,expiresAt:null,...stamp});if(!p.exists)batch.create(profile,{email:user.email,displayName:user.displayName??'',...stamp});if(!s.exists||!m.exists||!p.exists)await batch.commit();
    console.log('Bootstrap complete. New site stays disabled pending explicit activation.');
  }
}finally{await deleteApp(app)}
