import {listingText} from './discovery-shared.mjs';
import {assessReadiness} from '../legacy/readiness.mjs';
export const PUBLIC_LISTINGS='https://www.arbeitnow.com/api/job-board-api?page=1';
const labels=[['HubSpot','hubspot'],['CRM','crm','kundenbeziehungsmanagement'],['Salesforce','salesforce'],['Email marketing','email marketing','e-mail-marketing','email campaigns','e-mail-kampagnen','marketing-mails','newsletter'],['A/B testing','a/b testing','a/b-tests','a/b test'],['Lead generation','lead generation','leadgenerierung','lead-qualifizierung'],['RevOps','revops','revenue operations','sales operations'],['Data hygiene','data hygiene','datenpflege','datenbereinigung','data cleaning'],['Campaigns','campaigns','kampagnen','campaign management'],['Content marketing','content marketing','content creation','content-erstellung'],['Social media','social media','social-media'],['Digital marketing','digital marketing','online marketing'],['SEO','seo','suchmaschinenoptimierung'],['Google Ads','google ads'],['Google Analytics','google analytics','ga4'],['Market research','market research','marktforschung'],['Excel','excel','google sheets','tabellenkalkulation'],['Power BI','power bi','powerbi'],['Tableau','tableau'],['Dashboards','dashboards','dashboard'],['Data analysis','data analysis','datenanalyse','data analytics'],['SQL','sql'],['Python','python'],['JavaScript','javascript'],['TypeScript','typescript'],['React','react'],['Java','java'],['C#','c#'],['C++','c++'],['HTML','html'],['CSS','css'],['Figma','figma'],['Adobe','adobe','photoshop','illustrator'],['WordPress','wordpress'],['Git','git','github','gitlab'],['APIs','api','apis','rest-api'],['AWS','aws','amazon web services'],['Azure','azure'],['Docker','docker'],['Kubernetes','kubernetes','k8s'],['Automation','automation','automatisierung','zapier','n8n'],['Project management','project management','projektmanagement'],['Stakeholder management','stakeholder management','stakeholder-management'],['Customer service','customer service','kundenservice','kundenbetreuung'],['Recruiting','recruiting','personalgewinnung'],['Accounting','accounting','buchhaltung','rechnungswesen'],['SAP','sap'],['Product management','product management','produktmanagement'],['Agile methods','scrum','kanban'],['Logistics','logistics','logistik'],['Supply chain','supply chain','lieferkette'],['Procurement','procurement','einkauf'],['GDPR','gdpr','dsgvo'],['Communications','communications','kommunikation'],['B2B','b2b'],['Content management','content management','cms'],['Canva','canva'],['Events','event management','eventmarketing'],['Testing','software testing','test automation'],['User research','user research','ux research'],['Quality assurance','quality assurance','qualitätssicherung'],['Editing','editing','edited manuscripts','lektorat','redaktion'],['Proofreading','proofreading','proofread','korrekturlesen','korrektorat'],['Cataloguing','cataloguing','cataloging','catalogued','katalogisierung'],['Transcription','transcription','transcribing','transcribed','transkription'],['Archiving','archives','archiving','archivierung'],['Library services','library services','library assistant','bibliothek'],['Translation','translation','translated','übersetzung']];
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const terms=labels.map(([skill,...a])=>({skill,re:new RegExp(`(?:^|[^\\p{L}\\p{N}+#])(?:${a.map(esc).join('|')})(?=$|[^\\p{L}\\p{N}+#])`,'iu')}));
const termHit=(term,line)=>term.skill!=='Excel'?term.re.test(line):/\b(?:microsoft excel|ms excel|google sheets|tabellenkalkulation)\b/i.test(line)||(/\bExcel\b/.test(line)&&!/(?:\bto excel\b|\bexcel (?:at|in|as|under|by)\b)/i.test(line));
const clean=x=>String(x??'').normalize('NFKC').replace(/\u00ad/g,'').replace(/[\t ]+/g,' ').trim();
const negative=x=>/\b(?:no|without|kein(?:e|en|er|es)?|ohne)\s+.{0,45}\b(?:experience|kenntnisse|erfahrung|skills?)\b|\b(?:currently learning|derzeit lerne)\b/i.test(x);
const lines=text=>String(text??'').split(/\r?\n/).map(clean).filter(x=>x.length>=3&&x.length<=1000&&!negative(x));
export function indexCv(text){
 const relevant=lines(String(text).slice(0,60000)).filter(x=>!/@|https?:\/\/|\+\d[\d ()-]{7,}/i.test(x));
 return terms.flatMap(({skill,re})=>{const quote=relevant.find(x=>x.length>=20&&termHit({skill,re},x))||relevant.find(x=>termHit({skill,re},x));return quote?[{skill,quote}]:[];});
}
export function normalizeFeed(raw){
 if(!Array.isArray(raw?.data))throw Error('bad_feed');const unique=new Map();
 for(const x of raw.data.slice(0,300)){
  if(!x||typeof x!=='object')continue;
  const title=clean(x.title).slice(0,140),company=clean(x.company_name).slice(0,140),location=clean(x.location).slice(0,120);let u;
  try{u=new URL(x.url);}catch{continue;}
  if(!title||!company||u.protocol!=='https:'||!['www.arbeitnow.com','arbeitnow.com'].includes(u.hostname)||u.username||u.password||!u.pathname.startsWith('/jobs/'))continue;
  u.hash='';u.search='';const description=listingText(x.description);if(!description)continue;
  if(!unique.has(u.href))unique.set(u.href,{title,company,location,url:u.href,description,remote:x.remote===true,posted:Number.isSafeInteger(x.created_at)&&x.created_at>0?x.created_at:null});
 }
 return [...unique.values()];
}
// Policy and recruitment boilerplate are not job duties. Keep these rules positive and
// bounded so genuine interview or transcription duties earlier in an ad still count.
const nonRoleHeading=/^(?:ai in (?:our|the) interview(?:ing)? process|use of ai (?:during|in) (?:our |the )?interview(?:s| process)|candidate ai policy|candidate (?:data )?privacy (?:policy|notice)|privacy policy(?: for applicants| \(.{1,50}applicants?\))?|equal (?:employment )?opportunity(?: statement)?|recruitment process|(?:our |the )?(?:hiring|application|interview) process|informationen zum bewerbungsprozess|datenschutz(?:hinweise)? für bewerbende)\s*(?::|[.?!]?$)/i;
const roleHeading=/^(?:role responsibilities|your responsibilities|your tasks|your role|what you(?:'ll| will) do|requirements|qualifications|what you bring|responsibilities|deine aufgaben|dein profil|das bringst du mit|anforderungen)\s*:?$/i;
const nonRoleLine=/(?:^find (?:more )?(?:english[- ]speaking )?jobs.{0,90}\bon arbeitnow\b|\b(?:select interviews|your interview|interviews with candidates)\b.{0,100}\b(?:recorded|notetaker|transcri\w+|summari\w+)\b|\b(?:interview notetaker|interview note-taking|ai interview technologies|candidate privacy notice|candidate ai policy)\b|\b(?:bewerbungsgespräche|vorstellungsgespräche)\b.{0,75}\b(?:aufgezeichnet|transkribiert)\b)/i;
function roleLines(description,keepHeadings=false){
 let excluded=false;
 return String(description??'').split(/\r?\n/).map(clean).filter(line=>{
  if(nonRoleHeading.test(line)){excluded=true;return false;}
  if(roleHeading.test(line)){excluded=false;return keepHeadings;}
  return !excluded&&!nonRoleLine.test(line)&&line.length>=3&&line.length<=1000&&!negative(line);
 });
}
export function matchListings(cvEvidence,jobs){
 const cv=new Map(cvEvidence.map(r=>[r.skill,r.quote]));
 return jobs.flatMap(job=>{
  const adLines=roleLines(job.description),title=clean(job.title);
  const evaluated=terms.flatMap(({skill,re})=>{const ad=adLines.find(x=>termHit({skill,re},x))||(termHit({skill,re},title)?title:'');return ad?[{skill,ad,cv:cv.get(skill)||''}]:[];});
  const matched=evaluated.filter(x=>x.cv);if(!matched.length)return [];
  const {requirements,language}=readJobLanguage(job.description);
  return [{job,coverage:{matched:matched.length,total:evaluated.length},rank:matched.length+matched.length/evaluated.length/4,matched,gaps:evaluated.filter(x=>!x.cv).map(x=>x.skill),requirements,language}];
 }).sort((a,b)=>b.rank-a.rank||(b.job.posted||0)-(a.job.posted||0)||a.job.title.localeCompare(b.job.title));
}
function readJobLanguage(description){
 const adLines=roleLines(description);const languageRows=assessReadiness(roleLines(description,true).join('\n')).filter(x=>['german','english'].includes(x.key));const requirements=[...languageRows,...assessReadiness(description).filter(x=>['education','authorization'].includes(x.key))];
 const german=requirements.find(x=>x.key==='german');
 const optional=line=>/\b(?:nice to have|preferred|optional|wünschenswert|von vorteil|is a plus|not required|not essential|kein muss)\b/i.test(line);
 const pairedGerman=adLines.find(line=>!optional(line.split(/[;,](?=\s*(?:weitere|and other|other|additional|zusätzliche)\b)/i)[0])&&/\b(?:verhandlungssicher\w*|fließend\w*|flüssig\w*)\b.{0,50}\b(?:deutsch(?:kenntnisse)?\s*-?\s*(?:und|sowie|\/|&)\s*(?:englisch(?:kenntnisse)?)|englisch(?:kenntnisse)?\s*-?\s*(?:und|sowie|\/|&)\s*deutsch(?:kenntnisse)?)\b/i.test(line));
 const direct=pairedGerman||adLines.find(line=>!optional(line)&&/\b(?:dein deutsch ist auf|your german is at)\s+(?:dem )?[abc][12]\b/i.test(line))||adLines.find(line=>!optional(line)&&/\b(?:must be fluent in german|fluent german (?:is|are) (?:required|essential)|fluent in (?:both )?german and english is (?:required|essential)|german (?:is|language skills are) (?:required|essential)|deutsch(?:kenntnisse)? (?:sind|ist) (?:pflicht|erforderlich|zwingend)|(?:pflicht|zwingend erforderlich):? deutsch)\b/i.test(line));
 const explicit=german?.evidence.find(x=>x.rank==='required');
 const expected=german?.evidence.find(x=>['listed','mentioned'].includes(x.rank)&&!optional(x.quote)&&(x.level||/\b(?:fluent|business fluency|native|proficient|sehr gute|fließende|verhandlungssicher\w*)\b/i.test(x.quote)));
 const germanNotRequired=line=>/\b(?:no german (?:is )?required|german (?:is )?not (?:required|necessary|essential)|german.{0,40}but not required|deutsch(?:kenntnisse)? (?:sind|ist) nicht erforderlich|kein deutsch (?:ist )?erforderlich)\b/i.test(line);
 const notRequired=german?.evidence.find(x=>germanNotRequired(x.quote))?.quote||adLines.find(germanNotRequired);
 const task=adLines.find(line=>/\b(?:write|writing|create|draft|edit|produce|translate|communicate|respond|phone support|verfassen|schreiben|bearbeiten|übersetzen|kommunizieren)\b.{0,115}\b(?:in german|auf deutsch|in deutscher sprache)\b/i.test(line)&&!optional(line)&&!german?.evidence.some(x=>x.rank==='bonus'&&x.quote===line));
 const englishRequired=requirements.find(x=>x.key==='english')?.evidence.find(x=>x.rank==='required');
 const en=adLines.find(line=>/\b(?:working language (?:is|will be) english|work(?:ing)? in english|english is our (?:working|company|team) language|english[- ]speaking (?:team|workplace)|arbeitssprache ist englisch|wir arbeiten auf englisch)\b/i.test(line));
 if(german&&direct&&!explicit)german.evidence.unshift({quote:direct,rank:'required'});
 if(german&&task&&!german.evidence.some(x=>x.rank==='role_task'&&x.quote===task))german.evidence.unshift({quote:task,rank:'role_task'});
 if(german&&notRequired){german.evidence=german.evidence.filter(x=>!germanNotRequired(x.quote));german.evidence.unshift({quote:notRequired,rank:'notRequired'});}
 const language=direct||explicit||task?{kind:'german',quote:direct||explicit?.quote||task}:expected?{kind:'german-level',quote:expected.quote}:en?{kind:'english',quote:en}:englishRequired?{kind:'english-required',quote:englishRequired.quote}:{kind:'unknown',quote:''};
 return {requirements,language};
}
export function classifyJobLanguage(description){return readJobLanguage(description).language;}
export function cvStudentContext(text){
 return lines(text).some(line=>/\b(?:current(?:ly)? (?:enrol(?:led|ment)|study(?:ing)?|pursuing)|first[- ](?:year|semester)|[2-9](?:nd|rd|th)[- ](?:year|semester)|(?:i am|i['’]m) (?:a|an) .{0,26}student|(?:bachelor'?s|master'?s|msc|bsc|university) student|studiere derzeit|im .{0,16}semester|student(?:in)? im .{0,22}semester|aktuell im (?:bachelor|master))\b/i.test(line));
}
export function roleStagePriority(title){
 if(/\b(?:internship|intern|praktikum|praktikant|working student|werkstudent|junior|entry.level|trainee|graduate)\w*/i.test(title))return 0;
 return /\b(?:senior|lead|head of|principal|director|expert|staff (?:engineer|designer)|vp|chief)\b/i.test(title)?2:1;
}
export function cvCareerIntent(text){
 for(const line of lines(text)){
  if(!/\b(?:seeking|looking for|searching for|interested in|seeking a|suche|auf der suche nach)\b/i.test(line))continue;
  if(/\b(?:working student|werkstudent)\w*/i.test(line))return 'student';if(/\b(?:internship|praktikum)\b/i.test(line))return 'intern';if(/\b(?:junior|entry.level)\b/i.test(line))return 'junior';
 }
 return 'all';
}
export function makeIntakeDraft(result,locale){
 const a=result.job;const evidence=[...new Set(result.matched.slice(0,4).map(r=>r.cv))].map(q=>`• ${q.replace(/^(?:[-–*•]|\d+[.)])\s+/, '')}`).join('\n');
 return (locale==='de'?`Guten Tag,\n\nich interessiere mich für die Stelle ${a.title} bei ${a.company}. Diese Beispiele aus meinem Lebenslauf passen zu Themen in Ihrer Ausschreibung:\n\n${evidence}`:`Hello,\n\nI'm interested in the ${a.title} role at ${a.company}. These examples from my CV relate to topics in your posting:\n\n${evidence}`).slice(0,7900);
}
export async function fetchPublicListings({fetcher=fetch,now=Date.now}={}){
 const r=await fetcher(PUBLIC_LISTINGS,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',headers:{Accept:'application/json'},signal:AbortSignal.timeout(16000)});
 if(!r.ok)throw Error(r.status===429?'rate_limited':'feed_unavailable');
 const reader=r.body?.getReader();if(!reader)throw Error('bad_feed');const decoder=new TextDecoder('utf-8',{fatal:true});let payload='',size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>10000000)throw Error('feed_too_large');payload+=decoder.decode(value,{stream:true});}payload+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
 return {jobs:normalizeFeed(JSON.parse(payload)),asOf:new Date(now()).toISOString()};
}
