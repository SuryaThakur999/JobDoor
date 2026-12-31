import{d as e,l as t,r as n,t as r}from"./domain-x9a750d6d6fe794.js";function JDGreenhouseIdentity(input){
 if(typeof input!=='string')return null;
 const m=/^https:\/\/(?:job-boards|boards)\.greenhouse\.io\/([a-z0-9-]{1,60})\/jobs\/([1-9][0-9]{2,15})\/?$/iu.exec(input.trim());
 if(!m)return null;const board=m[1].toLowerCase();return {key:`greenhouse:${board}:${m[2]}`,url:`https://job-boards.greenhouse.io/${board}/jobs/${m[2]}`};
}
function JDSameGreenhouse(a,b){const x=JDGreenhouseIdentity(a),y=JDGreenhouseIdentity(b);return !!x&&x.key===y?.key;}
function JDApplyTarget(job){
 try{
  const u=new URL(job?.url||''); if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  let k=null,p=u.pathname.replace(/\/$/u,'');
  if(['job-boards.greenhouse.io','boards.greenhouse.io'].includes(u.hostname)&&/^\/[a-z0-9-]+\/jobs\/[1-9]\d{2,15}$/iu.test(p)){
   const [,board,,id]=p.split('/'); if(job.openCheck==='verified'&&job.atsKey===`greenhouse:${board.toLowerCase()}:${id}`)return {url:'https://job-boards.greenhouse.io'+p,key:job.atsKey,source:'Greenhouse',direct:true};
  }else if(u.hostname==='flix.careers'&&/^\/job\/[1-9]\d{2,15}$/u.test(p)&&u.searchParams.get('gh_jid')===p.split('/').pop()&&job.openCheck==='verified'&&job.atsKey===`greenhouse:flix:${p.split('/').pop()}`){
   return {url:u.origin+p+'?gh_jid='+u.searchParams.get('gh_jid'),key:job.atsKey,source:'Greenhouse',direct:true};
  }else if(u.hostname==='spreadgroup.recruitee.com'&&/^\/o\/[a-z0-9-]+$/iu.test(p)&&job.openCheck==='verified')k=['Recruitee',true];
  else if((u.hostname==='arbeitnow.com'||u.hostname==='www.arbeitnow.com')&&/^\/jobs\/[\w%/-]+$/u.test(p))k=['Arbeitnow',false];
  else if(u.hostname==='jobicy.com'&&/^\/jobs\/\d+-[a-z0-9-]+$/iu.test(p))k=['Jobicy',false];
  else if(['jobs.lever.co','jobs.eu.lever.co','jobs.ashbyhq.com'].includes(u.hostname)&&/^\/[a-z0-9-]+\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(p)&&job.openCheck==='verified')k=[u.hostname.includes('lever')?'Lever':'Ashby',true];
  return k?{url:u.origin+p,key:u.origin.replace('://www.arbeitnow.com','://arbeitnow.com')+p,source:k[0],direct:k[1]}:null;
 }catch{return null;}
}
function JDApplyMeta(x){
 if(!x||!['prepared','handoff','reported'].includes(x.state)||['prepared','handoff','reported'].indexOf(x.state)<0)return null;
 const time=y=>typeof y==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(y)&&Number.isFinite(Date.parse(y))?y:'';
 const preparedAt=time(x.preparedAt),handoffAt=time(x.handoffAt),reportedAt=time(x.reportedAt);
 if(!preparedAt||x.state!=='prepared'&&!handoffAt||x.state==='reported'&&!reportedAt)return null;
 return {state:x.state,preparedAt,handoffAt,reportedAt,reference:x.state==='reported'&&typeof x.reference==='string'?x.reference.trim().slice(0,160):''};
}
var i={...n(),locale:typeof document<`u`&&document.documentElement.dataset.kestrelShell===`true`?`en`:`de`},a=[{title:`Data Operations Intern`,company:`Juniper North (fictional)`,location:`Leipzig`,description:`German B2 is required. An enrolled student in data science or a related field. Please attach your CV.`,requirements:[`SQL`]},{title:`Junior Product Analyst`,company:`Signal Finch (fictional)`,location:`Berlin`,description:`Fluent English is required. German is nice to have. Please submit a CV and short cover letter.`,requirements:[`spreadsheet analysis`]}].map((e,t)=>({...e,id:`hosted-fixture-${t}`,url:``,demo:!0,source:`Synthetic preview`})),o=structuredClone,s=o(i),c=0,l=new Map,u=e=>{throw Error(e)};async function d(d,f){if(d===`/api/checkpoint/restore`){(f?.revision!==c||f?.state?.jobDoorCheckpoint!==1||f?.state?.version!==1)&&u(`state_conflict`);let e=o(f.state);return delete e.intake,delete e.jobDoorCheckpoint,e.sandboxEnabled=!1,e.approvals={},s=e,c++,l.clear(),{revision:c}}if(d===`/api/state`&&f===void 0)return{revision:c,state:o(s),csrf:`none-needed-in-demo`,storageMode:`hosted-fixture`};if(d===`/api/intake/forget`)return s.demo||(s={...n({demo:!1}),locale:s.locale},c++,l.clear()),{revision:c};if(d==='/api/intake/application'){
 const target=JDApplyTarget(f?.job),op=f?.action,draft=f?.draft;
 if(!target||f?.sample||op==='handoff'&&(!target.direct||f.confirmed!==true)||!['save','handoff','report'].includes(op)||f.revision!==c)u('application_invalid');
 const existing=s.jobs.filter(j=>!j.demo&&(j.url===target.url||JDSameGreenhouse(j.url,target.url)||j.applyKey===target.key));
 if(existing.length>1)u('application_duplicate');
 let job=existing[0],prior=job&&s.entries[job.id],meta=JDApplyMeta(prior?.application);
 if(op==='report'){
  if(meta?.state==='reported')return {revision:c,id:job.id,application:meta};
  if(!job||meta?.state!=='handoff'||f.confirmed!==true||typeof f.reference!=='string'||f.reference.length>160)u('application_unconfirmed');
  meta={...meta,state:'reported',reportedAt:new Date().toISOString(),reference:f.reference.trim()};
  s.entries[job.id]={...prior,stage:['draft','review'].includes(prior.stage)?'applied':prior.stage,application:meta};c++;
  return {revision:c,id:job.id,application:meta};
 }
 if(!draft||!['en','de'].includes(draft.language)||typeof draft.letter!=='string'||draft.letter.length>8000||typeof draft.answers!=='string'||draft.answers.length>4000)u('application_invalid');
 if(!job){const row=e({...f.job,url:target.url});if(!row.title||!row.company||row.url!==target.url||s.jobs.length>=120)u('application_invalid');job={...row,demo:false,source:target.source,applyKey:target.key};}
 const saved=s.drafts[job.id];
 if(JSON.stringify(saved??null)!==JSON.stringify(f.expected??null))u('application_changed');
 if(!existing.length){if(s.demo){s={...s,demo:false,sandboxEnabled:false,profile:n({demo:false}).profile,jobs:s.jobs.filter(j=>!j.demo||s.entries[j.id])};l.clear();}s.jobs.push(job);}
 const now=new Date().toISOString();meta=meta??{state:'prepared',preparedAt:now,handoffAt:'',reportedAt:'',reference:''};
 if(op==='handoff'&&meta.state==='prepared')meta={...meta,state:'handoff',handoffAt:now};
 s.drafts[job.id]={...saved,letter:draft.letter,answers:draft.answers,prep:saved?.prep??'',language:draft.language};
 s.entries[job.id]={...prior,stage:prior?.stage??'draft',notes:prior?.notes??'',application:meta};c++;
 return {revision:c,id:job.id,application:meta,draft:o(s.drafts[job.id])};
}
if(d===`/api/intake/track`){let t=f?.job;(!t||typeof f.letter!=`string`||!f.letter.trim()||f.letter.length>8e3||![`de`,`en`].includes(f.locale))&&u(`invalid_draft`);let r=e(t),i=f.sample===!0,origin=`Arbeitnow`;let gh=JDGreenhouseIdentity(r.url);if(gh){if(i||t.openCheck!==`verified`||t.atsKey!==gh.key)u(`invalid_source`);origin=`Greenhouse`;r.url=gh.url;}else if(!r.url||![`www.arbeitnow.com`,`arbeitnow.com`].includes(new URL(r.url).hostname))u(`invalid_source`);!i&&s.demo&&(s={...s,demo:!1,sandboxEnabled:!1,profile:n({demo:!1}).profile,jobs:s.jobs.filter(e=>!e.demo||s.entries[e.id])},l.clear());let a=s.jobs.find(e=>!!e.demo===i&&(e.url===r.url||gh&&JDSameGreenhouse(e.url,r.url)));if(a&&Object.hasOwn(s.drafts,a.id)&&(gh||s.entries[a.id]?.application)){if(!s.entries[a.id]){s.entries[a.id]={stage:`draft`,notes:``};c++;}return {revision:c,alreadySaved:true,id:a.id};}return a||(a={...r,demo:i,source:origin},s.jobs.push(a)),a.intakeEvidence=Array.isArray(f.matches)?f.matches.slice(0,80).filter(e=>e&&typeof e.skill==`string`&&typeof e.cv==`string`&&typeof e.ad==`string`).map(e=>({skill:e.skill.slice(0,120),cv:e.cv.slice(0,1e3),ad:e.ad.slice(0,1e3)})):[],s.drafts[a.id]={letter:f.letter,answers:``,prep:``,language:f.locale},s.entries[a.id]??={stage:`draft`,notes:``},c++,{revision:c}}if(d===`/api/discovery`&&f?.load===!0)return{source:`Synthetic job feed`,retrieved:new Date().toISOString(),fixture:!0,cached:!1,jobs:o(a)};if((d===`/api/state`||d===`/api/reset`)&&f?.revision!==c&&u(`state_conflict`),d===`/api/reset`&&f?.confirmed===!0)return s={...n({demo:!1}),locale:s.locale},c++,l.clear(),{revision:c,state:o(s)};if(d===`/api/state`&&f?.state?.version===1){let e=o(f.state);return e.profile=o(s.demo?i.profile:n({demo:!1}).profile),s=e,c++,{revision:c}}let p=f?.plan;if([`/api/rehearsal/approve`,`/api/rehearsal/send`].includes(d)&&f.confirmed===!0&&s.demo&&s.sandboxEnabled&&p?.provider===`sandbox`&&p?.recipient===`training@example.invalid`&&r.some(e=>e.id===p.id&&e.company===p.company&&e.title===p.role)){let e=await t(p);if(d.endsWith(`/approve`)){let t=crypto.randomUUID(),n=Date.now()+6e5;return l.set(t,{digest:e,expires:n}),{approvalId:t,expires:n}}let n=l.get(f.id);return(!n||n.digest!==e||n.expires<Date.now())&&u(`package_changed`),n.receipt?{...n.receipt,duplicate:!0}:n.receipt={id:crypto.randomUUID(),at:new Date().toISOString(),jobId:p.id,status:`rehearsed`,transport:`sandbox`,delivered:!1}}return u(`route_missing`)}export{d as t,JDSameGreenhouse,JDApplyTarget,JDApplyMeta};