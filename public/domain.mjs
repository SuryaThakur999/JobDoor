export const APP_VERSION=1;
export const LANES=['interested','draft','review','applied','interview','closed'];
export const DEMO_JOBS=[
 {id:'north-demo',company:'Nordbogen Studio',title:'Product Operations Specialist',location:'Leipzig · Hybrid',country:'DE',salary:'54.000–66.000 €',url:'',demo:true,description:'Koordiniere die Abläufe eines Produktteams, pflege Berichte und begleite die Einführung neuer Prozesse. Das Team arbeitet hybrid in Leipzig.',requirements:['SQL','Stakeholder management','Process design']},
 {id:'field-demo',company:'Fernfeld Labs',title:'Customer Insights Analyst',location:'Berlin · Remote',country:'DE',salary:'57.000–70.000 €',url:'',demo:true,description:'Analysiere Nutzerfeedback und baue verständliche Berichte für Produkt und Service. Flexible Zusammenarbeit innerhalb Deutschlands.',requirements:['SQL','Dashboards','Qualitative research']},
 {id:'drift-demo',company:'Driftwood Works',title:'Business Operations Associate',location:'Dublin · Hybrid',country:'IE',salary:'Not disclosed',url:'',demo:true,description:'Support a small operations team with internal reporting, planning, and supplier coordination.',requirements:['Dashboards','Forecasting','Vendor management']}
];
export const INITIAL_PROFILE={name:'Alex Example',location:'Leipzig, DE',languages:'Deutsch, English',authorization:'',cv:'',evidence:[{skill:'SQL',proof:'Queried and checked product event data for recurring reports.'},{skill:'Dashboards',proof:'Built a weekly view of product quality and team workload.'},{skill:'Stakeholder management',proof:'Aligned reporting definitions across product and support.'}]};
export function blankWorkspace({demo=true}={}){return {version:APP_VERSION,demo,locale:'de',jobs:demo?structuredClone(DEMO_JOBS):[],profile:demo?structuredClone(INITIAL_PROFILE):{name:'',location:'',languages:'',authorization:'',cv:'',evidence:[]},entries:{},drafts:{},approvals:{},receipts:[],sandboxEnabled:false};}
const norm=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const text=(x,max)=>typeof x==='string'?x.trim().slice(0,max):'';
export function externalLink(raw){try{const u=new URL(raw);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}return '';}
export function readJob(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('job_invalid');
 const title=text(input.title,140),company=text(input.company,140),description=text(input.description,16000);
 if(!title||!company||!description)throw new Error('job_missing');
 if(input.url&&!externalLink(input.url))throw new Error('job_link');
 const requirements=Array.isArray(input.requirements)?input.requirements.map(term=>text(term,100)).filter(Boolean).slice(0,20):[];
 return {id:globalThis.crypto.randomUUID(),title,company,description,location:text(input.location,120),country:text(input.country,2).toUpperCase(),salary:text(input.salary,100),url:externalLink(input.url),demo:false,requirements:[...new Set(requirements)]};
}
export function evidenceMatch(job,profile){
 const proof=new Map((profile.evidence||[]).filter(x=>norm(x.skill)&&text(x.proof,900)).map(x=>[norm(x.skill),x.proof]));
 const rows=(job.requirements||[]).map(requirement=>({requirement,proof:proof.get(norm(requirement))||''}));
 const matches=rows.filter(x=>x.proof).length;
 // We report evidence coverage, not predicted hiring probability or applicant quality.
 return {rows,matches,total:rows.length,coverage:rows.length?Math.round(matches*100/rows.length):null};
}
export function draftText(job,profile,locale='en'){
 const {rows}=evidenceMatch(job,profile), safe=rows.filter(r=>r.proof).slice(0,3), gaps=rows.filter(r=>!r.proof);
 const evidence=safe.map(r=>`• ${r.requirement}: ${r.proof}`).join('\n');const name=text(profile.name,120);
 const head=locale==='de'?`Guten Tag,\n\nich interessiere mich für die Stelle ${job.title} bei ${job.company}.`:`Hello,\n\nI'm interested in the ${job.title} role at ${job.company}.`;
 const proof=evidence?(locale==='de'?`\n\nZu den Aufgaben in Ihrer Anzeige passen diese Beispiele aus meiner Arbeit:\n\n${evidence}`:`\n\nThese examples from my work relate to the role:\n\n${evidence}`):'';
 const letter=head+proof+(name?(locale==='de'?`\n\nFreundliche Grüße\n${name}`:`\n\nKind regards,\n${name}`):'');
 const prep=locale==='de'?`Vorbereitung: ${job.company}\n\n${safe.map(r=>`• ${r.requirement}: Beschreibe die Ausgangslage, deinen Beitrag und das Ergebnis.\n  Vorhandener Beleg: ${r.proof}`).join('\n')}\n\nOffene Fragen\n${gaps.map(r=>`• Wie wichtig ist ${r.requirement} für den Einstieg?`).join('\n')}\n• Woran wird Erfolg in den ersten 90 Tagen gemessen?`:`Interview prep: ${job.company}\n\n${safe.map(r=>`• ${r.requirement}: Explain the situation, what you did, and the result.\n  Existing evidence: ${r.proof}`).join('\n')}\n\nOpen questions\n${gaps.map(r=>`• How important is ${r.requirement} in the first few months?`).join('\n')}\n• What would success in the first 90 days look like?`;
 return {letter,prep};
}
export function effectiveCv(profile){const manual=text(profile.cv,12000);if(manual)return manual;return [text(profile.name,120),text(profile.location,100),...(profile.evidence||[]).map(e=>`• ${text(e.skill,100)}: ${text(e.proof,900)}`)].filter(Boolean).join('\n');}
export function planFor(job,profile,draft){return {id:job.id,provider:'sandbox',recipient:'training@example.invalid',company:job.company,role:job.title,source:job.url||'demo only',letter:text(draft.letter,8000),resume:effectiveCv(profile),answers:text(draft.answers,4000)};}
export async function fingerprint(plan){const ordered=['id','provider','recipient','company','role','source','letter','resume','answers'].map(k=>plan[k]);const hash=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(ordered)));return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function canRehearse({enabled,demo,job,plan,approval,now=Date.now()}){return Boolean(enabled&&demo&&job?.demo&&approval?.expires>now&&approval.digest===await fingerprint(plan)&&plan?.provider==='sandbox'&&plan.recipient==='training@example.invalid'&&plan.letter&&plan.resume);}
export function csvExport(entries,jobs){const esc=value=>{let v=String(value??'');if(/^[\s\u0000-\u001f]*[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"';};return ['company,role,location,stage,notes',...jobs.filter(j=>entries[j.id]).map(j=>[j.company,j.title,j.location,entries[j.id].stage,entries[j.id].notes].map(esc).join(','))].join('\r\n')+'\r\n';}
