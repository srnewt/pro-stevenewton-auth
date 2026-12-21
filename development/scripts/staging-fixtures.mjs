// Intentionally restricted to the dedicated staging project, or the two local emulators.
// This script never creates, verifies, or edits an identity in the production project.
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {initializeApp,applicationDefault,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
export const SITE='bsh-staging';
const STAGE='bsh-membership-staging', DEMO='demo-membership';
const actors=[
  {uid:'bsh-fixture-admin',email:'bsh-fixture-admin@example.invalid',role:'admin',tier:3,status:'active'},
  {uid:'bsh-fixture-pro',email:'bsh-fixture-pro@example.invalid',role:'member',tier:1,status:'active'},
  {uid:'bsh-fixture-free',email:'bsh-fixture-free@example.invalid',role:'member',tier:0,status:'active'},
  {uid:'bsh-fixture-applicant',email:'bsh-fixture-applicant@example.invalid',role:'member',tier:0,status:null},
];
export function validateTarget(project,confirm,apply,env=process.env){
 const auth=env.FIREBASE_AUTH_EMULATOR_HOST,db=env.FIRESTORE_EMULATOR_HOST;
 const demo=project===DEMO && ['localhost:9199','127.0.0.1:9199'].includes(auth) && ['localhost:8180','127.0.0.1:8180'].includes(db);
 if(!(demo || (project===STAGE&&!auth&&!db))) throw new Error('Refusing any project except the isolated staging project or the two local emulators.');
 if(apply&&confirm!==project)throw new Error('Exact project confirmation is required to write.');
 return demo;
}
export async function seedFixtures({auth,db,apply=false,passwords={}}){
 const site=db.doc(`sites/${SITE}`),stamp=()=>({createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});
 const planned=[];
 for(const a of actors){
   let existing;
   try{existing=await auth.getUser(a.uid)}catch(e){if(e.code!=='auth/user-not-found')throw e;}
   if(existing && (existing.email!==a.email||existing.disabled||!existing.emailVerified))throw new Error('Unexpected identity at reserved synthetic UID; refusing any edits.');
   if(!existing){try{await auth.getUserByEmail(a.email);throw new Error('Synthetic email belongs to a different UID; refusing any edits.')}catch(e){if(e.code!=='auth/user-not-found')throw e;}}
   if(apply&&!existing&&!(typeof passwords[a.uid]==='string'&&passwords[a.uid].length>=20))throw new Error('Missing strong synthetic fixture password.');
   planned.push({actor:a,existing});
 }
 const snapshot=await site.get();
 if(snapshot.exists&&snapshot.get('enabled')!==true)throw new Error('Existing staging site is not enabled; inspect intentionally rather than overwriting.');
 const records=[
   {ref:site.collection('catalog').doc('premium'),data:{title:'Synthetic premium article',slug:'premium',teaser:'Synthetic public teaser',coverUrl:'',published:true,publicAccess:false,requiredTier:1}},
   {ref:site.collection('bodies').doc('premium'),data:{text:'Synthetic private article. No real client information.'}},
   {ref:site.collection('forms').doc('intake'),data:{title:'Synthetic intake',instructions:'Describe your goals for the test.',published:true,fields:[{label:'Goal',type:'text',required:true,options:[]},{label:'Focus',type:'dropdown',required:true,options:['Foundations','Enterprise','Leadership']}]}},
 ];
 for(const {actor:a} of planned){if(a.status){records.push({ref:site.collection('members').doc(a.uid),data:{role:a.role,tier:a.tier,status:a.status,expiresAt:null}},{ref:site.collection('profiles').doc(a.uid),data:{email:a.email,displayName:`Synthetic ${a.uid.split('-').at(-1)}`}})}}
 // Existing docs are preserved after the initial seed. Never overwrite test results or a changed membership.
 const docs=await Promise.all(records.map(async r=>({...r,exists:(await r.ref.get()).exists})));
 const missing=docs.filter(d=>!d.exists);
 if(apply){
   for(const {actor:a,existing} of planned)if(!existing)await auth.createUser({uid:a.uid,email:a.email,password:passwords[a.uid],emailVerified:true});
   const batch=db.batch();if(!snapshot.exists)batch.create(site,{enabled:true});for(const d of missing)batch.create(d.ref,{...d.data,...stamp()});
   if(!snapshot.exists||missing.length)await batch.commit();
 }
 return {site:SITE,apply,identitiesToCreate:planned.filter(p=>!p.existing).length,documentsToCreate:missing.length+(snapshot.exists?0:1)};
}
async function main(){
 const {values:v}=parseArgs({options:{project:{type:'string'},apply:{type:'boolean',default:false},confirm:{type:'string'}}});
 const demo=validateTarget(v.project,v.confirm,v.apply); const app=initializeApp(demo?{projectId:v.project}:{projectId:v.project,credential:applicationDefault()});
 try{const passwords=Object.fromEntries(actors.map(a=>[a.uid,process.env[`BSH_FIXTURE_${a.uid.split('-').at(-1).toUpperCase()}_PASSWORD`]]));console.log(JSON.stringify(await seedFixtures({auth:getAuth(app),db:getFirestore(app),apply:v.apply,passwords})));}finally{await deleteApp(app)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error('Fixture setup failed:',e.code??e.message);process.exitCode=1;});
