// CMS projection deliberately never receives a body, response, profile, private URL, or Auth token.
const idPattern=/^[A-Za-z0-9_-]{1,64}$/;
const slugPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const FIELDS=Object.freeze([
  {id:'title',name:'Title',type:'string'},
  {id:'teaser',name:'Teaser',type:'string'},
  {id:'contentId',name:'Content ID',type:'string'},
  {id:'access',name:'Access',type:'string'},
  {id:'coverUrl',name:'Public cover URL',type:'string'}
]);
function publicUrl(value){
 if(!value)return '';
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||/firebaseapp|firebasestorage|storage\.googleapis|notion|amazonaws/i.test(url.hostname))throw new Error('Cover URL must be a deliberately public HTTPS asset without access tokens.');
 return url.href;
}
function bounded(value,n,name){if(typeof value!=='string'||value.length>n)throw new Error(`Invalid ${name}.`);return value;}
export function projectCatalog(records){
 const ids=new Set(),slugs=new Set();
 return records.filter(r=>r.published===true).map(r=>{
   if(!idPattern.test(r.id)||!slugPattern.test(r.slug)||r.slug.length>160||ids.has(r.id)||slugs.has(r.slug))throw new Error('Duplicate or invalid article ID/slug.');
   if(!Number.isInteger(r.requiredTier)||r.requiredTier<0||r.requiredTier>3||typeof r.publicAccess!=='boolean')throw new Error('Invalid access configuration.');
   ids.add(r.id);slugs.add(r.slug);
   const fieldData=Object.fromEntries(Object.entries({title:bounded(r.title,200,'title'),teaser:bounded(r.teaser,1500,'teaser'),contentId:r.id,access:r.publicAccess?'Public':r.requiredTier===0?'Free member':`Pro ${r.requiredTier}`,coverUrl:publicUrl(bounded(r.coverUrl??'',1000,'cover URL'))}).map(([k,v])=>[k,{type:'string',value:v}]));
   return {id:r.id,slug:r.slug,fieldData};
 });
}
export async function previewManagedSync(collection,siteId,records){
 if(!idPattern.test(siteId))throw new Error('Invalid site ID.');
 const [bound,fields,existing]=await Promise.all([collection.getPluginData('membershipSiteId'),collection.getFields(),collection.getItemIds()]);
 if(bound&&bound!==siteId)throw new Error('Collection is associated with another membership site.');
 const sameSchema=fields.length===FIELDS.length&&FIELDS.every(f=>fields.some(x=>x.id===f.id&&x.type===f.type));
 if(!bound&&(fields.length||existing.length))throw new Error('Choose an empty dedicated managed collection; existing collections will not be overwritten.');
 if(bound&&!sameSchema)throw new Error('Collection schema differs; inspect it before synchronizing.');
 const items=projectCatalog(records),keep=new Set(items.map(i=>i.id));
 return {siteId,createSchema:!bound,items,stale:existing.filter(id=>!keep.has(id))};
}
export async function applyManagedSync(collection,plan,{confirmStaleRemoval=false}={}){
 // Re-read binding/schema/item IDs to avoid applying a stale or cross-site sync plan.
 const [bound,fields,current]=await Promise.all([collection.getPluginData('membershipSiteId'),collection.getFields(),collection.getItemIds()]);
 if(plan.createSchema){if(bound||fields.length||current.length)throw new Error('Collection changed since preview.');}
 else if(bound!==plan.siteId||fields.length!==FIELDS.length||!FIELDS.every(f=>fields.some(x=>x.id===f.id&&x.type===f.type)))throw new Error('Collection configuration changed since preview.');
 const keep=new Set(plan.items.map(x=>x.id)),stale=current.filter(id=>!keep.has(id));
 if(stale.length&&(!confirmStaleRemoval||stale.some(id=>!plan.stale.includes(id))))throw new Error('Stale public catalog entries require confirmation in the preview.');
 if(plan.createSchema){await collection.setFields(FIELDS.map(f=>({...f})));await collection.setPluginData('membershipSiteId',plan.siteId);}
 if(plan.items.length)await collection.addItems(plan.items);
 if(stale.length)await collection.removeItems(stale);
 return {upserted:plan.items.length,removed:stale.length};
}
