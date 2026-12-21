// Offline Notion export manifest -> safe Firestore catalog + body. No Notion token required.
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {projectCatalog} from '../src/catalogSync.mjs';
const MAX_RECORDS=50;
const allowed=new Set(['notionPageId','title','slug','teaser','coverUrl','published','publicAccess','requiredTier','bodyText','confirmPublicBody']);
export function parseExport(records){
 if(!Array.isArray(records)||!records.length||records.length>MAX_RECORDS)throw new Error('Supply an array of 1–50 exported pages.');
 const plan=records.map(r=>{
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!allowed.has(k)))throw new Error('Unsupported manifest field; use the explicit export schema.');
   if(typeof r.notionPageId!=='string'||!/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(r.notionPageId))throw new Error('Invalid Notion page ID.');
   if(typeof r.title!=='string'||!r.title.trim()||typeof r.published!=='boolean'||typeof r.bodyText!=='string'||r.bodyText.length>100000)throw new Error('Invalid title, publish status or plain text body.');
   if(r.published&&r.publicAccess===true&&r.confirmPublicBody!==true)throw new Error('Explicit confirmation is required to publish a body publicly.');
   const id=`notion-${r.notionPageId.replace(/-/g,'').toLowerCase()}`;
   const metadata={title:r.title,slug:r.slug,teaser:r.teaser,coverUrl:r.coverUrl??'',published:r.published,publicAccess:r.publicAccess,requiredTier:r.requiredTier};
   return {id,metadata,text:r.bodyText};
 });
 // Validate even drafts and reject collisions between otherwise unpublished pages.
 projectCatalog(plan.map(x=>({id:x.id,...x.metadata,published:true})));
 return plan;
}
export function safePreview(plan){return plan.map(({id,metadata,text})=>({id,...metadata,bodyCharacters:text.length}));}
export async function applyExport(db,plan,serverTimestamp){
 const catalog=db.collection('sites/bsh-staging/catalog'),bodies=db.collection('sites/bsh-staging/bodies');
 await db.runTransaction(async tx=>{
   const site=await tx.get(db.doc('sites/bsh-staging'));
   if(!site.exists||site.get('enabled')!==true)throw new Error('Staging site is not enabled.');
   const existing=await tx.get(catalog),byId=new Map(existing.docs.map(d=>[d.id,d]));
   const incoming=new Set(plan.map(x=>x.id));
   const otherSlugs=new Set(existing.docs.filter(d=>!incoming.has(d.id)).map(d=>d.get('slug')));
   if(plan.some(x=>otherSlugs.has(x.metadata.slug)))throw new Error('Slug conflicts with an existing article.');
   const bodyDocs=await Promise.all(plan.map(x=>tx.get(bodies.doc(x.id))));
   for(const [i,x] of plan.entries()){
     const current=byId.get(x.id),body=bodyDocs[i];
     tx.set(catalog.doc(x.id),{...x.metadata,createdAt:current?.get('createdAt')??serverTimestamp(),updatedAt:serverTimestamp()});
     tx.set(bodies.doc(x.id),{text:x.text,createdAt:body.get('createdAt')??serverTimestamp(),updatedAt:serverTimestamp()});
   }
 });
}
async function main(){
 const {values:v}=parseArgs({options:{file:{type:'string'},apply:{type:'boolean',default:false},project:{type:'string'},confirm:{type:'string'}}});
 if(!v.file)throw new Error('Specify --file <manifest.json>.');
 const plan=parseExport(JSON.parse(await readFile(v.file,'utf8')));
 console.log(JSON.stringify({preview:safePreview(plan),apply:v.apply},null,2));
 if(!v.apply)return;
 if(v.project!=='bsh-membership-staging'||v.confirm!==v.project||process.env.FIRESTORE_EMULATOR_HOST||process.env.FIREBASE_AUTH_EMULATOR_HOST)throw new Error('Live apply is limited to explicitly confirmed isolated staging.');
 const {initializeApp,applicationDefault,deleteApp}=await import('firebase-admin/app');
 const {getFirestore,FieldValue}=await import('firebase-admin/firestore');
 const app=initializeApp({projectId:v.project,credential:applicationDefault()});
 try{await applyExport(getFirestore(app),plan,()=>FieldValue.serverTimestamp());console.log(`Applied ${plan.length} staging articles.`);}finally{await deleteApp(app)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error('Publish failed:',e.code??e.message);process.exitCode=1;});
