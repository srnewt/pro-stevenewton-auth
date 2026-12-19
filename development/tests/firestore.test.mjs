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
const ctx = (uid, verified=true) => env.authenticatedContext(uid,{email_verified:verified,email:`${uid}@example.test`}).firestore();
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
test('verified pending profiles bind to real Auth email and cannot be read by other members',async()=>{
  const db=ctx('newuser');
  await assertSucceeds(setDoc(member(db,'newuser'),{role:'member',status:'pending',tier:0,expiresAt:null,...times()}));
  const p=ref(db,`${base}/profiles/newuser`);
  await assertFails(setDoc(p,{displayName:'New user',email:'fake@example.test',...times()}));
  await assertSucceeds(setDoc(p,{displayName:'New user',email:'newuser@example.test',...times()}));
  await assertSucceeds(getDoc(p));
  await assertSucceeds(getDoc(ref(ctx('admin'),`${base}/profiles/newuser`)));
  await assertFails(getDoc(ref(ctx('bob'),`${base}/profiles/newuser`)));
  await assertFails(updateDoc(p,{email:'fake@example.test',updatedAt:serverTimestamp()}));
});
test('site disable blocks previously entitled user and scopes administrator',async()=>{
  await env.withSecurityRulesDisabled(c=>updateDoc(ref(c.firestore(),base),{enabled:false}));
  await assertFails(getDoc(member(ctx('alice'),'alice')));
  await assertFails(getDoc(body(ctx('alice'),'premium')));
  await assertFails(getDoc(body(guest(),'free')));
  await assertFails(getDocs(collection(ctx('admin'),`${base}/members`)));
});
test('only scoped administrator can create and update assignments and feedback',async()=>{
  const a=ref(ctx('admin'),`${base}/members/alice/assignments/new`);
  const assignment={title:'Task',prompt:'Private instructions',dueAt:null,status:'open',...times()};
  await assertSucceeds(setDoc(a,assignment));
  await assertSucceeds(getDoc(ref(ctx('alice'),`${base}/members/alice/assignments/new`)));
  await assertFails(getDoc(ref(ctx('bob'),`${base}/members/alice/assignments/new`)));
  await assertFails(updateDoc(ref(ctx('alice'),`${base}/members/alice/assignments/new`),{status:'completed',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(ref(ctx('outsider'),`${base}/members/alice/assignments/new`),{status:'completed',updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(a,{status:'completed',updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(ref(ctx('admin'),`${base}/members/alice/feedback/new`),{submissionId:'example',message:'Private review',...times()}));
  await assertFails(setDoc(ref(ctx('admin'),`${base}/members/bob/feedback/new`),{submissionId:'example',message:'Wrong owner',...times()}));
  await assertFails(setDoc(ref(ctx('alice'),`${base}/members/alice/feedback/new2`),{submissionId:'example',message:'Self review',...times()}));
});
test('configurable forms enforce required and typed answers and immutable schema',async()=>{
  const fields=[{label:'Name',type:'text',required:true,options:[]},{label:'Description',type:'longText',required:false,options:[]},{label:'Category',type:'dropdown',required:true,options:['A','B']},{label:'Acknowledgment',type:'checkbox',required:true,options:[]},{label:'Date',type:'date',required:true,options:[]}];
  const adminDb=ctx('admin');await assertSucceeds(setDoc(ref(adminDb,`${base}/forms/structured`),{title:'Structured',instructions:'Complete fields',published:true,fields,...times()}));
  const db=ctx('alice'),target=submission(db,'alice','structured');
  const payload={formId:'structured',responseText:'',formFields:fields,answers:[null,null,null,null,null],status:'draft',...times()};
  await assertSucceeds(setDoc(target,payload));
  await assertFails(updateDoc(target,{status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{answers:['Name','Long','Fake',true,'2026-12-19'],status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{answers:['Name','Long','A',false,'2026-12-19'],status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{answers:['Name','Long','A',true,'not-date'],status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(target,{formFields:fields.slice(0,1),answers:['Name'],status:'submitted',updatedAt:serverTimestamp()}));
  await assertFails(setDoc(submission(db,'alice','bypass'),{formId:'structured',responseText:'bypass',status:'submitted',...times()}));
  await assertSucceeds(updateDoc(target,{answers:['Name','Long','A',true,'2026-12-19'],status:'submitted',updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(submission(adminDb,'alice','structured'),{status:'reviewed',updatedAt:serverTimestamp()}));
  await assertFails(getDoc(submission(ctx('bob'),'alice','structured')));
});
test('owner-only collection queries match the workspace data layer',async()=>{
  const db=ctx('alice');
  await assertSucceeds(getDocs(query(collection(db,`${base}/forms`),where('published','==',true))));
  for(const name of ['submissions','assignments','feedback'])await assertSucceeds(getDocs(collection(db,`${base}/members/alice/${name}`)));
  await assertFails(getDocs(collection(db,`${base}/members/bob/submissions`)));
  await assertSucceeds(getDocs(collection(ctx('admin'),`${base}/members`)));
  await assertSucceeds(getDocs(collection(ctx('admin'),`${base}/profiles`)));
});
test('maximum structured form stays within Firestore rule evaluation limits',async()=>{
  const fields=Array.from({length:5},(_,i)=>({label:`Question ${i+1}`,type:'dropdown',required:true,options:Array.from({length:4},(_,j)=>`Option ${j+1}`)}));
  await assertSucceeds(setDoc(ref(ctx('admin'),`${base}/forms/max`),{title:'Maximum',instructions:'Bounded choices',published:true,fields,...times()}));
  await assertSucceeds(setDoc(submission(ctx('alice'),'alice','max'),{formId:'max',responseText:'',formFields:fields,answers:Array(5).fill('Option 1'),status:'submitted',...times()}));
});
test('dropdown definition rejects invalid options and extra properties',async()=>{
 const db=ctx('admin'); const target=ref(db,`${base}/forms/invalid`); const f={label:'Choose',type:'dropdown',required:true,options:['A','B']};
 for(const options of [[1,'B'],['A','A'],['','B'],['A|B'],Array(5).fill('A')])await assertFails(setDoc(target,{title:'Invalid',instructions:'',published:true,fields:[{...f,options}],...times()}));
 await assertFails(setDoc(target,{title:'Invalid',instructions:'',published:true,fields:[{...f,unexpected:true}],...times()}));
});
