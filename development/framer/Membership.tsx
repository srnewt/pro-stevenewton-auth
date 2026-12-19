// Framer adapter. Bundle or copy the companion source modules into a development Framer project.
// Firebase npm compatibility must be verified in Framer before publishing.
import React from 'react';
import { addPropertyControls, ControlType, RenderTarget } from 'framer';
import { Portal } from '../src/Portal';

type Props = {apiKey:string; authDomain:string; projectId:string; appId:string; siteId:string; view:'account'|'content'|'workspace'|'admin'; contentId:string; accent:string; style?:React.CSSProperties};
/** @framerSupportedLayoutWidth any-prefer-fixed @framerSupportedLayoutHeight auto */
export default function Membership(p:Props){
  if(RenderTarget.current()===RenderTarget.canvas) return <div style={{...p.style,display:'grid',placeItems:'center',minHeight:120,background:'#edf2f7',color:'#172b44',border:'1px dashed #92a7be',borderRadius:10,padding:16,font:'14px system-ui'}}>Membership · {p.view} — preview to test</div>;
  return <Portal key={`${p.projectId}:${p.siteId}:${p.view}:${p.contentId}`} firebase={{apiKey:p.apiKey,authDomain:p.authDomain,projectId:p.projectId,appId:p.appId}} siteId={p.siteId} view={p.view} contentId={p.contentId} accent={p.accent} style={p.style}/>;
}
Membership.defaultProps={apiKey:'',authDomain:'',projectId:'',appId:'',siteId:'bsh-personal',view:'account',contentId:'',accent:'#1464bf'};
addPropertyControls(Membership,{apiKey:{type:ControlType.String,title:'Web API key'},authDomain:{type:ControlType.String,title:'Auth domain'},projectId:{type:ControlType.String,title:'Project ID'},appId:{type:ControlType.String,title:'Web app ID'},siteId:{type:ControlType.String,title:'Site ID'},view:{type:ControlType.Enum,title:'View',options:['account','content','workspace','admin'],optionTitles:['Account','Secure content','Workspace','Administration']},contentId:{type:ControlType.String,title:'Content ID',hidden:p=>p.view!=='content'},accent:{type:ControlType.Color,title:'Accent'}});
