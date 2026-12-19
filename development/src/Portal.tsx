import React, { useEffect, useMemo, useState } from 'react';
import { createPortal, message, type Config, type PortalState } from './membership';
import { Workspace } from './Workspace';
import { Admin } from './Admin';


export type PortalProps = Config & { view?:'account'|'content'|'workspace'|'admin'; contentId?:string; accent?:string; style?:React.CSSProperties; };
const field:React.CSSProperties={width:'100%',boxSizing:'border-box',padding:'11px 12px',border:'1px solid #d3d7df',borderRadius:8,font:'inherit',background:'#fff',color:'#16202a'};
export function Portal({firebase,siteId,emulator=false,view='account',contentId='',accent='#1464bf',style}:PortalProps){
  const configKey=JSON.stringify(firebase);
  const result=useMemo(()=>{try{return {client:createPortal({firebase,siteId,emulator}),error:''}}catch(e){return {client:null,error:e instanceof Error?e.message:'Invalid configuration.'}}},[configKey,siteId,emulator]);
  const client=result.client;
  const [state,setState]=useState<PortalState>({kind:'loading'}),[mode,setMode]=useState<'login'|'register'|'reset'>('login');
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[content,setContent]=useState<string|null>(null),[contentError,setContentError]=useState(''),[epoch,setEpoch]=useState(0);
  useEffect(()=>{setState({kind:'loading'});return client?.subscribe(setState)},[client,epoch]);
  useEffect(()=>{let current=true;setContent(null);setContentError('');if(view==='content'&&client&&contentId&&state.kind==='active')client.getContent(contentId).then(t=>{if(current)setContent(t)}).catch(e=>{if(current)setContentError(message(e))});return()=>{current=false}},[client,view,contentId,state]);
  const btn:React.CSSProperties={font:'inherit',fontWeight:650,cursor:'pointer',padding:'11px 14px',borderRadius:8,border:0,background:accent,color:'white',textAlign:'center'};
  async function action(task:()=>Promise<void>){if(busy)return;setBusy(true);setNotice('');try{await task()}catch(e){setNotice(message(e))}finally{setBusy(false)}}
  const button=(label:string,task:()=>Promise<void>)=><button type="button" style={btn} disabled={busy} onClick={()=>void action(task)}>{label}</button>;
  const link=(label:string,task:()=>void)=><button type="button" style={{...btn,background:'none',color:accent,padding:6}} onClick={task}>{label}</button>;
  const card:React.CSSProperties={width:'100%',height:'auto',minHeight:100,boxSizing:'border-box',display:'flex',flexDirection:'column',gap:12,border:'1px solid #e0e4ea',borderRadius:12,padding:22,background:'#fff',color:'#16202a',font:'16px/1.5 system-ui,sans-serif',...style};
  const heading=(text:string)=><h2 style={{fontSize:22,margin:0,lineHeight:1.2}}>{text}</h2>;
  if(!client)return <section style={card}>{heading('Membership setup')}<p role="status">{result.error}</p></section>;
  return <section style={card} aria-label="Membership portal">
    {state.kind==='loading'&&<p role="status">Checking access…</p>}
    {state.kind==='error'&&<>{heading('Unable to verify access')}<p role="alert">{state.error}</p>{link('Retry',()=>setEpoch(n=>n+1))}</>}
    {state.kind==='guest'&&<><div>{heading(mode==='login'?'Sign in':mode==='register'?'Create account':'Reset password')}<p style={{margin:'5px 0 0',color:'#526173'}}>{mode==='register'?'Use your email address to request access.':mode==='reset'?'Enter your email to request a reset link.':'Access your personal membership.'}</p></div>
      <form style={{display:'grid',gap:10}} onSubmit={e=>{e.preventDefault();void action(async()=>{if(mode==='login'){await client.login(email,password);setPassword('')}else if(mode==='register'){await client.register(email,password);setPassword('')}else{await client.recovery(email);setNotice('If an account exists, check your email for reset instructions.')}})}}>
        <label>Email<input autoComplete="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required style={field}/></label>
        {mode!=='reset'&&<label>Password<input type="password" autoComplete={mode==='register'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} required minLength={mode==='register'?8:undefined} style={field}/></label>}
        <button type="submit" disabled={busy} style={btn}>{busy?'Please wait…':mode==='login'?'Sign in':mode==='register'?'Create account':'Send reset link'}</button>
      </form><div style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between'}}>{mode==='login'?<>{link('Create an account',()=>{setNotice('');setMode('register')})}{link('Forgot password?',()=>{setNotice('');setMode('reset')})}</>:link('Back to sign in',()=>{setNotice('');setMode('login')})}</div></>}
    {state.kind==='unverified'&&<>{heading('Verify your email')}<p>Check your inbox, then return here to continue.</p>{link('I have verified my email',()=>setEpoch(n=>n+1))}{button('Resend verification email',async()=>{await client.resend();setNotice('Verification email sent.')})}</>}
    {state.kind==='unregistered'&&<>{heading('Request membership')}<p>Your email is verified. Request access to this site.</p>{button('Request access',client.requestMembership)}</>}
    {state.kind==='pending'&&<>{heading('Approval pending')}<p>Your request is awaiting approval.</p>{link('Refresh membership request',()=>void action(client.requestMembership))}</>}
    {state.kind==='denied'&&<>{heading('Access unavailable')}<p>Your membership is not active. Contact the site administrator.</p></>}
    {state.kind==='active'&&view==='account'&&<>{heading('Your membership')}<p style={{margin:0,overflowWrap:'anywhere'}}>{state.user?.email}</p><div style={{background:'#eef4f9',borderRadius:8,padding:12}}>Membership: {state.member?.tier===0?'Free':`Pro ${state.member?.tier}`} · {state.member?.role==='admin'?'Administrator':'Member'}</div></>}
    {state.kind==='active'&&view==='content'&&(contentError?<p role="alert">{contentError}</p>:content===null?<p role="status">Loading protected content…</p>:<div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{content}</div>)}
    {state.kind==='active'&&view==='workspace'&&<Workspace key={state.user?.uid} api={client.workspace}/>}
    {state.kind==='active'&&view==='admin'&&(state.member?.role==='admin'?<Admin key={state.user?.uid} api={client.workspace}/>:<p role="alert">Administrator access required.</p>)}

    {['unverified','unregistered','pending','denied','active','error'].includes(state.kind)&&state.user&&link('Sign out',()=>void action(client.logout))}
    {notice&&<p role="status" style={{margin:0}}>{notice}</p>}
  </section>
}
