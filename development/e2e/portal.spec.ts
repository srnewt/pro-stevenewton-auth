import {test,expect,type Page} from '@playwright/test';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
const projectId='demo-membership';
const root='sites/bsh-personal';
const password='SyntheticTestPassword1!';
const alice='alice@example.test',bob='bob@example.test',admin='admin@example.test';
const fake=new Set(['127.0.0.1:8180','localhost:8180']);
let app:ReturnType<typeof initializeApp>;
test.beforeAll(async()=>{
  if(!fake.has(process.env.FIRESTORE_EMULATOR_HOST??'')||!['127.0.0.1:9199','localhost:9199'].includes(process.env.FIREBASE_AUTH_EMULATOR_HOST??''))throw new Error('Refusing integration test outside local emulators');
  app=initializeApp({projectId}); const db=getFirestore(app),auth=getAuth(app),stamp={createdAt:Timestamp.now(),updatedAt:Timestamp.now()};
  for(const [uid,email,role,tier] of [['alice',alice,'member',1],['bob',bob,'member',0],['admin',admin,'admin',3]] as const){await auth.createUser({uid,email,password,emailVerified:true});await db.doc(`${root}/members/${uid}`).set({role,tier,status:'active',expiresAt:null,...stamp});await db.doc(`${root}/profiles/${uid}`).set({email,displayName:uid,...stamp});}
  await db.doc(root).set({enabled:true});await db.doc(`${root}/catalog/premium`).set({title:'Premium',slug:'premium',teaser:'Safe metadata',coverUrl:'',published:true,publicAccess:false,requiredTier:1,...stamp});await db.doc(`${root}/bodies/premium`).set({text:'Synthetic private article',...stamp});await db.doc(`${root}/forms/intake`).set({title:'Intake',instructions:'Tell us about your goals',published:true,...stamp});
});
test.afterAll(async()=>{if(app)await deleteApp(app)});
async function login(page:Page,email:string){await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page.getByRole('heading',{name:'Your membership'})).toBeVisible();}
async function logout(page:Page){await page.getByRole('button',{name:'Account',exact:true}).click();await page.getByRole('button',{name:'Sign out',exact:true}).click();await expect(page.getByRole('heading',{name:'Sign in',exact:true})).toBeVisible();}
test('account, protected content, private form and admin review across users',async({page})=>{
  await page.goto('/');await login(page,alice);await page.getByRole('button',{name:'Protected content',exact:true}).click();await expect(page.getByText('Synthetic private article')).toBeVisible();
  await page.getByRole('button',{name:'Workspace',exact:true}).click();await expect(page.getByRole('heading',{name:'Your workspace'})).toBeVisible();await page.getByLabel('Form',{exact:true}).selectOption('intake');await page.getByRole('textbox',{name:'Your response'}).fill('Alice synthetic private submission');await page.getByRole('button',{name:'Submit',exact:true}).click();await expect(page.getByText('Alice synthetic private submission',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Administration',exact:true}).click();await expect(page.getByText('Administrator access required.')).toBeVisible();await logout(page);await login(page,bob);
  await page.getByRole('button',{name:'Protected content',exact:true}).click();await expect(page.getByText('You do not have permission to access this content.')).toBeVisible();await expect(page.getByText('Synthetic private article')).toHaveCount(0);
  await page.getByRole('button',{name:'Workspace',exact:true}).click();await expect(page.getByText('No submissions yet.')).toBeVisible();await expect(page.getByText('Alice synthetic private submission',{exact:true})).toHaveCount(0);await logout(page);await login(page,admin);
  await page.getByRole('button',{name:'Administration',exact:true}).click();await page.getByLabel('Member',{exact:true}).selectOption('alice');await expect(page.getByText('Alice synthetic private submission',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Mark reviewed',exact:true}).click();await expect(page.locator('strong').filter({hasText:/^intake · reviewed$/})).toBeVisible();
});
test.afterEach(async({page},info)=>{if(info.status!==info.expectedStatus)console.log('Synthetic preview body at failure:',(await page.locator('body').innerText()).slice(0,3500))});

test('staging seed is isolated, dry-run by default, and idempotent',async()=>{
  const {validateTarget,seedFixtures,SITE}=await import('../scripts/staging-fixtures.mjs');
  const auth=getAuth(app),db=getFirestore(app);
  expect(()=>validateTarget('prosnme','prosnme',true,{})).toThrow();
  expect(()=>validateTarget(projectId,projectId,true,{})).toThrow();
  expect(()=>validateTarget(projectId,'wrong',true)).toThrow();
  expect(validateTarget(projectId,projectId,true)).toBe(true);
  const plan=await seedFixtures({auth,db});
  expect(plan.identitiesToCreate).toBe(4);
  expect((await db.doc(`sites/${SITE}/catalog/premium`).get()).exists).toBe(false);
  const passwords=Object.fromEntries(['admin','pro','free','applicant'].map(role=>[`bsh-fixture-${role}`,`SyntheticEmulatorPassword123-${role}!`]));
  await seedFixtures({auth,db,apply:true,passwords});
  expect((await auth.getUser('bsh-fixture-admin')).emailVerified).toBe(true);
  expect((await db.doc(`sites/${SITE}/members/bsh-fixture-admin`).get()).get('role')).toBe('admin');
  expect((await db.doc(`sites/${SITE}/members/bsh-fixture-applicant`).get()).exists).toBe(false);
  expect((await db.doc(`sites/${SITE}/bodies/premium`).get()).exists).toBe(true);
  expect(await seedFixtures({auth,db,apply:true})).toMatchObject({identitiesToCreate:0,documentsToCreate:0});
});

test('verified request, approval, structured response, feedback, assignment and revocation',async({page})=>{
  test.setTimeout(90000);page.setDefaultTimeout(8000);

  const auth=getAuth(app),db=getFirestore(app),email='requester@example.test',uid='requester';
  await auth.createUser({uid,email,password,emailVerified:true});
  const stamp={createdAt:Timestamp.now(),updatedAt:Timestamp.now()};
  await db.doc(`${root}/forms/structured`).set({title:'Structured intake',instructions:'Synthetic test only',published:true,fields:[{label:'Goal',type:'text',required:true,options:[]},{label:'Focus',type:'dropdown',required:true,options:['Foundations','Enterprise']}],...stamp});
  await page.goto('/');
  await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Request membership'})).toBeVisible();
  await page.getByRole('button',{name:'Request access',exact:true}).click();await expect(page.getByRole('heading',{name:'Approval pending'})).toBeVisible();
  await expect.poll(async()=>(await db.doc(`${root}/profiles/${uid}`).get()).exists).toBe(true);
  await logout(page);await login(page,admin);await page.getByRole('button',{name:'Administration',exact:true}).click();
  await page.getByLabel('Member',{exact:true}).selectOption(uid);await page.getByRole('combobox',{name:/^Status/}).selectOption('active');await page.getByRole('combobox',{name:/^Tier/}).selectOption('1');await page.getByRole('button',{name:'Save membership',exact:true}).click();await expect(page.getByText('Membership updated.',{exact:true})).toBeVisible();
  await expect(page.getByLabel('Assignment title',{exact:true})).toBeVisible();await page.getByLabel('Assignment title',{exact:true}).fill('Synthetic assignment');await page.getByLabel('Assignment instructions',{exact:true}).fill('Synthetic assignment instructions');await page.getByRole('button',{name:'Assign task',exact:true}).click();await expect(page.getByText('Assignment saved.',{exact:true})).toBeVisible();
  await logout(page);await login(page,email);await page.getByRole('button',{name:'Workspace',exact:true}).click();await expect(page.getByText('Synthetic assignment',{exact:true})).toBeVisible();
  await page.getByLabel('Form',{exact:true}).selectOption('structured');await page.getByLabel('Goal',{exact:false}).fill('Synthetic structured response');await expect(page.getByRole('button',{name:'Submit',exact:true})).toBeDisabled();await page.getByLabel('Focus',{exact:false}).selectOption('Enterprise');
  await page.getByRole('button',{name:'Save draft',exact:true}).click();await expect(page.getByText('Structured intake · draft',{exact:true})).toBeVisible();await page.getByRole('button',{name:'Edit draft',exact:true}).click();await page.getByRole('button',{name:'Submit',exact:true}).click();await expect(page.getByText('Structured intake · submitted',{exact:true})).toBeVisible();
  const submission=(await db.collection(`${root}/members/${uid}/submissions`).get()).docs[0];expect(submission.get('answers')).toEqual(['Synthetic structured response','Enterprise']);
  await logout(page);await login(page,admin);await page.getByRole('button',{name:'Administration',exact:true}).click();await page.getByLabel('Member',{exact:true}).selectOption(uid);await expect(page.getByText('Synthetic structured response',{exact:true})).toBeVisible();await page.getByRole('combobox',{name:/^Feedback for submission/}).selectOption(submission.id);await page.getByLabel('Private feedback',{exact:true}).fill('Synthetic private feedback');await page.getByRole('button',{name:'Save feedback',exact:true}).click();await expect(page.getByText('Feedback sent privately.',{exact:true})).toBeVisible();
  await logout(page);await login(page,email);await page.getByRole('button',{name:'Workspace',exact:true}).click();await expect(page.getByText('Synthetic private feedback',{exact:true})).toBeVisible();
  await db.doc(`${root}/members/${uid}`).update({status:'revoked',updatedAt:Timestamp.now()});await expect(page.getByRole('heading',{name:'Access unavailable'})).toBeVisible();await expect(page.getByText('Synthetic private feedback',{exact:true})).toHaveCount(0);
});

test('unreachable membership service fails closed and permits recovery',async({page})=>{
  test.setTimeout(60000);
  await page.goto('/');
  await page.route('http://127.0.0.1:8180/**',route=>route.abort('connectionfailed'));
  await page.getByLabel('Email',{exact:true}).fill(alice);
  await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Unable to verify access'})).toBeVisible({timeout:25000});
  await expect(page.getByRole('heading',{name:'Your membership'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Retry',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
  await page.unroute('http://127.0.0.1:8180/**');
  await page.getByRole('button',{name:'Retry',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your membership'})).toBeVisible({timeout:25000});
});
