import type { Auth } from 'firebase/auth';
import { type Firestore, type Query, type DocumentData, collection, query, where, getDocs as getDocsFromServer, getDoc as getDocFromServer, addDoc, doc, setDoc, updateDoc, serverTimestamp, writeBatch, Timestamp } from 'firebase/firestore/lite';
import type { Member } from './membership';
import { assertId } from './ids';

export type Item<T> = T & { id:string };
export type Profile = { displayName:string; email:string };
export type FormField={label:string;type:'text'|'longText'|'dropdown'|'checkbox'|'date';required:boolean;options:string[]};
export type Answer=string|boolean|null;
export type Form = { title:string; instructions:string; published:boolean; fields?:FormField[] };
export type Submission = { formId:string; responseText:string; status:'draft'|'submitted'|'reviewed';formFields?:FormField[];answers?:Answer[] };
export type Assignment = { title:string; prompt:string; dueAt:Timestamp|null; status:'open'|'completed'|'cancelled' };
export type Feedback = { submissionId:string; message:string };
export type Catalog = { title:string; teaser:string; slug:string; coverUrl:string; published:boolean; publicAccess:boolean; requiredTier:number };
export function workspaceApi(db:Firestore,auth:Auth,siteId:string) {
  const site=doc(db,'sites',siteId);
  const ownId=()=>{const uid=auth.currentUser?.uid;if(!uid)throw new Error('Sign in first.');return uid;};
  const userCollection=(uid:string,name:string)=>{assertId(uid);return collection(site,'members',uid,name);};
  const list=async<T>(p:Query<DocumentData>)=>(await getDocsFromServer(p)).docs.map(s=>({id:s.id,...s.data()}) as Item<T>);
  const times=()=>({createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  return {
    async profile(){const snap=await getDocFromServer(doc(site,'profiles',ownId()));return snap.exists()?snap.data() as Profile:null;},
    async saveProfile(displayName:string){const uid=ownId(),email=auth.currentUser?.email;if(!email)throw new Error('Email unavailable.');const target=doc(site,'profiles',uid);const snap=await getDocFromServer(target);if(snap.exists())await updateDoc(target,{displayName,email,updatedAt:serverTimestamp()});else await setDoc(target,{displayName,email,...times()});},
    async loadWorkspace(){const uid=ownId();const [forms,submissions,assignments,feedback]=await Promise.all([list<Form>(query(collection(site,'forms'),where('published','==',true))),list<Submission>(userCollection(uid,'submissions')),list<Assignment>(userCollection(uid,'assignments')),list<Feedback>(userCollection(uid,'feedback'))]);return {forms,submissions,assignments,feedback};},
    async submit(formId:string,responseText:string,status:'draft'|'submitted',id?:string,structured?:{formFields:FormField[];answers:Answer[]}){assertId(formId);const uid=ownId(),path=userCollection(uid,'submissions');const values={responseText,status,...structured};if(id){assertId(id);await updateDoc(doc(path,id),{...values,updatedAt:serverTimestamp()});return id;}return (await addDoc(path,{formId,...values,...times()})).id;},
    async listMembers(){const [members,profiles]=await Promise.all([list<Member>(collection(site,'members')),list<Profile>(collection(site,'profiles'))]);const byId=new Map(profiles.map(p=>[p.id,p]));return members.map(m=>({...m,profile:byId.get(m.id)}));},
    async setMembership(uid:string,status:Member['status'],tier:number,expiresAt:Timestamp|null){assertId(uid);await updateDoc(doc(site,'members',uid),{status,tier,expiresAt,updatedAt:serverTimestamp()});},
    async listMemberWork(uid:string){const [submissions,assignments,feedback]=await Promise.all([list<Submission>(userCollection(uid,'submissions')),list<Assignment>(userCollection(uid,'assignments')),list<Feedback>(userCollection(uid,'feedback'))]);return {submissions,assignments,feedback};},
    async review(uid:string,id:string){assertId(id);await updateDoc(doc(userCollection(uid,'submissions'),id),{status:'reviewed',updatedAt:serverTimestamp()});},
    async addFeedback(uid:string,submissionId:string,message:string){assertId(submissionId);await addDoc(userCollection(uid,'feedback'),{submissionId,message,...times()});},
    async assign(uid:string,title:string,prompt:string,dueAt:Date|null){await addDoc(userCollection(uid,'assignments'),{title,prompt,dueAt:dueAt?Timestamp.fromDate(dueAt):null,status:'open',...times()});},
    async updateAssignment(uid:string,id:string,status:Assignment['status']){assertId(id);await updateDoc(doc(userCollection(uid,'assignments'),id),{status,updatedAt:serverTimestamp()});},
    async listForms(){return list<Form>(collection(site,'forms'));},
    async saveForm(id:string,form:Form){assertId(id);const target=doc(site,'forms',id);if((await getDocFromServer(target)).exists())await updateDoc(target,{...form,updatedAt:serverTimestamp()});else await setDoc(target,{...form,...times()});},
    async listCatalog(){return list<Catalog>(collection(site,'catalog'));},
    async editContent(id:string){assertId(id);const [m,b]=await Promise.all([getDocFromServer(doc(site,'catalog',id)),getDocFromServer(doc(site,'bodies',id))]);return {metadata:m.exists()?m.data() as Catalog:null,text:b.exists()?String(b.data().text??''):''};},
    async saveContent(id:string,catalog:Catalog,text:string){assertId(id);const meta=doc(site,'catalog',id),body=doc(site,'bodies',id);const [m,b]=await Promise.all([getDocFromServer(meta),getDocFromServer(body)]);const batch=writeBatch(db);if(m.exists())batch.update(meta,{...catalog,updatedAt:serverTimestamp()});else batch.set(meta,{...catalog,...times()});if(b.exists())batch.update(body,{text,updatedAt:serverTimestamp()});else batch.set(body,{text,...times()});await batch.commit();}
  };
}
export type WorkspaceApi=ReturnType<typeof workspaceApi>;
