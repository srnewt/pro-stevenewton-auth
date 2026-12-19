// Integration adapter for an official Framer CMS starter plugin.
// Pass the collection returned by framer.getManagedCollection() in configureManagedCollection/syncManagedCollection mode.
import React,{useEffect,useMemo,useState} from 'react';
import {Portal} from '../src/Portal';
import {createPortal,message,type Config,type PortalState} from '../src/membership';
import {previewManagedSync,applyManagedSync,type ManagedCollectionLike,type SyncPlan} from '../src/catalogSync.mjs';
import {Action,panelStyle} from '../src/Workspace';

export function Publisher({config,collection}:{config:Config;collection:ManagedCollectionLike}){
 const key=JSON.stringify(config),client=useMemo(()=>createPortal(config),[key]);
 const [state,setState]=useState<PortalState>({kind:'loading'}),[plan,setPlan]=useState<SyncPlan|null>(null),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{setPlan(null);setConfirmed(false);return client.subscribe(setState)},[client]);
 useEffect(()=>{if(state.kind!=='active'||state.member?.role!=='admin'){setPlan(null);setConfirmed(false)}},[state]);
 const admin=state.kind==='active'&&state.member?.role==='admin';
 async function action(task:()=>Promise<void>){if(busy)return;setBusy(true);setNotice('');try{await task()}catch(e){setNotice(e instanceof Error?e.message:message(e))}finally{setBusy(false)}}
 async function refresh(){const records=await client.workspace.listCatalog();setPlan(await previewManagedSync(collection,config.siteId,records));setConfirmed(false);}
 return <main style={{font:'14px/1.5 system-ui,sans-serif',padding:12,display:'grid',gap:12}}><h2 style={{margin:0}}>Membership publishing</h2><Portal {...config} view="account"/>{admin&&<><Portal {...config} view="admin"/><section style={panelStyle}><strong>Sync safe CMS catalog</strong><p style={{margin:0}}>Only published title, teaser, content ID, tier label and approved public cover URL are synchronized. Private content stays in Firestore.</p><Action disabled={busy} onClick={()=>void action(refresh)}>Preview changes</Action>{plan&&<><span>{plan.items.length} published entries to upsert · {plan.stale.length} stale entries to remove</span>{plan.items.map(item=><div key={item.id}>{item.fieldData.title.value} · {item.fieldData.access.value}</div>)}{plan.stale.length>0&&<label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Remove stale catalog entries from the dedicated collection.</label>}<Action disabled={busy||(!confirmed&&plan.stale.length>0)} onClick={()=>void action(async()=>{const next=await previewManagedSync(collection,config.siteId,await client.workspace.listCatalog());if(JSON.stringify(next)!==JSON.stringify(plan)){setPlan(next);setConfirmed(false);setNotice('Catalog changed. Review the refreshed preview.');return;}const result=await applyManagedSync(collection,plan,{confirmStaleRemoval:confirmed});setNotice(`Updated ${result.upserted} catalog entries and removed ${result.removed}. The website was not published.`);setPlan(null);setConfirmed(false);})}>Apply to managed collection</Action></>}</section></>}{notice&&<p role="status">{notice}</p>}</main>
}
