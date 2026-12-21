import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseExport,safePreview} from '../scripts/publish-notion-export.mjs';
const record={notionPageId:'01234567-89ab-cdef-0123-456789abcdef',title:'Synthetic',slug:'synthetic',teaser:'Public teaser',coverUrl:'',published:true,publicAccess:false,requiredTier:1,bodyText:'PRIVATE SYNTHETIC BODY'};
test('stable Notion ID and preview without body',()=>{
 const plan=parseExport([record]);
 assert.equal(plan[0].id,'notion-0123456789abcdef0123456789abcdef');
 assert.equal(plan[0].text,record.bodyText);
 assert.ok(!JSON.stringify(safePreview(plan)).includes(record.bodyText));
});
test('requires affirmative publication confirmation for public body',()=>{
 assert.throws(()=>parseExport([{...record,publicAccess:true}]),/confirmation/);
 assert.equal(parseExport([{...record,publicAccess:true,confirmPublicBody:true}])[0].metadata.publicAccess,true);
});
test('rejects unknown fields, tokenized covers, duplicate IDs or slugs even in drafts',()=>{
 assert.throws(()=>parseExport([{...record,token:'private'}]),/Unsupported/);
 assert.throws(()=>parseExport([{...record,coverUrl:'https://example.com/photo?token=secret'}]),/Cover URL/);
 assert.throws(()=>parseExport([record,{...record,published:false}]),/Duplicate/);
 assert.throws(()=>parseExport([record,{...record,notionPageId:'01234567-89ab-cdef-0123-456789abcdee',published:false}]),/Duplicate/);
});
