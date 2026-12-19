import { readFileSync } from 'node:fs';
import { before, beforeEach, after, test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp, Timestamp } from 'firebase/firestore';

let env;
const site = 'bsh-personal';
const base = `sites/${site}`;
const other = 'sites/other-site';
const now = Timestamp.fromMillis(1000);
const stamp = {createdAt: now, updatedAt: now};
const times = () => ({createdAt: serverTimestamp(), updatedAt: serverTimestamp()});
const membership = (role, tier, status='active', expiresAt=null) => ({role,tier,status,expiresAt,...stamp});
const ctx = (uid, verified=true) => env.authenticatedContext(uid,{email_verified:verified}).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const ref = (db,p) => doc(db,p);
const member = (db,u) => ref(db,`${base}/members/${u}`);
const body = (db,id) => ref(db,`${base}/bodies/${id}`);
const submission = (db,u,id) => ref(db,`${base}/members/${u}/submissions/${id}`);

before(async()=>{
  if(!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Refusing to run without local Firestore emulator');
  env=await initializeTestEnvironment({projectId:'demo-membership',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
});
after(async()=>{await env?.cleanup()});
beforeEach(async()=>{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c=>{
    const db=c.firestore();
    const seed={
      [base]:{enabled:true},[other]:{enabled:true},
      [`${base}/members/admin`]:membership('admin',3),
      [`${base}/members/alice`]:membership('member',1),
      [`${base}/members/bob`]:membership('member',0),
      [`${base}/members/revoked`]:membership('member',3,'revoked'),
      [`${base}/members/expired`]:membership('member',3,'active',now),
      [`${other}/members/outsider`]:membership('admin',3),
      [`${base}/catalog/premium`]:{title:'Premium',teaser:'Safe',slug:'premium',coverUrl:'',published:true,publicAccess:false,requiredTier:1,...stamp},
      [`${base}/catalog/free`]:{title:'Free',teaser:'Safe',slug:'free',coverUrl:'',published:true,publicAccess:true,requiredTier:0,...stamp},
      [`${base}/catalog/draft`]:{title:'Draft',published:false,publicAccess:true,requiredTier:0,...stamp},
      [`${base}/bodies/premium`]:{text:'Private',...stamp},[`${base}/bodies/free`]:{text:'Public',...stamp},[`${base}/bodies/draft`]:{text:'Draft',...stamp},
      [`${base}/forms/intake`]:{title:'Intake',instructions:'Text',published:true,...stamp},
      [`${base}/members/alice/submissions/example`]:{formId:'intake',responseText:'Private response',status:'submitted',...stamp},
      [`${base}/members/alice/feedback/example`]:{submissionId:'example',message:'Private review',...stamp}
    };
    await Promise.all(Object.entries(seed).map(([p,d])=>setDoc(ref(db,p),d)));
  });
});
test('public catalog query and public body only',async()=>{
  const db=guest();
  await assertSucceeds(getDocs(query(collection(db,`${base}/catalog`),where('published','==',true))));
  await assertSucceeds(getDoc(body(db,'free')));
  await assertFails(getDoc(body(db,'premium')));
  await assertFails(getDoc(body(db,'draft')));
});
test('premium access requires verified, active and eligible member',async()=>{
  await assertSucceeds(getDoc(body(ctx('alice'),'premium')));
  for(const [uid,verified] of [['bob',true],['alice',false],['revoked',true],['expired',true],['outsider',true]]) await assertFails(getDoc(body(ctx(uid,verified),'premium')));
});
test('only own membership and pending registration, no self elevation',async()=>{
  const db=ctx('newuser');
  await assertSucceeds(setDoc(member(db,'newuser'),{role:'member',status:'pending',tier:0,expiresAt:null,...times()}));
  await assertFails(updateDoc(member(db,'newuser'),{role:'admin',status:'active',tier:3,updatedAt:serverTimestamp()}));
  await assertFails(getDoc(member(db,'alice')));
  await assertFails(setDoc(member(db,'other'),{role:'member',status:'pending',tier:0,expiresAt:null,...times()}));
});
test('admin can approve and revoke member, but not create another admin',async()=>{
  const db=ctx('admin');
  await assertSucceeds(updateDoc(member(db,'bob'),{tier:2,updatedAt:serverTimestamp()}));
  await assertSucceeds(getDoc(body(ctx('bob'),'premium')));
  await assertSucceeds(updateDoc(member(db,'bob'),{status:'revoked',updatedAt:serverTimestamp()}));
  await assertFails(getDoc(body(ctx('bob'),'premium')));
  await assertFails(updateDoc(member(db,'bob'),{role:'admin',updatedAt:serverTimestamp()}));
});
test('private submission and feedback isolated from other users and sites',async()=>{
  await assertSucceeds(getDoc(submission(ctx('alice'),'alice','example')));
  await assertSucceeds(getDoc(submission(ctx('admin'),'alice','example')));
  for(const uid of ['bob','outsider','revoked']) await assertFails(getDoc(submission(ctx(uid),'alice','example')));
  await assertFails(getDoc(ref(ctx('bob'),`${base}/members/alice/feedback/example`)));
});
test('submission ownership, valid form, allowed fields and workflow',async()=>{
  const db=ctx('alice');const payload={formId:'intake',responseText:'Answer',status:'draft',...times()};
  await assertSucceeds(setDoc(submission(db,'alice','new'),payload));
  await assertFails(setDoc(submission(db,'bob','new'),payload));
  await assertFails(setDoc(submission(db,'alice','bad'),{...payload,admin:true}));
  await assertFails(setDoc(submission(db,'alice','unknown'),{...payload,formId:'unknown'}));
  await assertSucceeds(updateDoc(submission(db,'alice','new'),{status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(submission(db,'alice','new'),{responseText:'tampered',updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(submission(ctx('admin'),'alice','new'),{status:'reviewed',updatedAt:serverTimestamp()}));
});
test('private fields cannot be added to public catalog documents',async()=>{
  const db=ctx('admin');
  await assertFails(updateDoc(ref(db,`${base}/catalog/premium`),{privateBody:'leak',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(ref(ctx('alice'),`${base}/catalog/premium`),{publicAccess:true,updatedAt:serverTimestamp()}));
});
test('unmatched paths are denied',async()=>{
  await assertFails(setDoc(ref(ctx('admin'),'unexpected/path'),{secret:'x'}));
});
