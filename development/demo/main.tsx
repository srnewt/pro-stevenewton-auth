import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Portal} from '../src/Portal';
const config={apiKey:'demo-api-key',authDomain:'localhost',projectId:'demo-membership',appId:'1:123456789:web:demo'};
function Demo(){ const [view,setView]=useState<'account'|'content'|'workspace'|'admin'>('account');return <main style={{maxWidth:820,margin:'auto',padding:20}}><h1 style={{fontSize:24}}>Membership development preview</h1><p>Local emulators only. Synthetic test accounts and content.</p><nav aria-label="Preview pages" style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:16}}>{(['account','content','workspace','admin'] as const).map(v=><button key={v} type="button" onClick={()=>setView(v)} style={{padding:'10px 14px',font:'inherit',border:'1px solid #aaa',borderRadius:6,background:v===view?'#cde4ff':'white'}}>{v==='account'?'Account':v==='content'?'Protected content':v==='workspace'?'Workspace':'Administration'}</button>)}</nav><Portal key={view} firebase={config} siteId="bsh-personal" emulator view={view} contentId="premium"/></main>}
createRoot(document.getElementById('root')!).render(<Demo/>);
