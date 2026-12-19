import React,{useEffect,useState} from 'react';
import type {WorkspaceApi,Item,Submission,Answer} from './workspaceApi';
import {message} from './membership';
import {Fields,Response,normalizedAnswers,ready} from './FormFields';

export const inputStyle:React.CSSProperties={font:'inherit',padding:10,border:'1px solid #cbd2dc',borderRadius:8,color:'#172333',background:'white',boxSizing:'border-box',width:'100%'};
export const panelStyle:React.CSSProperties={padding:14,border:'1px solid #dce2ea',borderRadius:9,display:'grid',gap:8,background:'#fafbfc'};
export function Action({children,onClick,disabled=false}:{children:React.ReactNode;onClick:()=>void;disabled?:boolean}){return <button type="button" disabled={disabled} onClick={onClick} style={{font:'inherit',fontWeight:650,padding:'9px 14px',border:0,borderRadius:7,color:'white',background:'#1464bf',cursor:'pointer'}}>{children}</button>}
export function Workspace({api}:{api:WorkspaceApi}){
  const [data,setData]=useState<Awaited<ReturnType<WorkspaceApi['loadWorkspace']>>|null>(null),[name,setName]=useState(''),[formId,setFormId]=useState(''),[answer,setAnswer]=useState(''),[answers,setAnswers]=useState<Answer[]>([]),[draft,setDraft]=useState<Item<Submission>|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[refresh,setRefresh]=useState(0);
  useEffect(()=>{let live=true;setData(null);Promise.all([api.loadWorkspace(),api.profile()]).then(([d,p])=>{if(live){setData(d);setName(p?.displayName??'')}}).catch(e=>{if(live)setError(message(e));});return()=>{live=false}},[api,refresh]);
  async function run(task:()=>Promise<void>,success:string){setBusy(true);setError('');setNotice('');try{await task();setNotice(success);setRefresh(n=>n+1)}catch(e){setError(message(e))}finally{setBusy(false)}}
  function edit(s:Item<Submission>){setFormId(s.formId);setAnswer(s.responseText);setAnswers(s.answers??[]);setDraft(s)}
  function reset(){setDraft(null);setFormId('');setAnswer('');setAnswers([])}
  const form=data?.forms.find(f=>f.id===formId);const fields=draft?(draft.formFields??[]):(form?.fields??[]);
  async function submit(status:'draft'|'submitted'){await api.submit(formId,fields.length?'':answer,status,draft?.id,fields.length?{formFields:fields,answers:normalizedAnswers(fields,answers)}:undefined);reset()}
  if(!data)return <p role="status">{error||'Loading your private workspace…'}</p>;
  return <div style={{display:'grid',gap:14}}>
    <h2 style={{margin:0}}>Your workspace</h2>
    <section style={panelStyle}><strong>Profile</strong><label>Display name<input style={inputStyle} value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></label><Action disabled={busy} onClick={()=>void run(()=>api.saveProfile(name),'Profile saved.')}>Save profile</Action></section>
    <section style={panelStyle}><strong>Assignments</strong>{data.assignments.length===0?<span>No assignments yet.</span>:data.assignments.map(a=><div key={a.id} style={panelStyle}><strong>{a.title}</strong><span style={{whiteSpace:'pre-wrap'}}>{a.prompt}</span><small>{a.status}{a.dueAt?` · Due ${a.dueAt.toDate().toLocaleDateString()}`:''}</small></div>)}</section>
    <section style={panelStyle}><strong>{draft?'Edit saved draft':'New submission'}</strong><label>Form<select aria-label="Form" style={inputStyle} value={formId} disabled={!!draft} onChange={e=>{setFormId(e.target.value);setAnswers([]);setAnswer('')}}><option value="">Select a form</option>{data.forms.map(f=><option value={f.id} key={f.id}>{f.title}</option>)}</select></label>{formId&&<><span style={{whiteSpace:'pre-wrap'}}>{form?.instructions}</span>{fields.length?<Fields fields={fields} answers={answers} onChange={setAnswers}/>:<textarea style={inputStyle} aria-label="Your response" rows={5} value={answer} onChange={e=>setAnswer(e.target.value)} maxLength={20000}/>}<div style={{display:'flex',gap:8,flexWrap:'wrap'}}><Action disabled={busy||!form} onClick={()=>void run(()=>submit('draft'),'Draft saved.')}>Save draft</Action><Action disabled={busy||!form||!(fields.length?ready(fields,answers):answer.trim())} onClick={()=>void run(()=>submit('submitted'),'Submitted for review.')}>Submit</Action>{draft&&<button type="button" onClick={reset}>Cancel editing</button>}</div></>}</section>
    <section style={panelStyle}><strong>My submissions</strong>{data.submissions.length===0?<span>No submissions yet.</span>:data.submissions.map(s=><div key={s.id} style={panelStyle}><strong>{data.forms.find(f=>f.id===s.formId)?.title??s.formId} · {s.status}</strong><Response submission={s}/>{s.status==='draft'&&<Action onClick={()=>edit(s)}>Edit draft</Action>}{data.feedback.filter(f=>f.submissionId===s.id).map(f=><div key={f.id}><strong>Private feedback</strong><p style={{whiteSpace:'pre-wrap'}}>{f.message}</p></div>)}</div>)}</section>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </div>
}
