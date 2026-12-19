import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FIELDS,projectCatalog,previewManagedSync,applyManagedSync} from '../src/catalogSync.mjs';
const publicFields={id:'article-1',slug:'article-1',title:'Public title',teaser:'Public teaser',published:true,publicAccess:false,requiredTier:1,coverUrl:'https://example.test/public.jpg'};
test('CMS projection excludes bodies, private records and drafts',()=>{
 const rows=projectCatalog([{...publicFields,privateBody:'must not leak',password:'never exported'},{...publicFields,id:'draft',slug:'draft',published:false}]);
 assert.equal(rows.length,1);assert.deepEqual(Object.keys(rows[0].fieldData).sort(),FIELDS.map(f=>f.id).sort());assert.equal(rows[0].fieldData.access.value,'Pro 1');assert(!JSON.stringify(rows).includes('must not leak'));assert(!JSON.stringify(rows).includes('never exported'));
});
test('CMS projection rejects signed URL and duplicate slugs',()=>{
 assert.throws(()=>projectCatalog([{...publicFields,coverUrl:'https://example.test/private?token=secret'}]));
 assert.throws(()=>projectCatalog([publicFields,{...publicFields,id:'different'}]));
});
function fake({site='',fields=[],ids=[]}={}){return {writes:[],getPluginData:async()=>site,getFields:async()=>fields,getItemIds:async()=>ids,setFields:async f=>{fields=f},setPluginData:async(k,v)=>{site=v},addItems:async function(items){this.writes.push(['upsert',items])},removeItems:async function(items){this.writes.push(['remove',items])}};}
test('catalog sync protects existing and wrong-site collections',async()=>{
 await assert.rejects(previewManagedSync(fake({site:'different',fields:FIELDS}),'bsh-personal',[publicFields]));
 await assert.rejects(previewManagedSync(fake({fields:[{id:'unrelated',type:'string'}]}),'bsh-personal',[publicFields]));
});
test('unpublish removal requires deliberate preview confirmation',async()=>{
 const c=fake({site:'bsh-personal',fields:FIELDS,ids:['stale','article-1']});const plan=await previewManagedSync(c,'bsh-personal',[publicFields]);assert.deepEqual(plan.stale,['stale']);await assert.rejects(applyManagedSync(c,plan));assert.equal(c.writes.length,0);const r=await applyManagedSync(c,plan,{confirmStaleRemoval:true});assert.deepEqual(r,{upserted:1,removed:1});
});
