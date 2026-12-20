import { blankWorkspace, DEMO_JOBS, fingerprint, readJob } from './domain.mjs';
const initial={...blankWorkspace(),locale:typeof document!=='undefined'&&document.documentElement.dataset.kestrelShell==='true'?'en':'de'};
const jobs=[{title:'Data Operations Intern',company:'Juniper North (fictional)',location:'Leipzig',description:'German B2 is required. An enrolled student in data science or a related field. Please attach your CV.',requirements:['SQL']},{title:'Junior Product Analyst',company:'Signal Finch (fictional)',location:'Berlin',description:'Fluent English is required. German is nice to have. Please submit a CV and short cover letter.',requirements:['spreadsheet analysis']}].map((j,i)=>({...j,id:`hosted-fixture-${i}`,url:'',demo:true,source:'Synthetic preview'}));
const clone=structuredClone;
let workspace=clone(initial),revision=0;const approvals=new Map();
const no=(s)=>{throw Error(s);};
export async function previewCall(path,body){
 if(path==='/api/state'&&body===undefined)return {revision,state:clone(workspace),csrf:'none-needed-in-demo',storageMode:'hosted-fixture'};
 if(path==='/api/intake/forget'){if(!workspace.demo){workspace={...blankWorkspace({demo:false}),locale:workspace.locale};revision++;approvals.clear();}return {revision};}
 if(path==='/api/intake/track'){
  const j=body?.job;if(!j||typeof body.letter!=='string'||!body.letter.trim()||body.letter.length>8000||!['de','en'].includes(body.locale))no('invalid_draft');
  const data=readJob(j);if(!data.url||!['www.arbeitnow.com','arbeitnow.com'].includes(new URL(data.url).hostname))no('invalid_source');
  const sample=body.sample===true;
  if(!sample&&workspace.demo){workspace={...workspace,demo:false,sandboxEnabled:false,profile:blankWorkspace({demo:false}).profile,jobs:workspace.jobs.filter(x=>!x.demo||workspace.entries[x.id])};approvals.clear();}
  let next=workspace.jobs.find(x=>x.url===data.url&&Boolean(x.demo)===sample);if(!next){next={...data,demo:sample,source:'Arbeitnow'};workspace.jobs.push(next);}
  next.intakeEvidence=Array.isArray(body.matches)?body.matches.slice(0,80).filter(m=>m&&typeof m.skill==='string'&&typeof m.cv==='string'&&typeof m.ad==='string').map(m=>({skill:m.skill.slice(0,120),cv:m.cv.slice(0,1000),ad:m.ad.slice(0,1000)})):[];
  workspace.drafts[next.id]={letter:body.letter,answers:'',prep:'',language:body.locale};workspace.entries[next.id]??={stage:'draft',notes:''};revision++;return {revision};
 }
 if(path==='/api/discovery'&&body?.load===true)return {source:'Synthetic job feed',retrieved:new Date().toISOString(),fixture:true,cached:false,jobs:clone(jobs)};
 if((path==='/api/state'||path==='/api/reset')&&body?.revision!==revision)no('state_conflict');
 if(path==='/api/reset'&&body?.confirmed===true){workspace={...blankWorkspace({demo:false}),locale:workspace.locale};revision++;approvals.clear();return {revision,state:clone(workspace)};}
 if(path==='/api/state'&&body?.state?.version===1){
  const next=clone(body.state);next.profile=clone(workspace.demo?initial.profile:blankWorkspace({demo:false}).profile);
  workspace=next;revision++;return {revision};
 }
 const plan=body?.plan;
 if(['/api/rehearsal/approve','/api/rehearsal/send'].includes(path)&&body.confirmed===true&&workspace.demo&&workspace.sandboxEnabled&&plan?.provider==='sandbox'&&plan?.recipient==='training@example.invalid'&&DEMO_JOBS.some(j=>j.id===plan.id&&j.company===plan.company&&j.title===plan.role)){
  const digest=await fingerprint(plan);
  if(path.endsWith('/approve')){const approvalId=crypto.randomUUID(),expires=Date.now()+600000;approvals.set(approvalId,{digest,expires});return {approvalId,expires};}
  const item=approvals.get(body.id);if(!item||item.digest!==digest||item.expires<Date.now())no('package_changed');
  if(item.receipt)return {...item.receipt,duplicate:true};
  return item.receipt={id:crypto.randomUUID(),at:new Date().toISOString(),jobId:plan.id,status:'rehearsed',transport:'sandbox',delivered:false};
 }
 return no('route_missing');
}
