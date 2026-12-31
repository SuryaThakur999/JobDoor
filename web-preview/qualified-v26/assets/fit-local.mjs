// Private candidate. CV/plain evidence is only consumed in this module, never handed to the listing reader.
const text=x=>String(x??'').normalize('NFKC').replace(/[\u00ad\u200b]/g,'');
export const flat=x=>text(x).replace(/\s+/g,' ').trim();
const norm=x=>flat(x).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
const split=x=>text(x).split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
const roleMap={
 marketing:{title:/\b(marketing|marketer|demand gen(?:eration)?|growth (?:manager|marketer)|lifecycle manager|kommunikationsmanager)\b/i, proof:[/\b(campaigns?|kampagnen|demand generation|lead generation)\b/i,/\b(google ads|paid search|paid social|ad spend|seo|ga4|analytics|attribution|sea)\b/i,/\b(crm|lifecycle|hubspot|salesforce|segmentation|nurtur\w*|email marketing)\b/i,/\b(product marketing|go.to.market|product positioning|sales enablement|competitive intelligence|produktmarketing)\b/i]},
 analytics:{title:/\b((?:product|data|bi|insights?|business intelligence|reporting|marketing analytics) (?:data )?analyst|analyst, (?:product|data)|analytics (?:analyst|engineer|manager)|analytics\b|datenanalyst\w*|data scientist|(?:analytics|insights|data) (?:&|and) (?:analytics|insights|data) analyst|analyst[ ,]+(?:analytics|insights|business intelligence)|analytics (?:specialist|associate))\b/i,proof:[/\b(sql|snowflake|dbt|bigquery|redshift|data models?)\b/i,/\b(dashboards?|looker|tableau|power bi|data visuali\w*)\b/i,/\b(funnel\w*|cohorts?|product (?:analytics|metrics|performance)|customer behavio[u]?r|user journeys?|performance metrics|retention|activation|experiments?|a\/b test\w*)\b/i,/\b(python|excel|data quality|statistics|pandas|statistical)\b/i]},
 financialCrime:{title:/\b(aml|bsa|kyc|compliance analyst|financial crime|transaction monitoring|sanctions analyst|fraud risk|governance risk .*compliance|geldwasche|geldwäsche)\b/i,proof:[/\b(aml|bsa|kyc|due diligence|money laundering|geldwäsche)\b/i,/\b(transaction monitoring|investigat\w*|alerts?|suspicious transactions|case\s+(?:management|queues?))\b/i,/\b(ofac|sar|sanctions?|adverse.media|escalat\w*)\b/i,/\b(bsa\/aml|regulatory|compliance|audit.ready|compliance reporting)\b/i]},
 software:{title:/\b(backend|back.end|software (?:developer|engineer|entwickler\w*)|web developer|full.stack|site reliability|sre|platform engineer|staff engineer|product engineer|softwareentwicklung)\b/i,proof:[/\b(python|java|golang|typescript|django|fastapi|node\.?js|ruby|kotlin|c\+\+)\b/i,/\b(rest|apis?|services?|backend|webhook\w*|microservices)\b/i,/\b(postgre\w*|sql|database\w*|query optimization|data pipelines?)\b/i,/\b(ci\/cd|docker|aws|monitoring|observability|sqs|terraform|testing|test suites?)\b/i]},
 supply:{title:/\b(supply.chain|supply plan\w*|demand plan\w*|materials? (?:plan\w*|analyst)|inventory (?:analyst|plan\w*)|production plan\w*|logistik|disponent\w*|bedarfsplan\w*)\b/i,proof:[/\b(demand|forecast\w*|forecast bias|s&op|bedarfsplan\w*)\b/i,/\b(inventory|replenish\w*|safety.stock|reorder|stockouts?|service.level|lieferzeiten)\b/i,/\b(sap|excel|erp|mrp|power bi|power query|sql)\b/i,/\b(purchase.orders?|suppliers?|sku|warehous\w*|supply.plan\w*)\b/i]},
 success:{title:/\b(customer success|customer onboarding|customer account manager|technical account manager|client success|customer adoption|kundenbetreu\w*)\b/i,proof:[/\b(onboard\w*|implementation|adoption|enablement)\b/i,/\b(renewal\w*|retention|expansion|customer.portfolio|qbr|business reviews?)\b/i,/\b(salesforce|gainsight|saas|crm|customer (?:health|success))\b/i,/\b(stakeholder\w*|account\w*|customer training|kunden)\b/i]},
 design:{title:/\b(product design\w*|ux\s*(?:[\/&-]\s*ui)?\s+design\w*|ui\s*(?:[\/&-]\s*ux)?\s+design\w*|interaction design\w*|user experience (?:design\w*|research\w*)|ux researcher|design lead)\b/i,proof:[/\b(figma|wireframe\w*|prototyp\w*|interaction design)\b/i,/\b(user research|usability|interviews?|accessibility|ux research)\b/i,/\b(product design|design.systems?|design qa|mobile app|ios|android|responsive)\b/i,/\b(portfolio|case studies|design.sprint|design crit|handoff)\b/i]},
 cloudData:{title:/\b(cloud|data engineer\w*|dateningenie\w*|data platform|data (?:&|and) digital solutions|ai insights|intelligent automation|datacenter|data.*(trainee|graduate)|(trainee|graduate).*data)\b/i,proof:[/\b(python|sql|data pipelin\w*|data engineering|daten\w*|etl|json)\b/i,/\b(azure|aws|gcp|cloud|datacenter|terraform|kubernetes|docker)\b/i,/\b(data quality|validation|test\w*|git|ci|automation|automatisierung)\b/i,/\b(analytics|power bi|dashboard\w*|report\w*|monitoring)\b/i]},
 finance:{title:/\b(financial (?:analyst|accountant|controller)|controll\w*|accounting|accountant|fp&a|buchhalt\w*|finanzanalyst\w*|finance analyst|billing analyst|finance associate)\b/i,proof:[/\b(sap|excel|power query|erp|kostenstellen)\b/i,/\b(month.end|monatsabschluss|accruals?|buchung\w*|accounting|accounting close)\b/i,/\b(reconcil\w*|abstimm\w*|invoices?|kreditoren|debitoren|beleg\w*)\b/i,/\b(variance|forecast\w*|budget\w*|soll.ist|controll\w*|financial report\w*)\b/i]},
 process:{title:/\b((?:project|process|projekt|prozess)(?:[ -]und|\b)|prozess\w*|projekt\w*|industrial engineer\w*|electrical engineer\w*|elektrotechnik|technical (?:operations|engineering|projects?)|engineering (?:assistant|student|operations|work study)|operational excellence|lean (?:construction|manufacturing|management)|production optimiz\w*|produktionsoptimier\w*|terminplanung|digitalisierung|technik|wirtschaftsingenieur\w*|ingenieur\w*|bauprojekt\w*|baustellen(?:koordination|organisation|planung)|bauvorhaben(?:koordination|planung))\b/i,proof:[/\b(excel|ms office|microsoft office|project\s+tracking|proje[ck]t\w*|prozess\w*|bpmn)\b/i,/\b(cad|kicad|circuit\w*|schematics?|konstruktionszeichn\w*|windchill|solidworks|schaltpl\w*|process (?:mapping|improvements?)|technische\w* (?:zeichnungen|dokumentation))\b/i,/\b(python|sensor\w*|mess\w*|vermess\w*|measurement\w*|calibrat\w*|quality checks?|prüfprotokoll\w*|modell\w*|qualität\w*|data collection|datenpflege)\b/i,/\b(prototype\w*|test\w*|dokument\w*|documentation|automation|digitalisierung|optimier\w*|validier\w*|prüfbericht\w*)\b/i]}
};
const stages={exec:/\b(chief|ceo|cmo|cfo|coo|cto|vp|svp|evp|vice president|director|direktor\w*|head of|geschäftsführ\w*|bereichsleit\w*|abteilungsleit\w*)\b/i,lead:/\b(staff|principal|team lead|tech lead|lead engineer|head|architect|teamleit\w*)\b/i,senior:/\b(senior|sr\.?|lead)\b/i,student:/\b(werkstud\w*|working.student|student worker|studentische\w* hilfskraft|student assistant|student employee|student associate|student aide|student placement|work.study|industrial placement|co.op student)\b/i,intern:/\b(internship|intern|praktik\w*|placement student)\b/i,graduate:/\b(graduate|trainee|junior|entry.level|associate|apprentice|berufseinstieg|ausbildung)\b/i};
function singleStage(s){for(const [k,re] of Object.entries(stages))if(re.test(s))return k;return 'mid';}
function chooseStage(s){return singleStage(flat(s));}
function adStage(s){s=flat(s);const dual=s.match(/^(?:([\p{L} -]{2,32})\s*(?:\/|\bor\b|\boder\b)\s*((?:senior|staff|principal|director|head of)[\p{L} -]{0,32})|((?:senior|staff|principal)[\p{L} -]{0,32})\s*(?:\/|\bor\b|\boder\b)\s*([\p{L} -]{2,32}))[, :]/iu);return dual?'mid':chooseStage(s);}
const ACT=/^\s*(?:[-•*]\s*)?(?:(?:I|We|Ich|Wir)\s+)?(?:verified|logged|tracked|compiled|escalated|updated|confirmed|corresponded|followed up|mapped|recherchier\w*|untersucht\w*|verglich\w*|bewertet\w*|prüft\w*|koordinier\w*|kommunizier\w*|informierte\w*|plante\w*|vereinbarte\w*|wertete\w*|berichtete\w*|bereitete\w*|fasste\w*|glich\w*|erfasst\w*|klärte\w*|stimmte\w*|verfolgt\w*|überwacht\w*|pflegt\w*|meldete\w*|built|analy[sz]ed|authored|led|ran|owned|coordinated|designed|investigated|managed|reviewed|created|conducted|developed|engineered|maintained|implemented|operated|documented|wrote|prepared|performed|completed|coached|mentored|directed|supervised|administered|supported|delivered|introduced|processed|established|tested|organized|opened|moderated|worked|monitored|modeled|provisioned|configured|deployed|reconciled|resolved|triaged|inventoried|imaged|enrolled devices|konfigurier\w*|installier\w*|inventarisier\w*|übersetz\w*|überprüf\w*|erstellt\w*|entwickel\w*|analysier\w*|unterstütz\w*|bearbeit\w*|pflegt\w*|testet\w*|organisiert\w*|optimier\w*|verantwort\w*|leit\w*|führ\w*|modellier\w*)\b/iu;
const dutyProse=t=>{const s=flat(t);if(s.length<26||s.length>460)return false;if(/^(?:the company|we are|we're|our |about |references?|available|company:|about us)/i.test(s))return false;if(/@|https?:|www\.|linkedin\.com|\+\d{2}/i.test(s))return false;const w=s.split(/\s+/);if(w.length<6)return false;return w.filter(x=>/^[a-zäöüß][a-zäöüß'’-]*$/.test(x)).length>=3;};
const headings={work:/^(?:work experience|employment history|professional experience|experience|berufserfahrung|praxiserfahrung|arbeitserfahrung|beruflicher werdegang)$/i,project:/^(?:projects?|selected projects?|portfolio|projekte|studienprojekte)$/i,stop:/^(?:profile|profil|summary|skills|technical skills|competencies|kenntnisse|education|studium|ausbildung|languages?|sprachen|certifications?|training|zertifikate)$/i};
const DATE=/\b((?:19|20)\d{2})(?:[-/.](0?[1-9]|1[0-2]))?\s*(?:[-–—−]|to|through|until|bis)\s*(?:((?:19|20)\d{2})(?:[-/.](0?[1-9]|1[0-2]))?|(present|current|now|heute|laufend|aktuell))\b/i;
const monthsDate=/\b(Jan(?:uary|uar)?|Feb(?:ruary|ruar)?|Mar(?:ch)?|Mär(?:z)?|Apr(?:il)?|May|Mai|Jun(?:e|i)?|Jul(?:y|i)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Okt(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|Dez(?:ember)?)\.?\s+((?:19|20)\d{2})/giu;
const mm={jan:1,feb:2,mar:3,'mär':3,apr:4,may:5,mai:5,jun:6,jul:7,aug:8,sep:9,oct:10,okt:10,nov:11,dec:12,dez:12};
const dateLine=s=>s.replace(monthsDate,(_,m,y)=>y+'-'+String(mm[m.toLowerCase().slice(0,3)]).padStart(2,'0')).replace(/(?<![\d.\/-])(0?[1-9]|1[0-2])[./]((?:19|20)\d{2})(?![\d.\/-])/gu,(_,m,y)=>y+'-'+m.padStart(2,'0'));
const undatedHeaderNoise=/^(?:at\b|bei\b|from\b|seit\b|remote\b|hybrid\b|on.site\b|vollzeit\b|teilzeit\b|student job\b|job type\b|company\b)/iu;
const datedOperationsRole=/\b(?:order (?:management|operations|administration|processing)|purchasing|procurement|(?:supplier|vendor) operations|delivery coordination|operations coordination|auftrags(?:management|bearbeitung|abwicklung)|beschaffung\w*|disposition|lieferanten(?:management|koordination|abstimmung|betreuung)|einkauf(?:s\w*)?)\b/iu;

const langNames={en:/\b(english|englisch)\b/i,de:/\b(german|deutsch(?:kenntnisse)?)\b/i,nl:/\b(dutch|nederlands|niederländisch)\b/i,fr:/\b(french|français|franzo?sisch|französisch)\b/i,es:/\b(spanish|español|spanisch)\b/i,it:/\b(italian|italiano|italienisch)\b/i,pl:/\b(polish|polski|polnisch)\b/i};
const points={A1:1,A2:2,B1:3,B2:4,C1:5,C2:6};
export function fitContext(cv,now=new Date()){
 const lines=split(cv);let section='',cur=null;const work=[],actions=[],projects=[],languages={},relaxed=[];const nowM=now.getUTCFullYear()*12+now.getUTCMonth();
 for(let i=0;i<lines.length;i++){
  const row=lines[i],heading=row.replace(/[:\s]+$/,'');
  if(headings.work.test(heading)){section='work';cur=null;continue;}
  if(headings.project.test(heading)){section='project';cur=null;continue;}
  if(headings.stop.test(heading)){section=/^(?:languages?|sprachen)$/i.test(heading)?'language':'';cur=null;continue;}
  if(section==='language'||/^\s*(?:(?:languages?|sprachen)\s*[:–-]|english|german|dutch|french|deutsch|englisch)\s*[:–-]?\s+.*\b(?:[abc][12]|fluent|native|bilingual|fließend|muttersprache)\b/i.test(row)){
   const named=Object.entries(langNames).flatMap(([k,re])=>Array.from(row.matchAll(new RegExp(re.source,'gi')),m=>({k,m}))).sort((a,b)=>a.m.index-b.m.index);
   named.forEach(({k,m},n)=>{const q=named[n-1]?.m,next=named[n+1]?.m;const sep=/[,;|&/]|\b(?:and|und|et)\b/i;
    const post=row.slice(m.index+m[0].length,next?.index??row.length).split(sep)[0]||'';
    const pre=row.slice((q?.index??0)+(q?.[0]?.length??0),m.index).split(sep).at(-1)||'';
    const clean=post+' '+pre;if(/\b(?:not fluent|no proficiency|not proficient|not native|nicht fließend|keine kenntnisse)\b/i.test(clean))return;
    let l=/^\W{0,7}([ABC][12])\b/i.exec(post)?.[1]?.toUpperCase()||/\b([ABC][12])\s*[-–:]?\s*$/i.exec(pre)?.[1]?.toUpperCase();
    if(!l){const x=post.trim();if(/\b(native|mother tongue|muttersprache|bilingual)\b/i.test(x))l='C2';else if(/\b(fluent|fließend|verhandlungssicher|c1-niveau)\b/i.test(x))l='C1';}
    if(l)languages[k]=Math.max(languages[k]||0,points[l]);
   });
  }
  const formatted=dateLine(row),dates=DATE.exec(formatted);
  if(section==='work'&&dates&&!ACT.test(row)&&row.length<170){
   const roleParts=x=>String(x||'').split(/\s*(?:[|•] |[|•]|::{1,2}|\s+[–—]\s+)\s*/u).map(x=>x.replace(/^[\s:·,–—-]+|[\s:·,–—-]+$/gu,'')).filter(x=>x.length>4&&x.length<115&&!ACT.test(x)&&!undatedHeaderNoise.test(x)&&!DATE.test(dateLine(x)));

   const dateBefore=formatted.slice(0,dates.index),dateAfter=formatted.slice(dates.index+dates[0].length);
   const nearby=[...roleParts(dateBefore),...roleParts(dateAfter),...roleParts(lines[i-1]),...roleParts(lines[i-2]),...roleParts(lines[i+1])].find(v=>Object.values(roleMap).some(m=>m.title.test(v))||datedOperationsRole.test(v));
   // An unrecognized or unsupported dated header must not inherit the
   // previous role's dates. No bare education/course date is work proof.
   cur=null;if(!nearby)continue;
   const start=Number(dates[1])*12+(Number(dates[2])||12)-1;
   const end=dates[5]?nowM:Number(dates[3])*12+(Number(dates[4])||1)-1;
   if(end>start&&end<=nowM&&start>=1970*12){cur={title:nearby,start,end,actions:[]};work.push(cur);
    const tail=flat(dateAfter).replace(/^[\s:–—,|·-]+/,'');
    if(dutyProse(tail)){actions.push(tail);cur.actions.push(tail);}
   }
   continue;
  }
  if((section==='work'||section==='project')&&ACT.test(row)&&row.length>=26){
   let whole=row;
   while(i+1<lines.length&&whole.length<380&&!/[.!?;]$/.test(whole)&&!/^[•*–-]\s/.test(lines[i+1])&&!ACT.test(lines[i+1])&&!headings.work.test(lines[i+1])&&!headings.project.test(lines[i+1])&&!headings.stop.test(lines[i+1])&&!DATE.test(dateLine(lines[i+1]))&&!/fictional qa specimen|example\.invalid/i.test(lines[i+1]))whole+=' '+lines[++i];
   const line=whole.replace(/^[•*–-]\s*/,'');if(section==='work'){actions.push(line);cur?.actions.push(line);}else projects.push(line);
  }
  else if(section==='work'&&cur&&dutyProse(row)){relaxed.push({cur,line:flat(row).replace(/^[•*–-]\s*/,'')});}
 }
 for(const w of work){if(!w.actions.length){const got=relaxed.filter(p=>p.cur===w).map(p=>p.line);if(got.length){w.actions.push(...got);actions.push(...got);}}}
 const body=lines.join('\n');const eduRows=[];let inEdu=false;for(const x of lines){const h=x.replace(/[:\s]+$/,'');if(/^(?:education|studium|ausbildung|education and training|akademische ausbildung|studium und ausbildung)$/iu.test(h)){inEdu=true;continue;}if(headings.stop.test(h)||headings.project.test(h)||headings.work.test(h)){inEdu=false;continue;}if(inEdu)eduRows.push(x);}
 const degree=/\b(?:b\.?sc|b\.?eng|b\.?tech|bachelor|m\.?sc|m\.?eng|master|diplom|studiengang|degree program)\b/i, continuing=/\b(?:present|in progress|ongoing|heute|laufend|aktuell)\b/i;
 const degreeRows=eduRows.filter((x,i)=>degree.test(x)&&!ACT.test(x)&&[x,eduRows[i-1],eduRows[i+1]].filter(Boolean).some(y=>continuing.test(y)&&!ACT.test(y)));const futureDegreeRow=eduRows.some(x=>{const m=/((?:19|20)\d{2})\s*[-–—]\s*((?:19|20)\d{2})/.exec(x);return Boolean(m&&degree.test(x)&&Number(m[2])>=now.getUTCFullYear());});const enrolled=(degreeRows.length>0||futureDegreeRow||/(?:\b(?:currently enrolled|currently a (?:university|college) student|aktuell immatrikuliert|derzeit immatrikuliert|currently pursuing)|\b(?:expected graduation|abschluss geplant)\b)/i.test(body))&&!/\b(?:not (?:currently )?enrolled|no longer enrolled|nicht (?:mehr )?immatrikuliert)\b/i.test(body);
 const graduate=/\b(?:graduated|graduation|completed (?:jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*|in 20\d{2})|abgeschlossen|abschluss)\b/i.test(body)&&!enrolled;
 const prefersStudent=enrolled&&/\b(?:seeking|target\w*|interested in|suche|suchprofil)\b.{0,80}\b(?:werkstud\w*|working.student)|\benrolled\b.{0,60}\bstudent seeking\b/i.test(body);
 const maxHours=/\b(?:up to|max(?:imum)?|höchstens|bis zu)\s+(\d{1,2})\s*(?:h\b|hours?|stunden)/iu.exec(body)?.[1];
 const pop=[];for(const [id,m] of Object.entries(roleMap)){
  const titleCount=work.filter(w=>(m.title.test(w.title)||id==='process'&&chooseStage(w.title)==='student'&&datedOperationsRole.test(w.title))&&!/(?:capstone|university lab|class project)/i.test(w.title)).length;
  const buckets=m.proof.reduce((a,p)=>a+Number([...actions,...projects].some(l=>p.test(l))),0);
  if(titleCount||buckets>=2)pop.push([id,Math.min(6,titleCount*3)+buckets]);
 }
 const primary=pop.sort((a,b)=>b[1]-a[1]);
 const leadership=work.some(r=>['exec','lead'].includes(chooseStage(r.title)))||actions.some(l=>/\b(?:managed|hired|supervised|led|führte)\b[^.]{0,50}\b(?:direct reports|line management|permanent team|hired and|mitarbeitende)\b/i.test(l)&&!/\b(no|not|without|keine?)\b/i.test(l));
 const independent=work.filter(w=>!/(?:capstone|university lab|class project|academic project|student research|student engineering|undergraduate research|course project)/i.test(w.title)&&!['student','intern'].includes(chooseStage(w.title)));
 const stage=enrolled&&!independent.length?'student':graduate&&!independent.length?'graduate':work.filter(w=>!/(?:capstone|university lab|class project)/i.test(w.title)).map(w=>chooseStage(w.title)).sort((x,y)=>({exec:6,lead:5,senior:4,mid:3,graduate:2,student:1,intern:0}[y]-{exec:6,lead:5,senior:4,mid:3,graduate:2,student:1,intern:0}[x]))[0]||'mid';
 const authStatements=lines.filter(l=>l.length<220&&/\b(?:authori[sz]|work permit|arbeitserlaubnis|sponsor|right to work|work rights|work eligibility|immigration |citizen|lawful permanent resident)\w*\b/i.test(l));
 const unauthorized=authStatements.filter(l=>/\b(?:not (?:currently )?(?:legally )?authori[sz]ed|not eligible to work|no (?:current |valid |local )?(?:work authori[sz]ation|work permit|right to work|work rights)|(?:do not|don.t|does not|doesn.t) (?:currently )?(?:have|hold) (?:the |a |local |valid )?(?:right to work|work permit|work authori[sz]ation|work rights)|lack(?:s|ing)? (?:the |a |local |valid )?(?:right to work|work permit|work authori[sz]ation|work rights)|(?:work rights|right to work|work permit|work authori[sz]ation)\s*[:–-]\s*(?:none|no|pending|not held|not available)|keine(?: gültige)? arbeitserlaubnis)\b/i.test(l));
 const authPositive=authStatements.filter(l=>!unauthorized.includes(l)&&!/\b(?:will need|pending|applied for|expect to|seeking|conditional on|may qualify|believe I|may be eligible|subject to|uncertain|unsure|not sure|to be determined|requires? (?:an? )?(?:visa|sponsorship))\b/i.test(l)&&/\b(?:authori[sz]ed to work|right to work|(?:valid|current) work permit|work authori[sz]ation\s*[:–-]|unrestricted work authori[sz]ation|citizen|lawful permanent resident|gültige arbeitserlaubnis)\b/i.test(l));
 const needsSponsorship=authStatements.some(l=>/\b(?:will (?:now or in the future )?(?:need|require)|requires?|needs?) (?:employer |visa |work visa )?sponsorship\b|\b(?:(?:employer|visa|immigration) )?sponsorship\s*(?:is |[:–-]\s*)?(?:required|needed|necessary|yes)\b|\b(?:brauche|benötige)\b.{0,30}arbeitserlaubnis/iu.test(l)&&!/\b(?:not (?:need|require)|no (?:employer |visa )?sponsorship (?:needed|required)|do not need|do not require|sponsorship (?:is )?not required|nicht benötigt)\b/i.test(l));
 const noSponsorship=authStatements.some(l=>/\b(?:not (?:need|require)|no (?:employer |visa )?sponsorship (?:needed|required)|sponsorship (?:is )?not required|without (?:visa |employer )?sponsorship)\b/i.test(l));
 const remoteOnly=lines.some(l=>!ACT.test(l)&&!/\b(?:not limited to|not interested in|not seeking|open to hybrid|remote only on|not only remote|remote considered)\b/i.test(l)&&/\b(?:remote[ -]only|(?:fully remote|remote) (?:roles?|work|positions?|jobs?) only|only (?:considering |seeking |available for |open to )?(?:fully )?remote(?:\b|[- ])|remote (?:roles?|work|positions?) exclusively|(?:100\s*%|exclusively)\s*(?:fully )?remote|(?:fully (?:remote|distributed)|home.based) (?:only|exclusively)|(?:cannot|unable to) (?:commute|work on.site|work from (?:an? |the )?office|attend (?:an? |the )?office)|no in.office (?:days|attendance)|only work from home|ausschließlich (?:remote|im homeoffice)|keine (?:büro|präsenz)tage)\b/i.test(l));
 return {work,actions,projects,educationText:eduRows.join(' '),intakeNotes:lines.filter(l=>l.length<250),languages,stage,leadership,enrolled,graduate,prefersStudent,maxHours:Number(maxHours)||0,primary,hasDegree:/\b(?:b\.?sc|b\.?eng|b\.?a|b\.?tech|bba|bachelor|master|m\.?sc|m\.?eng|m\.?a|mba|hochschulabschluss|universitätsabschluss|degree)\b/i.test(body),travelYes:/\b(?:travel available|available to travel|willing to travel|reisebereit)\b/i.test(body),needsSponsorship,noSponsorship,unauthorized,authPositive,remoteOnly};
}
const benefits=/^(?:benefits|what we offer|why join|company (?:overview|benefits)|equal (?:opportunity|employment)|compensation|our values|was wir bieten|vorteile|deine benefits|datenschutz|our culture|how to apply|application process|interview process)/i;
const qualHead=/^(?:qualifications?|requirements?|what you need to succeed|what you need to have|education and experience|(?:about|what about) you|about the role|minimum qualifications|required qualifications|who you are|what (?:you(?:'ll| will)? (?:bring|need)|we(?:'re| are) looking for)|your profile|your background|your experience|what we look for|what we are looking for|what we're looking for|what you bring to the team|what you'll need|das bringst du mit|das zeichnet dich aus|dein (?:profil|hintergrund)|qualifikation\w*|anforderung\w*|voraussetzung\w*|ce que nous cherchons|profil recherché)\s*:?$/i;
const dutyHead=/^(?:responsibilities|what you(?:'ll| will) do|your responsibilities|the role|what to expect|deine aufgaben|aufgaben|dein impact|ta mission)\s*:?$/i;
const opt=/\b(?:not required|not necessary|not essential|(?:is |are )?(?:a |an )?(?:plus|bonus)(?!\s+years?)|preferred|nice.to.have|ideally|would be advantageous|wünschenswert|von vorteil|wären ein plus|kein muss|nicht erforderlich|facultatif|apprécié)\b/i;
const hard=/\b(?:must|mandatory|required|requires|at least|min(?:imum)?\.? (?:of|\d|[a-z]+ years?)|essential|must.have|mindestens|zwingend|erforderlich|voraussetzung|obligatoire|exigé|au moins)\b/i;
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,ein:1,eine:1,zwei:2,drei:3,vier:4,fünf:5,sechs:6,sieben:7,acht:8,neun:9,zehn:10};
const yearsRx=/\b(\d{1,2}(?:[.,]\d{1,2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ein|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\s*(?:\+|(?:-|–|—|to|bis)\s*(?:\d{1,2}(?:[.,]\d{1,2})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|ein|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\+?)?\s*(?:years?|jahr(?:e[n]?)?|ans?)\b/giu;
const experienceThemes=[
 ['product marketing',/\b(?:product marketing|produktmarketing)\b/i,/\b(?:product marketing|produktmarketing|go.to.market|product positioning)\b/i],
 ['paid media',/\b(?:paid search|paid social|search engine marketing|sem campaigns?)\b/i,/\b(?:paid search|paid social|google ads|microsoft advertising|sem (?:campaign|ads))\b/i],
 ['lifecycle',/\b(?:lifecycle marketing|email marketing|customer lifecycle|crm marketing)\b/i,/\b(?:lifecycle marketing|email marketing|hubspot lifecycle|crm segmentation|nurtur\w* flow)\b/i],
 ['life sciences',/\b(?:pharmaceutical|life sciences|biotech|clinical research|oncology)\b/i,/\b(?:pharmaceutical|life sciences|biotech|clinical research|oncology)\b/i],
 ['financial crime',/\b(?:aml investigations?|financial crime|transaction monitoring)\b/i,/\b(?:aml|bsa|transaction monitoring|financial crime|sar|sanctions screening)\b/i],
 ['consumer mobile',/\b(?:consumer mobile|native mobile apps?|mobile product design|mobile app design)\b/i,/\b(?:ios|android|mobile (?:app|payments|onboarding)|consumer mobile|mobile product)\b/i],
 ['enterprise software',/\b(?:enterprise (?:cloud )?software|b2b saas|cloud software)\b/i,/\b(?:b2b saas|enterprise software|cloud software|cloud operations|cloud platform|saas customers)\b/i],
 ['supply planning',/\b(?:demand planning|inventory planning|replenishment|supply chain)\b/i,/\b(?:demand forecasting|demand forecast|inventory planning|replenishment|supply chain)\b/i],
 ['security engineering',/\b(?:cyber ?security|application security|security engineering|detection and response)\b/i,/\b(?:cyber ?security|application security|security engineering|threat detection|incident response)\b/i],
 ['crypto investigations',/\b(?:blockchain analytics|crypto(?:currency)? (?:transactions|investigation))\b/i,/\b(?:blockchain analytics|crypto(?:currency)? (?:transactions|investigation)|chainalysis|on.chain)\b/i],
 ['cloud platform',/\b(?:cloud infrastructure|cloud engineering|aws|gcp|azure)\b/i,/\b(?:cloud infrastructure|azure|aws|gcp|kubernetes|terraform)\b/i],
 ['data engineering',/\b(?:data engineering|data pipelines?|etl development)\b/i,/\b(?:data engineering|data pipelines?|etl|warehouse ingestion)\b/i],
 ['controlling',/\b(?:financial controlling|month.end close|financial accounting|financial reporting)\b/i,/\b(?:accounting|controlling|month.end|monatsabschluss|financial reporting|accrual)\b/i],
 ['customer-facing work',/\b(?:customer facing|customer.facing |account management|client facing)\b/i,/\b(?:customer|account management|client portfolio|onboard\w*|customer success|renewal)\b/i]
];
const roleScopeOptional=/\b(?:or related (?:experience|field)|or a related field|or similar (?:experience|field)|or equivalent industry|ideally|preferably)\b/i;
const normTitle=s=>norm(s).replace(/[^a-z0-9]/g,'');
function cleanPostingText(value,keepList){
 if(typeof value!=='string')return '';
 const raw=value.slice(0,31000).replace(/&lt;([^&]{1,240})&gt;/gi,'<$1>').replace(/<\s*(script|style|template)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,' ');
 const s=(keepList?raw.replace(/<li\b[^>]*>/gi,'\n• '):raw).replace(/<\/?(?:h[1-6]|p|br|li|ul|ol|div|section|tr|article)\b[^>]*>/gi,'\n').replace(/<[^>]{1,300}>/g,' ').replace(/&(?:#0*160|#0*8239|#x0*(?:a0|202f)|nbsp|nnbsp|thinsp);/gi,' ').replace(/&(?:nbsp|quot|apos|lt|gt|amp|#39|#160);/gi,m=>({'&nbsp;':' ','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&amp;':'&','&#39;':"'",'&#160;':' '})[m.toLowerCase()]||' ');
 return s.trim();
}
function postingBlocks(value,keepList){return (Array.isArray(value)?value:[value]).slice(0,35).map(x=>typeof x==='string'?cleanPostingText(x,keepList):x&&typeof x==='object'?[cleanPostingText(x.title||x.label||x.heading,keepList),cleanPostingText(x.text||x.content||x.description||x.value,keepList)].filter(Boolean).join('\n'):'').filter(Boolean);}
function qualificationsText(j,keepList=false){
 const base=[j.description,j.descriptionPlain,j.descriptionHtml,j.jobDescription,j.descriptionText,j.summary].flatMap(v=>postingBlocks(v,keepList));
 const duty=[j.responsibilities,j.duties,j.jobAd?.sections?.jobDescription,j.jobAd?.sections?.duties].flatMap(v=>postingBlocks(v,keepList));
 const quals=[j.requirements,j.qualifications,j.mustHave,j.jobAd?.sections?.qualifications].flatMap(v=>postingBlocks(v,keepList));
 const role=[...new Set(base)].join('\n');
 return [role,duty.length?'Responsibilities\n'+[...new Set(duty)].join('\n'):'',quals.length?'Requirements\n'+[...new Set(quals)].join('\n'):''].filter(Boolean).join('\n').slice(0,52000);
}
// Headers change the posting section. An inline pay/benefit datum is only a datum.
const roleIntro=/^(?:job (?:description|summary|overview|purpose)|position (?:description|summary|overview)|role (?:overview|summary|purpose)|what we do|about (?:this|the) (?:job|role|position)|the opportunity|the team|the position|job details|overview|über (?:die|diese|diesen) (?:stelle|rolle)|überblick|beschreibung|mission du poste)$/i;
const rawDutyHead=/^(?:your (?:key |main )?(?:duties|activities|impact|contribution)|(?:key |main |day.to.day )?(?:duties|responsibilities|tasks)|day.to.day|what you (?:will do|will be doing|do|ll do)|what to expect|the impact you(?:'|’)ll have|how you(?:'|’)ll contribute|your assignment|what(?:'|’)s involved|your day|where you can contribute|how you will contribute|scope of work|dein (?:aufgabenbereich|e beitrag)|deine (?:aufgaben|tätigkeiten|tätigkeitsschwerpunkte)|dein wirkungsbereich|dein beitrag|aufgabenschwerpunkte|deine aufgabenschwerpunkte|dein alltag|tätigkeitsbereich|einblicke in deine aufgaben|das erwartet dich|hier (?:wirkst du mit|kannst du mitwirken)|what you(?:’|')ll be doing|aufgaben und verantwortung|vos missions|responsabilités|your responsibilites|deine täglichen aufgaben|dein arbeitsalltag)$/i;
const rawQualHead=/^(?:(?:minimum |core |basic |required |essential )?(?:qualifications|requirements|criteria|experience|technical skills)|required (?:experience|skills|credentials?|certifications?|clearances?)|what you (?:bring|need|need to have)|what you(?:'|’)ll (?:bring|need)|what we need from you|the skills you bring|skills and experience|you(?:'|’)ll (?:need|have)|minimum (?:criteria|requirements|experience)|du bringst mit|dein profil|was du mitbringst|profil recherché)$/i;
const optionalHead=/^(?:preferr?ed(?: (?:qualifications?|skills?|experience|credentials?|certifications?|requirements?|background|attributes?|criteria|profile|qualifications? and experience))?|desirable(?: (?:qualifications?|skills?|experience|credentials?|certifications?|attributes?|criteria))?|nice.to.have(?: (?:qualifications?|skills?|experience|credentials?|certifications?))?|optional(?: (?:qualifications?|skills?|experience|credentials?|certifications?))?|it would be an advantage if you also have|von vorteil|wünschenswert(?:e (?:kenntnisse|qualifikationen))?|bonus(?: (?:points?|qualifications?|skills?|experience|credentials?))?(?: if you (?:have|bring|also have))?|a (?:plus|bonus)(?: if you (?:have|bring))?|(?:what|things that|qualifications? that) (?:will |could |can )?(?:set you apart|make you stand out)|(?:additional )?(?:assets?|advantages?)|atouts(?: supplémentaires)?|apprécié(?:es?)?)$/iu;
// A brief list header can state preference in prose rather than use a label.
// Demand an explicit nonrequirement AND a favorable cue, and keep prose outside
// a colon-delimited heading on the ordinary requirements path.
const advisoryNonrequirement=/\b(?:not (?:a (?:must|requirement|prerequisite)|(?:strictly |absolutely |necessarily )?(?:required|essential|mandatory|necessary))|no (?:requirement|need) to|not something you (?:have|need) to|(?:don['’]t|do not|won['’]t|will not) (?:need|have to)|(?:isn['’]t|aren['’]t) (?:required|necessary|essential|mandatory)|(?:optional|nicht (?:zwingend|erforderlich|notwendig)|kein muss|pas obligatoire))\b/iu;
const advisoryPositive=/\b(?:nice|great|good|helpful|useful|valuable|ideal|desirable|advantag\w*|prefer\w*|bonus|plus|asset|welcome|appreciat\w*|glad|happy|impress\w*|stand out|above and beyond|would love|would be pleased|we like|(?:we|i|you|they)(?: would|[’\x27]d) (?:really |particularly |especially )?(?:like|love|prefer|welcome|hope|be (?:pleased|delighted|excited|keen|interested))|catch (?:our|the) eye|get our attention|wünschenswert|gern|von vorteil|appréci\w*|atout)\b/iu;
const advisoryHeading=head=>head.length<=145&&head.split(/\s+/u).length<=22&&!/[.;][^\p{L}]*$/u.test(head)&&advisoryNonrequirement.test(head)&&advisoryPositive.test(head)&&!/\b(?:still required|must (?:have|hold|possess|provide)|minimum requirement|unless|except|only if)\b/iu.test(head);
const ignoredMeta=/^(?:compensation|salary(?: range)?|pay(?: range)?|location|job (?:number|id)|reference(?: number)?|employment type|office location|work mode|location type|job type|vergütung|gehalt|standort|référence|rémunération)\s*[:：]/i;
const substantiveRoleHeading=/^(?:(?:what (?:you will be working on|we need you to do)|your (?:contribution|main activities|day.to.day work|day at work|mission|remit|role and responsibilities)|role accountabilities|scope and responsibilities|responsibility areas|main activities|activities and tasks|here.s what you(?:'|’)ll do|this is what you(?:'|’)ll do|where you contribute|on the job|so sieht dein arbeitsalltag aus|deine (?:projekte|verantwortung|rolle|arbeit bei uns|mission|mitarbeit|kernaufgaben|tätigkeitsfelder|einsatzgebiete|themen|arbeitsschwerpunkte)|das sind deine (?:aufgaben|tätigkeiten)|das machst du bei uns|hier unterstützt du uns|wobei du uns unterstützt|wie du uns unterstützt|bei uns (?:arbeitest du an|wirkst du mit)|wir brauchen dich für|arbeitsinhalte|arbeitsaufgaben|arbeitsgebiete|tätigkeitsschwerpunkte|was du bei uns tust|was du bei uns bewegen kannst|was du hier bewegen kannst|das kannst du bei uns bewegen|was sie (?:erwartet|bei uns tun)|was dich bei uns erwartet|hier packst du an|das kannst du erwarten|wie du mitgestaltest|wobei du uns hilfst|deine herausforderungen|was wir gemeinsam erreichen|deine aufgaben bei uns|vos activités|mission et activités|ce que vous ferez))(?:\s+(?:bei uns|im team|in this role))?\s*[!?]?$/iu;
const responsibilityVerb=/^(?:(?:du|sie|ihr|you|vous)\s+(?:(?:will|shall|wirst|wurdest|darfst|sollst)\s+)?)?(?:assist|design|analy[sz]e|document|collect|categorize|classify|screen|test|draft|repair|verify|build|coordinate|implement|support|organize|monitor|scope|measure|track|characterize|calibrate|categoris?e|arbeitest|unterstütz\w*|prüf\w*|erfass\w*|stimm\w*|begleit\w*|untersuch\w*|analysier\w*|entwickel\w*|erstell\w*|koordinier\w*|dokumentier\w*|pflege\w*|kümmer\w*|bringst dich|wirkst|hilfst|bereitest|trägst|wirkst|mess\w*|bewert\w*|protokollier\w*|betreu\w*)\b/iu;
const candidateAction=line=>responsibilityVerb.test(line)&&!/\b(?:you (?:need|must have|already have|bring)|du (?:studierst|bist|bringst (?!dich)|verfügst|hast)|you (?:get|learn about)|wir (?:bieten|sind|bringen)|you(?:'|’)ll (?:watch|observe))\b/iu.test(line);
const learningOnly=/(?:^(?:(?:you(?: will|['’]ll| may| can)|du (?:wirst|kannst|darfst|sollst)|sie (?:werden|können)|vous (?:allez|pourrez))\s+)?(?:learn\w*|train\w*|watch|observe|shadow\w*|practice under supervision|lernen|erlernen|kennenlernen|einblicke erhalten|beobachten|hospitier\w*|découvrir|apprendre)\b|\b(?:you(?: will|['’]ll| can) (?:learn|be trained|gain proficiency|watch|observe|shadow)|(?:your )?training (?:will|includes|covers|in)|(?:duties|work) (?:to |will )?learn(?:ed)?|opportunity to (?:observe|learn)|(?:du|sie) (?:lernst|lernen|bekommst einblicke|erhältst einblicke)|(?:zu|zum) (?:lernen|kennenlernen|zuschauen)|du sollst (?:lernen|beobachten)|schulung (?:in|zur|zu)|(?:introduc(?:ed|tion)|familiaris(?:ed|ation)) (?:to|with)|vous apprendrez|formation (?:à|sur))\b)/iu;
const learningClause=line=>learningOnly.test(line)||(/^.{2,45}[:：]\s*(.+)$/u.exec(line)?.[1]||'').split(/(?<=[.!?])\s+/u).some(x=>learningOnly.test(x));
const isLearning=(line,labelAware)=>labelAware?learningClause(line):learningOnly.test(line);
const qualificationSentence=/\b(?:prior (?:knowledge|experience|training|skill)|(?:existing |strong |proven )?experience (?:with|of|in)|basic (?:knowledge|familiarity)|strong understanding|proficiency (?:with|in)|must (?:know|understand|have|possess|hold)|ability to|academic background|degree (?:in|program)|kenntniss\w* (?:in|im|von|mit)|erfahrung\w* (?:in|im|mit)|erfahrungen? (?:mitbringen|vorweisen)|idealerweise|du (?:hast|bringst|verfügst|studierst)|profil requis|expérience (?:avec|en|dans))\b/iu;
const requirementOrTrainingHeading=/\b(?:requirements?|qualifications?|skills|training|learning|benefits?|perks?|experience|profil|qualifikation\w*|anforderung\w*|kenntnis\w*|erfahrung|voraussetzung\w*|mitbring\w*|entwicklungsangebot\w*|lernangebot\w*|ausbildung|schulung\w*|wir bieten|angebot|profil recherché|compétences|formation)\b/iu;
const roleHeaderHint=/(?:\b(?:you|your|role|job|work|candidate|day|contribution|ownership|responsibilit\w*|deliverable\w*|tasks?|duties|contribut\w*)\b|\b(?:du|dir|dich|dein\w*|ihr|sie|aufgabe\w*|mitwirk\w*|verantwort\w*|einsatz\w*|arbeit\w*|alltag|beitrag|wobei|hier|tätig\w*|mitsprache|anpack\w*)\b|\b(?:vos|votre|vous|mission\w*|contribution|tâche\w*)\b)/iu;
const nominalPrompt=/^(?:[\p{L} -]{0,22}(?:ing|ierung|ung|ion|ement|ance)\b|(?:support|coordination|analysis|documentation|delivery|development|preparation|implementation|testing|validation|mitarbeit|unterstützung|mitwirkung|pflege|durchführung|erstellung|aufbereitung|bearbeitung|entwicklung|begleitung|abstimmung|prüfung|erfassung|auswertung)\b)/iu;
const workSignal=(raw,labelAware=true)=>{const x=unstyleStructure(raw);return !isLearning(x,labelAware)&&!qualificationSentence.test(x)&&(candidateAction(x)||nominalPrompt.test(x)||/[:：]/u.test(x)&&candidateAction(x.split(/[:：]/u).slice(1).join(':').trim()));};
// Repeated short labels in one adjacent marked list are section evidence.
// Keep the label and the clause intact for scoring, and demand independent
// assigned-work evidence later rather than counting the labels as matches.
// Match the assigned candidate's affirmative clauses, not an employer's
// description of work the person will not do or work another group owns.
// Split only at clause boundaries; keep negatives about unrelated work local.
const differentUnit=String.raw`(?:(?:another|a separate|a different|a dedicated|the separate|the other|our|their|the) (?:[\p{L}-]+ ){0,3}(?:team|group|unit|department|lab|agency|vendor|manager|director|lead|owner)|(?:die|der|das|ein|eine|unser|unsere) (?:[\p{L}-]+ ){0,3}(?:fachabteilung|abteilung|labor|team|projektleitung|dienstleister|arbeitsgruppe|entwicklungsgruppe)|[\p{L}-]+(?:team|abteilung))`;
const secondUnit=new RegExp(String.raw`\s*,?\s+\b(?:and|while|und|während|et|tandis que)\b\s+(?=${differentUnit}\b\s+\p{L}+)`, 'iu');
const separateAssignmentClauses=line=>line.split(/\s*,?\s+\b(?:and|und|et)\b\s+(?=(?:do(?:es)? not|don['’]t|doesn['’]t|will not|won['’]t|(?:am|is|are|was|were) not|never|nicht (?:zuständig|verantwortlich|beteiligt)|ni(?:cht|emals))\b)|\s*[;]\s*|\s*,?\s+\b(?:but|whereas|however|sondern|jedoch|hingegen|mais)\b\s+|\s*,?\s+\b(?:and|while|und|während|et|tandis que)\b\s+(?=(?:you|du|sie|vous)\s+)|,\s+(?=(?:you|du|sie|vous)\s+)/iu).flatMap(x=>x.split(secondUnit)).map(x=>x.trim()).filter(Boolean);
const distinctUnitSubject=new RegExp(String.raw`^(?:for (?:context|reference)[,:]?\s+|zum hintergrund[,:]?\s+)?${differentUnit}\b\s+(?:(?:usually|normally|currently|allein|ausschließlich)\s+)?(?:owns?|leads?|handles?|performs?|maintains?|records?|tests?|calibrates?|conducts?|creates?|manages?|designs?|reviews?|tracks?|holds?|compiles?|coordinates?|is (?:responsible|accountable)|are (?:responsible|accountable)|übernimmt|übernehmen|verantwortet|führt|pflegt|prüft|erstellt|bearbeitet|betreut|ist (?:für|zuständig))\b`, 'iu');
const unitPassive=new RegExp(String.raw`\b(?:is|are|will be|gets?|wird|werden|erfolgt|erfolgen)\b[^.!?;]{0,115}?\b(?:by|von|vom|durch)\s+${differentUnit}\b`, 'iu');
const invertedUnit=new RegExp(String.raw`\b(?:übernimmt|übernehmen|verantwortet|betreut|bearbeitet|erstellt|prüft|pflegt|führt|koordiniert|testet|kalibriert|dokumentiert|unterstützt)\s+(?:(?:allein|ausschließlich)\s+)?${differentUnit}\b`, 'iu');
// German object-first V2: the action precedes its agent, which can itself
// follow or precede an exclusivity adverb. Never exclude "du/Sie" as agent.
const postverbalExclusiveUnit=new RegExp(String.raw`(?<![\p{L}\p{N}_])(?:übernimmt|übernehmen|übernimmst|(?:verantwort|bearbeit|test|wart)(?:et|en|est)|(?:betreu|erstell|prüf|pfleg|führ|koordinier|kalibrier|dokumentier|erledig)(?:t|en|st))\s+(?:(?:allein(?:e)?|ausschließlich|ausschliesslich|nur|einzig|exklusiv)\s+${differentUnit}|${differentUnit}\s+(?:allein(?:e)?|ausschließlich|ausschliesslich|nur|einzig|exklusiv)|(?:allein(?:e)?|ausschließlich|ausschliesslich|nur|einzig|exklusiv)\s+(?:die|der|das|ein|eine)\s+(?!du\b|sie\b)[\p{L}-]+(?:\s+[\p{L}-]+){0,3}|(?:die|der|das|ein|eine)\s+[\p{L}-]+(?:\s+[\p{L}-]+){0,3}\s+(?:allein(?:e)?|ausschließlich|ausschliesslich|nur|einzig|exklusiv))\b`,'iu');
const outsideAssignment=/\b(?:(?:is|are|will be|falls?|remains?)\s+(?:(?:explicitly|specifically|completely)\s+)?(?:outside (?:the |your |this )?(?:remit|scope|responsibilit\w*|job duties|position|role)|out of scope|not (?:part of|within|included in) (?:the |your |this )?(?:scope|role|position|remit|assignment|duties)|not (?:yours|assigned to (?:you|this role)|your responsibility))|(?:liegt|liegen|fällt|fallen)\s+(?:nicht (?:in |unter )|außerhalb )[^.!?;]{0,60}\b(?:aufgabenbereich\w*|zuständigkeit\w*|verantwortung|rolle|stelle)|gehört\s+nicht\s+(?:zu|in)\s+[^.!?;]{0,40}\b(?:stelle|rolle|aufgaben\w*|verantwortung)|(?:ist|sind|wird|werden)\s+(?:nicht teil|nicht bestandteil|nicht vorgesehen|nicht übernommen)\b)/iu;

const assignedNegative=/(?:\b(?:you|this (?:position|role)|the (?:position|role|student|designer)|the employee)\s+(?:do(?:es)? not|don['’]t|doesn['’]t|will not|won['’]t|(?:are|is) not (?:responsible|accountable|required|expected|assigned)|(?:will not be|won['’]t be) (?:responsible|accountable|required|expected|assigned)|(?:never|cannot))\b(?!\s+(?:only|just)\b)|^(?:not expected (?:to|from)|not responsible (?:for|to)|not in charge of|do not|don['’]t|never|required neither to)\b(?!\s+(?:only|just)\b)|\b(?:du|sie)\s+\p{L}+(?:\s+\p{L}+){0,4}\s+(?:keine[rmns]?\b(?!\s+(?:routine|standard)\b)|nicht\s+(?!nur\b)(?:zuständig|verantwortlich|erwartet|vorgesehen|beauftragt|eingesetzt|an der prüfung beteiligt))|\b(?:bist du|sind sie|du bist|sie sind)\s+nicht\s+(?:(?:für|mit|an)\b[^.!?;]{0,120}\b)?(?:zuständig|verantwortlich|beauftragt|beteiligt)\b|^keine?\s+(?:durchführung|übernahme|aufgabe|zuständigkeit|verantwortung)\b|^(?:do(?:es)? not|don['’]t|doesn['’]t|will not|won['’]t|(?:am|is|are|was|were) not|never|nicht (?:zuständig|verantwortlich|beteiligt)|niemals)\b(?!\s+(?:only|just|nur)\b))/iu;
const otherAssigned=/^(?:(?:for context|for reference|zum hintergrund|zur einordnung)[:,]?\s*)?(?:(?:another|the other|a separate|a different|a dedicated|our (?:operations|engineering|lab|support|product|marketing|design)|the (?:operations|engineering|lab|support|product|marketing|design|separate|other|senior))\s+(?:team|group|department|unit)|(?:ein anderes|ein separates|das andere|das separate|das technische|das spezialisierte)\s+team|(?:unser|das)\s+(?:labor|projektteam|entwicklungsteam|technikteam)|(?:die andere|die zuständige|eine separate)\s+abteilung)\b\s+(?:(?:is|are|will be)\s+(?:responsible|accountable)\b|owns?\b|leads?\b|handles?\b|performs?\b|maintains?\b|records?\b|tests?\b|calibrates?\b|conducts?\b|creates?\b|manages?\b|übernimmt\b|übernehmen\b|verantwortet\b|führt\b|pflegt\b|prüft\b|erstellt\b|ist (?:für|zuständig)\b)/iu;
const positiveAssignmentParts=line=>separateAssignmentClauses(line).filter(x=>!assignedNegative.test(x)&&!otherAssigned.test(x)&&!outsideAssignment.test(x)&&!distinctUnitSubject.test(x)&&!unitPassive.test(x)&&!invertedUnit.test(x)&&!postverbalExclusiveUnit.test(x));
const rawBullet=/^(?:[-*+•▪●◦‣‧▸►–−]\s+|\d{1,2}[.)]\s+)/u;
const labelledDeliveryList=(head,line,next)=>{
 if(!roleHeaderHint.test(head)||rawBullet.test(line)||head.length<4||head.length>105||head.split(/\s+/u).length>14||requirementOrTrainingHeading.test(head)||/[,.;]$/u.test(head))return false;
 const list=[];for(const raw of next){if(!rawBullet.test(raw))break;list.push(unstyleStructure(raw));}
 if(list.length<3)return false;
 const labels=list.slice(0,4).map(l=>l.match(/^([^:：.!?]{2,45})[:：]\s*(.{14,})$/u));
 const good=labels.filter(m=>m&&m[1].trim().split(/\s+/u).length<=7&&/\p{L}/u.test(m[1])&&!requirementOrTrainingHeading.test(m[1])&&!qualificationSentence.test(m[2])&&!learningOnly.test(m[2])&&!/^\s*(?:you have|you bring|you should know|du hast|du bringst|du studierst|wir bieten|we offer|nous offrons|ideally|idealerweise)\b/iu.test(m[2]));
 // Labels carry no weight by themselves. Only independently supported duties
 // from a candidate-facing block can contribute to Core.
 return good.length>=3&&good.some(m=>workSignal(m[2]));
};
const implicitDutyHeading=(head,line,next,labelAware)=>{
 if(head.length<4||head.length>105||head.split(/\s+/).length>14||requirementOrTrainingHeading.test(head)||!/\p{L}/u.test(head)||/[,.;]$/u.test(head))return false;
 const shortBoundary=/[:：?!]\s*$/u.test(line)||!/[.!?;]$/u.test(line)&&next.filter(y=>/^[-*•▪]\s+/u.test(y)).length>=2;
 const shape=next.slice(0,3).filter(x=>workSignal(x,labelAware));
 return roleHeaderHint.test(head)&&(shortBoundary&&shape.length>=2||shape.length>=3&&head.split(/\s+/).length<=11);
};
const unstyleStructure=value=>String(value).replace(/^\s*(?:#{1,6}\s+|[-+*•▪●◦‣‧▸►–−]\s+|\d{1,2}[.)]\s+)+/u,'').replace(/(\*{1,3}|_{1,3}|~{2})(?=\S)([^\n]*?\S)\1(?=$|[\s:：?!;,.])/gu,'$2').trim();
// A generic posting label alone is not a duties heading. In the student
// path, an immediately adjacent marked list can establish its work function.
const genericGermanPosting=/^(?:(?:stellen|tätigkeits|aufgaben|job|positions|rollen)[- ]?(?:beschreibung|profil)|beschreibung (?:der stelle|der tätigkeit|der position|der rolle|des jobs)|(?:informationen|angaben|details|infos) (?:zur stelle|zur tätigkeit|zur position|zum job)|(?:die stelle|die tätigkeit|die position|die rolle|der job)(?: im überblick)?|kurzbeschreibung|beschreibung|überblick)$/iu;
const explicitListWork=raw=>{
 const x=unstyleStructure(raw);if(isLearning(x,true)||qualificationSentence.test(x)||benefits.test(x)||opt.test(x)||!/\p{L}/u.test(x))return false;
 return positiveAssignmentParts(x).some(y=>candidateAction(y)||nominalPrompt.test(y)||/\b(?:recherch\w*|recherchen?)\b.{0,55}\b(?:bauvariant\w*|rahmenbedingung\w*|projektfragen?|technisch\w*|infrastruktur)\b/iu.test(y)||/^(?:(?:du|sie)\s+)?(?:mitwirkung|mitarbeit|unterstützung)\b.{0,90}\b(?:auftr\w*|bestell\w*|liefer\w*|projekt\w*|prozess\w*|kennzahl\w*|stammdaten\w*|beschaffungs\w*|einkaufs\w*|daten\w*)\b|\b(?:auftr\w*|bestell\w*|liefer\w*|projekt\w*|prozess\w*|kennzahl\w*|arbeitspaket\w*|termine|statusbericht\w*|stammdaten\w*|beschaffungs\w*|einkaufs\w*|daten\w*)\b.{0,55}\b(?:verfolgen|prüfen|bearbeiten|erfassen|überwachen|abstimmen|auswerten|erstellen|pflegen|aufbereiten|koordinieren|analysieren|modellieren)\b/iu.test(y)||/^\s*(?:mitwirkung|mitarbeit|unterstützung|betreuung|bearbeitung|abwicklung|administration|koordination|erfassung|pflege|prüfung|überwachung|verfolgung|aufbereitung|erstellung|auswertung|kommunikation|optimierung|abstimmung|klärung|nachverfolgung|dokumentation)\b.{0,105}\b(?:auftr\w*|bestell\w*|liefer\w*|zuliefer\w*|projekt\w*|prozess\w*|kennzahl\w*|bericht\w*|prüf\w*|technisch\w*|mess\w*)\b/iu.test(y)||/^\s*(?:auftrags(?:abwicklung|bearbeitung|erfassung)|bestell(?:abwicklung|bearbeitung|erfassung)|lieferanten(?:abstimmung|kommunikation|koordination)|lieferterminüberwachung|kennzahlenauswertung|prozessoptimierung|technische dokumentation)\b/iu.test(y));
};
const postedWorkList=(head,next)=>{
 if(!genericGermanPosting.test(head))return false;
 const list=[];for(const row of next){if(!rawBullet.test(row))break;list.push(row);}
 return list.length>=2&&list.filter(explicitListWork).length>=Math.max(2,Math.ceil(list.length/2));
};
function postingBits(j,labelAware=false){
 const lines=split(qualificationsText(j,labelAware));let section='';const bits=[];
 for(const [i,line0] of lines.entries()){
  let line=unstyleStructure(flat(line0)).replace(/^[#*•▪]+\s*/,'');if(line.length<4||line.length>1800)continue;
  if(ignoredMeta.test(line))continue;
  const colon=line.match(/^(.{2,145}?)[：:]\s*(.*)$/u);
  const head=colon?.[1]||line.replace(/[:：]$/,'');
  if((section==='labelledDuty'||section==='listedDuty')&&!rawBullet.test(line0))section='';
  const kind=optionalHead.test(head)||colon&&!colon[2]&&advisoryHeading(head)?'optional':labelAware&&!colon&&postedWorkList(head,lines.slice(i+1,i+12))?'listedDuty':roleIntro.test(head)?'intro':qualHead.test(head)||rawQualHead.test(head)?'qual':dutyHead.test(head)||rawDutyHead.test(head)||substantiveRoleHeading.test(head)?'duty':benefits.test(head)&&head.length<70?'out':labelAware&&!colon?.[2]&&labelledDeliveryList(head,line0,lines.slice(i+1,i+5))?'labelledDuty':(!(labelAware&&rawBullet.test(line0)&&(section==='duty'||section==='listedDuty'||section==='labelledDuty'))&&implicitDutyHeading(head,line,lines.slice(i+1,i+5),labelAware))?'duty':'';
  if(kind){section=kind;if(!colon?.[2])continue;line=colon[2];}
  if(section==='out'||/^(?:this email|copyright|privacy |do not sell|similar positions|subscribe|apply now|back to|recruitment fraud)\b/i.test(line))continue;
  const parts=line.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ])|[•▪]\s+/u).filter(Boolean);
  for(const l of parts){const assignedWork=section==='labelledDuty'?(l.match(/^.{2,45}[:：]\s*(.+)$/u)?.[1]||l):l;const optional=section==='optional'||opt.test(l)&&(!hard.test(l)||/(?:not required|nicht erforderlich)/i.test(l));bits.push({line:l,assignedWork,optional,optionalSection:section==='optional',context:section,mandatory:!optional&&(hard.test(l)||section==='qual'),duty:!isLearning(l,labelAware)&&(!qualificationSentence.test(assignedWork)||candidateAction(assignedWork))&&(section==='duty'||section==='labelledDuty'||section==='listedDuty'||(!section||section==='intro')&&candidateAction(l))});}
 }
 return bits;
}
// Parse affirmative work assertions inside the same dated role for tenure only.
// A line break is not evidence; a distinct verb and attributable object are.
const tenureUnavailable=/\b(?:did not|didn['’]t|never|not (?:responsible|accountable|assigned|permitted|involved|the owner)|no (?:experience|exposure|involvement|ownership|responsibility)|without (?:direct |any )?(?:experience|involvement|ownership|responsibility)|wasn['’]t responsible|outside (?:my|our|the candidate['’]s) (?:role|remit|scope)|(?:nicht|nie) (?:zuständig|verantwortlich|beteiligt|selbst|eigenständig|persönlich)|keine? (?:zuständigkeit|verantwortung|beteiligung|erfahrung)|ohne (?:eigene )?(?:beteiligung|verantwortung|erfahrung))\b/iu;
const tenureIndirect=/^(?:(?:I|We|Ich|Wir)\s+)?(?:shadowed|observed|attended demos? (?:of|on)|trained (?:on|in)|learned about|worked (?:alongside|near|with a team that)|supported (?:another|the other|a separate|their) (?:team|group|department)|beobachtete|lernte|hospitierte)\b/iu;
const tenureTransferred=/\b(?:owned|handled|performed|delivered|led|carried out|managed|operated|conducted|implemented|run|done)\s+(?:solely |exclusively |entirely )?by\s+(?!me\b|us\b)(?:another|the other|separate|a separate|a dedicated|an outside|external|their|the (?:lead|team|department|vendor|agency|client)|[\p{L}]+ (?:team|group|department|agency))\b|\b(?:another|the other|a separate|a different|their|the (?:operations|product|marketing|design))\s+(?:team|group|department)\s+(?:owned|handled|managed|delivered|led|performed|did)\b/iu;
const affirmativeTenureParts=(line,minWords=3)=>{
 const units=line.split(/(?<=[.!?])\s+|\s*;\s*|\s*,?\s+\b(?:but|however|whereas|sondern|jedoch|hingegen|mais)\b\s+/iu);
 return units.flatMap(unit=>{
  const primary=unit.trim(); if(!primary)return [];
  // In a negated coordinated phrase the second verb can share the negation.
  // Only an explicit self-subject can establish a new assertion in that case.
  const joint=tenureUnavailable.test(primary)?/\s*,?\s+\b(?:and|while|und|während|et)\b\s+(?=(?:I|We|Ich|Wir)\s+)/iu:/\s*,?\s+\b(?:and|while|und|während|et)\b\s+|,\s+/iu;
  return primary.split(joint).reduce((parts,x)=>{x=x.trim();if(ACT.test(x)||/^(?:I|We|Ich|Wir)\b/u.test(x)||!parts.length)parts.push(x);else parts[parts.length-1]+=' '+x;return parts;},[]);
 }).filter(x=>ACT.test(x)&&x.split(/\s+/u).length>=minWords&&!tenureUnavailable.test(x)&&!tenureIndirect.test(x)&&!tenureTransferred.test(x)&&!otherAssigned.test(x));
};
const tenureKey=x=>x.toLocaleLowerCase().replace(/^(?:i|we|ich|wir)\s+/u,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const datedSpecialtyProof=(w,re)=>{
 const hasDisclaimer=w.actions.some(l=>l.split(/(?<=[.!?])\s+|\s*;\s*/u).some(x=>re.test(x)&&(tenureUnavailable.test(x)||tenureTransferred.test(x))));
 if(re.test(w.title)&&!hasDisclaimer)return true;
 return new Set(w.actions.flatMap(affirmativeTenureParts).filter(x=>re.test(x)).map(tenureKey)).size>=2;
};
// Unmodified occupation-level compliance is broader than one specialty.
// Corroborate it from firsthand financial-crime duties inside the dated role,
// not from mentions of a compliance colleague or unrelated sector experience.
const financialComplianceActions=[
 /\b(?:due diligence|kyc (?:checks?|reviews?|records?|documents?|onboarding)|beneficial ownership|customer risk (?:assessment|review))\b/iu,
 /\b(?:transaction monitoring|suspicious transactions?|aml (?:case|alert|investigation)\w*|case investigations?|money laundering investigations?|transaction investigations?)\b/iu,
 /\b(?:sanctions screening|sanctions (?:and adverse.media )?checks?|ofac (?:checks?|matches?|name.match)|adverse.media (?:screening|checks?))\b/iu,
 /\b(?:sar (?:review|filings?|drafting|narrative|reports?)|suspicious activity reports?|regulatory (?:filings?|reports?)|bsa\/aml (?:guidance|controls?))\b/iu,
];
const generalComplianceProof=w=>{
 const owned=w.actions.flatMap(affirmativeTenureParts).filter(x=>!outsideAssignment.test(x)&&!unitPassive.test(x)&&!invertedUnit.test(x)&&!distinctUnitSubject.test(x));
 const matched=owned.map(x=>({k:tenureKey(x),categories:financialComplianceActions.flatMap((re,i)=>re.test(x)?[i]:[])}));
 return matched.some(a=>a.categories.length&&matched.some(b=>a.k!==b.k&&b.categories.some(i=>a.categories.some(j=>i!==j))));
};
const hourStudent=/\b(?:werkstud\w*|working.student|student (?:worker|employee|assistant|placement)s?|students?|work.study)\b/iu;
const hourIntern=/\b(?:(?:vollzeit|teilzeit|pflicht|orientierungs|semester|berufs)?praktik\w*|internship|intern (?:role|position)|interns?)\b/iu;
const hourWeek=/\b(?:hours? (?:per week|weekly|each week)|weekly hours?|stunden (?:in der|je|pro) woche|wochenstunden|h\s*(?:\/|pro|je)\s*woche|std\.?\s*(?:\/|pro|je)\s*woche)\b/iu;
const hourNumber=/(?:\b(\d{1,2})\s*(?:(?:[–—-]|bis|to)\s*(\d{1,2})\s*)?(?:h\b|hours?\b|stunden\b|wochenstunden\b|std\b)|\b(?:stunden|hours|arbeitszeit)\s*[:：]\s*(\d{1,2}))\b/giu;
const hoursForForm=(bits,stage)=>{
 const own=stage==='student'?hourStudent:hourIntern,other=stage==='student'?hourIntern:hourStudent;
 return bits.flatMap(x=>{
  if(x.optional)return [];
  const line=flat(x.line.replace(/&(?:#0*160|#0*8239|#x0*(?:a0|202f)|nbsp|nnbsp|thinsp);/gi,' '));
  const links=[...line.matchAll(/\s+(?:und|oder|sowie|alternativ|and|or|alternatively)\s+/giu)];
  const formSpecific=x=>hourWeek.test(x)||/\b(?:teilzeit|vollzeit|part.time|full.time|flexib\w*|minimum|mindestens)\b/iu.test(x);
  const separator=links.find(m=>{const a=line.slice(0,m.index),b=line.slice(m.index+m[0].length);return formSpecific(a)&&formSpecific(b)&&(own.test(a)&&!other.test(a)&&other.test(b)&&!own.test(b)||other.test(a)&&!own.test(a)&&own.test(b)&&!other.test(b));});
  const chunks=separator?[line.slice(0,separator.index),line.slice(separator.index+separator[0].length)]:[line];
  return chunks.flatMap(chunk=>{
   const c=chunk.trim();if(other.test(c)&&!own.test(c))return [];
   // "Students and interns: 40 hours" can be a shared requirement. Do
   // not copy a separately labelled full-time internship's numbers over.
   if(!hourWeek.test(c))return [];
   return [...c.matchAll(hourNumber)].flatMap(m=>{
    const before=c.slice(Math.max(0,m.index-45),m.index);
    if(/\b(?:up to|bis zu|maximal|at most|höchstens)\s*$/iu.test(before)||/\b(?:optional|freiwillig)\b/iu.test(c))return [];
    const min=Number(m[1]||m[3]);return min>0&&min<=60?[{min,quote:c,scoped:own.test(c)}]:[];
   });
  });
 });
};
function combinedRanges(rows){let latest=-1,total=0;for(const r of rows.slice().sort((a,b)=>a.start-b.start)){if(r.end>latest){total+=r.end-Math.max(latest,r.start);latest=r.end;}}return total;}
// Scope ellipsis to an already-stated years requirement in the same clause.
// Add the carried unit only in the analysis text; keep the source quote intact.
const carryYearUnit=line=>line.replace(/(\b(?:\d{1,2}(?:[.,]\d{1,2})?|one|two|three|four|five|six|seven|eight|nine|ten)\s*\+?\s*(years?|jahre[n]?|ans?)\b[^.!?;]{0,115}?\b(?:including|of which|with at least|darunter|davon|dont|y compris)\s+(?:(?:at least|minimum(?: of)?|mindestens|au moins)\s+)?)(\d{1,2}(?:[.,]\d{1,2})?\s*\+?)(?=\s+(?:in|of|on|mit|im|en|d['’])\s+[\p{L}0-9])/giu,(_m,prefix,unit,min)=>prefix+min.trim()+' '+unit);
const groupedSpecialties=phrase=>{
 const disjunction=/\b(?:or|oder|ou)\b/iu;if(!disjunction.test(phrase))return [];
 const raw=phrase.split(/\s*[,/]\s*|\s+(?:or|oder|ou)\s+/iu).map(x=>x.replace(/^\s*(?:or|oder|ou|and|und|et)\s+/iu,'').trim()).filter(Boolean);
 if(raw.length<2||raw.length>8)return [];
 const shared=/\b(marketing|investigations?|engineering|operations?|design|analytics|planning|accounting|sales|development|recruiting|compliance|research|assurance|communications?|management|testing|analysis|experience)\s*$/iu.exec(raw.at(-1))?.[1];
 const branches=raw.map(x=>x.replace(/^(?:relevant|practical|specialist|professional|hands.on)\s+/iu,'').trim());
 if(branches.some(x=>!/[\p{L}]/u.test(x)||x.length>82||/^(?:related|similar|comparable|equivalent|another)\b/iu.test(x)))return [];
 return branches.map(x=>{
  const lead=shared&&x.toLowerCase().endsWith(' '+shared.toLowerCase())?x.slice(0,-shared.length).trim():x;
  const expanded=shared&&shared.toLowerCase()!=='experience'&&lead===x?x+' '+shared:x;
  const known=experienceThemes.filter(([,name])=>name.test(expanded)||name.test(x)).map(([,_,evidence])=>evidence);
  const keyword=lead.length>=3?lead:x;
  const literal=keyword.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ +/g,'\\s+');
  return [...known,new RegExp('(?<![\\p{L}\\p{N}])'+literal+'(?![\\p{L}\\p{N}])','iu')];
 });
};
function yearNeeds(post,bits,stage){
 const out=[];for(const {line:source,optional,optionalSection,mandatory} of bits){
  const line=carryYearUnit(source);
  const firstClause=line.split(/,(?!\d)|;|\s+(?:with|while)\s+/i)[0];
  const explicitMin=/^(?:(?:a )?minimum(?: of)?\s+|at least\s+|mindestens\s+)?\d{1,2}(?:[.,]\d{1,2})?\s*(?:\+|[-–]\s*\d{1,2})?\s*(?:years?|jahre[n]?)\b.{0,56}\b(?:experience|(?:berufs|praxis|fach)?erfahrung)\b/i.test(firstClause)&&!opt.test(firstClause);
  if(optionalSection||(optional&&!explicitMin)||/\b(?:company (?:was|has|with)|combined experience of our team|founded|over \d+ years (?:ago|we|in business)|fixed.term|will be (?:a|for)|long term)\b/i.test(line))continue;
  for(const m of line.matchAll(yearsRx)){
   const min=Number(m[1].replace(',','.'))||numbers[m[1].toLowerCase()]; if(!min||min>25)continue;
   const tail=line.slice(m.index+m[0].length,m.index+m[0].length+240);
   const before=line.slice(Math.max(0,m.index-90),m.index);
   const nested=/\b(?:including|with at least|of which|at least|darunter|davon|dont|y compris)\s*(?:(?:at least|minimum(?: of)?|further|an additional|mindestens|au moins)\s+)?$/iu.test(before);
   const priorYears=new RegExp(yearsRx.source,'iu').test(before);
   const scopedNested=nested&&priorYears&&/^(?:\s+of\b|\s+in\b|\s+on\b|\s+im?\b|\s+en\b|\s+d['’])/iu.test(tail);
   if(!mandatory&&!/\+/.test(m[0])&&!/\b(?:experience|(?:berufs|praxis|fach)?erfahrung|d’expérience|in a[n]? (?:role|position))\b/iu.test(line))continue;
   if(!scopedNested&&!/\b(?:experience|(?:berufs|praxis|fach)?erfahrung|expérience|direct reports|leadership|in (?:a|the|b2b|tech|industry|marketing))\b/iu.test(before+tail))continue;
   if(/\b(?:senior|staff|principal)\b[\s\S]{0,25}$/i.test(before)&&['mid','graduate','intern','student'].includes(stage)&&bits.some(x=>/\b(?:mid.level|intermediate|early.career|junior)\b/i.test(x.line)&&new RegExp(yearsRx.source,'iu').test(x.line)))continue;
   const next=tail.search(/\b(?:including|of which|with at least|darunter|davon|dont|y compris)\b/iu);
   const block=(next>=0?tail.slice(0,next):tail).split(/;|[.!?]\s|\b(?:and|und|et)\s+(?=(?:at least\s+|minimum(?: of)?\s+|mindestens\s+)?\d)/iu)[0];
   // Internal list commas are part of one nested specialty requirement. A
   // preference at its end describes optional context, not the whole list.
   const localTail=scopedNested?block.split(/(?:,\s*)?\b(?:ideally|preferably|preferred|idealerweise|vorzugsweise|de préférence)\b/iu)[0].replace(/[,.\s]+$/u,''):block.split(',')[0];
   const near=before+' '+localTail;
   const scopePhrase=localTail.split(/\b(?:ideally|preferably|preferred)\b/i)[0];
   const narrowNested=scopedNested?scopePhrase.replace(/^\s*(?:of|in|on|im?|en|d['’])\s*/iu,'').replace(/\s+(?:experience|work|projects?)\s*$/iu,'').trim():'';
   const branches=scopedNested?groupedSpecialties(narrowNested):[];
   const tracks=branches.length||roleScopeOptional.test(localTail)&&!scopedNested?[]:experienceThemes.filter(([,name])=>name.test(scopePhrase));
   const unknownPhrase=branches.length||tracks.length||roleScopeOptional.test(localTail)?'':((/^(?:\s*of)?\s+([a-z][a-z0-9+.# -]{3,65}?)\s+experience\b/i.exec(scopePhrase)?.[1])||(/^[\p{L}][\p{L}\p{N} .+#-]{3,82}$/u.test(narrowNested)?narrowNested:'')).replace(/^(?:relevant|related|professional|practical|equivalent|demonstrable|proven|previous|commercial|hands.on)(?:\s+|$)/i,'').trim();
   const unrecognized=unknownPhrase&&!/^(?:work|business|industry|working|directly related|software development|backend development|full.stack development|data analysis|analytics|applied analytics|product analytics|business analytics|marketing|design|engineering|accounting|financial services|project management|b2b|customer success)$/i.test(unknownPhrase)?unknownPhrase:'';
   const scoped=Boolean(branches.length||tracks.length||unrecognized);
   const manage=/\b(?:direct reports|managerial role|people management|line management|leading teams|led a team|team management)\b/i.test(near);
   const professional=/\b(?:berufserfahrung|professional (?:work )?experience|full.time (?:professional |work )?experience)\b/i.test(near)&&!/\b(?:including (?:relevant )?internships?|praktika zählen|inklusive praktika|werkstudententätigkeiten können)\b/i.test(line);
   out.push({min,near,quote:source,tracks,branches,unrecognized,nested:scopedNested,scoped,scopeUnresolved:Boolean(scopedNested&&!scoped&&narrowNested.includes(',')),professional,trackAny:/\b(?:or|oder|ou)\b/i.test(localTail)&&!(/\bor equivalent\b/i.test(localTail)),manage,equivalent:/\b(?:or (?:an? )?equivalent|gleichwertig|vergleichbare qualifikation)\b/i.test(line)});
  }
 }
 return out;
}
function langRequirement(bits,ctx){
 const needs=[];
 const detail=/\b(?:fluent|fluency|proficien\w*|native|must speak|working language|language skills|sprachkenntnisse|fließend|sicheres?\s+deutsch|verhandlungssicher|muttersprach\w*|good command|[abc][12]|berufssicher|sehr gut|spoken|written|courant|bilingue)\b/i;
 const rank=t=>{const c=/\b([ABC][12])\b/i.exec(t)?.[1];return c?points[c.toUpperCase()]:/\b(?:native|muttersprach\w*|mother tongue)\b/i.test(t)?6:/\b(?:fluent|fluency|verhandlungssicher|fließend|courant|advanced|professional command)\b/i.test(t)?5:0;};
 for(const {line,mandatory,optionalSection} of bits){
  if(optionalSection||!detail.test(line)&&!(mandatory&&line.length<120))continue;
  for(const rawClause of line.split(/[;.!?](?:\s+|$)|\b(?:while|whereas|although|whereby|während)\b/iu)){
   // A CEFR threshold's comparator is not an alternative between languages.
   const clause=rawClause.replace(/\b([ABC][12])\s*(?:[-–—]\s*)?(?:(?:or|oder|ou)\s+(?:higher|above|better|equivalent|höher|besser|gleichwertig|supérieur[e]?|équivalent[e]?)|and\s+(?:above|higher)|et\s+(?:plus|au.dessus)|und\s+h(?:ö|oe)her)\b/giu,'$1').replace(/\b([ABC][12])\s*\+(?=\s|[),.]|$)/giu,'$1');
   const words=Object.entries(langNames).flatMap(([k,re])=>[...clause.matchAll(new RegExp(re.source,'giu'))].map(m=>({k,m}))).sort((a,b)=>a.m.index-b.m.index);
   if(!words.length)continue;
   const groups=[];
   for(let i=0;i<words.length;i++){
    const {k,m}=words[i],prev=words[i-1],next=words[i+1],before=clause.slice(prev?prev.m.index+prev.m[0].length:0,m.index),after=clause.slice(m.index+m[0].length,next?.m.index??clause.length);
    const cut=/\b(?:or|and|und|oder|et|ou|alongside)\b|[,/&]/i;
    const pre=before.split(cut).at(-1)||'',post=after.split(cut)[0]||'';
    const own=pre+' '+post, hasSeparator=before.split(cut).length>1;
    const mandatoryTail=/\b(?:are both required|both are required|are mandatory|are essential)\b/i.test(clause);
    if((opt.test(own)||/\b(?:optional|a plus|bonus|an asset|preferred|desirable|nice to have|von vorteil)\b/i.test(own))&&!/\b(?:must|required|mandatory|essential|mindestens)\b/i.test(own.replace(/\bnot required\b/ig,'')))continue;
    const need=rank(post)||rank(pre)||(!opt.test(clause)&&rank(clause))||4;
    const bridge=before.trim().replace(/^[)\] :,–—.;-]+/u,'');
    const explicitlyEither=/\b(?:either|entweder|soit)\b/i.test(clause.slice(0,m.index));
    const lastConnect=[...bridge.matchAll(/\b(or|oder|ou|and|und|et)\b/giu)].at(-1)?.[1];
    const isAlt=Boolean(prev&&hasSeparator&&/^(?:or|oder|ou)$/i.test(lastConnect||'')&&!mandatoryTail&&(explicitlyEither||/\b(?:or|oder|ou)\b\s*(?:fluent\s+|proficiency in\s+|at least\s+|minimum\s+|[ABC][12]\s+)?[ (]*$/iu.test(bridge)));
    const previous=groups.at(-1); if(!previous||!isAlt)groups.push([{k,need}]);else previous.push({k,need});
   }
   if(groups.some(group=>!group.some(x=>(ctx.languages[x.k]||0)>=x.need)))needs.push({code:'language',quote:rawClause.trim()});
  }
 }
 return needs;
}

const scopedSkills=[
 ['AI or machine learning implementation',/\b(?:llms?|large language models?|machine learning|ai\/ml|ml models?|ml pipelines?|model inference|pytorch)\b/i],
 ['DAX',/\bdax\b/i],['Power Query',/\bpower query\b/i],['Power Automate',/\bpower automate\b/i],
 ['analytics engineering',/\b(?:production (?:data |analytics )?pipelines?|analytics engineer\w*)\b/i],
 ['enterprise architecture',/\b(?:enterprise architecture|application landscape management|it service management|itil)\b/i],
 
 ['production revenue operations systems',/\b(?:configure(?:d)? salesforce|salesforce administrator|crm systems administration|revenue systems architecture)\b/i],
 ['causal inference and experimentation design',/\b(?:causal inference|randomi[sz]ed experiments?|experimental design|difference.in.differences)\b/i],
 ['full-cycle people management',/\b(?:hiring and performance management|direct people management|direct reports|line management)\b/i],
 ['security architecture',/\b(?:secure architecture|security architecture|threat modeli[sz]ing)\b/i],
 ['regulated clinical claims',/\b(?:medical review|mlr approval|promotional review committee)\b/i]
];
const special=[
 ['crypto transactions',/\b(?:cryptocurrency transactions|blockchain analytics|chainalysis|virtual currencies)\b/i],
 ['life sciences',/\b(?:oncology|life sciences|pharmaceutical|biotech|patient marketing|medical affairs|clinical marketing)\b/i],
 ['specialist license',/\b(?:active (?:cpa|rn) license|valid (?:cpa|rn) license|staatlich anerkannte\w* zulassung)\b/i],
];
const noSponsored=/\b(?:cannot|unable to|do not|does not|will not|no)\b.{0,25}\b(?:sponsor\w*|visa sponsorship|(?:immigration|employer) sponsorship)\b/i;
const auth=/\b(?:legally authori[sz]ed|work authori[sz]ation|(?:right to work|work rights|immigration status|work permit|proof of employability)|must be (?:a )?(?:u\.?s\.? citizen|u\.?s\.? person|eligible to work)|security clearance|arbeitserlaubnis|visa sponsorship|(?:immigration|employer) sponsorship)\b/i;
const clearAuth=/\b(?:work authori[sz]ation (?:is )?(?:required|mandatory)|must be (?:legally )?authori[sz]ed to work|must (?:hold|have) (?:valid |current )?(?:work authori[sz]ation|(?:a )?work permit)|must qualify as (?:a )?u\.?s\.? person|(?:must|need to) (?:already )?(?:have|hold|prove|possess) (?:the |a |valid |legal |local |unrestricted )?(?:right to work|work rights|work authori[sz]ation|work permit)|(?:right to work|work rights|work eligibility|work permit) (?:is |are )?(?:required|mandatory)|proof of (?:the )?right to work|without (?:future |visa |employer )?sponsorship|arbeitserlaubnis (?:zwingend )?erforderlich)\b/i;
// A role-specific citizenship or clearance condition is separate from general
// right to work. Explicit disjunctions stay alternatives; do not infer status.
const usCitizen=/\b(?:u\.?s\.?a?\.?|united states|american)\s+citizen(?:ship)?\b|\bcitizenship\s*[:–-]\s*(?:u\.?s\.?a?\.?|united states|american)(?=\W|$)/iu;
const permResident=/\b(?:(?:lawful|legal|u\.?s\.?)\s+)?permanent residen(?:t|ce|cy)\b|\bgreen[ -]card holder\b/iu;
const usPerson=/\bu\.?s\.?\s+person\b/iu;
const clearanceTerm=/\b(?:security clearance|secret clearance|top secret|ts\/sci|(?:department of defense|dod|doe) clearance|public trust clearance)\b/iu;
const clearanceObtain=/\b(?:ability|able|eligible|eligibility|capable|willing|willingness|qualif\w*)\b.{0,75}\b(?:obtain|gain|secure|receive|undergo|qualify for)\b/iu;
const clearanceAbsent=/\b(?:cannot|can['’]t|unable|not (?:eligible|willing|able|qualified)|ineligible|decline|unwilling|do not (?:currently )?hold|no (?:active|current|existing))\b/iu;
const identityAbsent=/\b(?:not (?:a |an |currently )?|non[ -]|no (?:current )?|neither |without |lack(?:s|ing)? |do not (?:currently )?hold).{0,28}\b(?:citizen\w*|permanent resident|green card|u\.?s\.?\s+person)\b/iu;
const uncertainCredential=/\b(?:pending|may qualify|believe I|may be eligible|subject to|uncertain|unsure|not sure|sponsored|applied for|eligible upon)\b/iu;
const isolatedIdentity=/^(?:(?:required|minimum)\s+)?(?:(?:u\.?s\.?a?\.?|united states|american)\s+citizen(?:ship)?|(?:lawful\s+)?permanent resident|u\.?s\.?\s+person)(?:\s*[,;/&]\s*|\s+(?:or|and)\b|[.!]?\s*$)/iu;
const clearSpecificCredential=(x)=>!x.optional&&!/(?:equal (?:opportunit|employment)|we (?:welcome|encourage|consider)|(?:regardless|irrespective) of|without regard to|all citizenship|any citizenship|citizenship (?:is )?not required)/i.test(x.line)&&(
 (usCitizen.test(x.line)||usPerson.test(x.line))&&(x.mandatory||isolatedIdentity.test(x.line)||clearanceObtain.test(x.line)&&clearanceTerm.test(x.line))||
 clearanceTerm.test(x.line)&&(x.mandatory||clearanceObtain.test(x.line)||/^(?:active|current|existing)\b.{0,45}\bclearance\b/iu.test(x.line))
);
const securityTier=x=>/\b(?:ts\/sci|top secret\s*\/?\s*sci)\b/i.test(x)?'ts-sci':/\btop secret\b/i.test(x)?'top-secret':/\bsecret(?:[ -]level)? (?:government |security )?clearance\b/i.test(x)?'secret':/\bpublic trust\b/i.test(x)?'public-trust':'';
function meetsRestrictedCredential(requirements,notes){
 const text=notes.filter(x=>!uncertainCredential.test(x));
 const affirmativeCitizenship=text.some(x=>usCitizen.test(x)&&!identityAbsent.test(x));
 const negativeCitizenship=text.some(x=>usCitizen.test(x)&&identityAbsent.test(x));
 const permanent=text.some(x=>permResident.test(x)&&!identityAbsent.test(x));
 const negativePermanent=text.some(x=>permResident.test(x)&&identityAbsent.test(x));
 const person=text.some(x=>usPerson.test(x)&&!identityAbsent.test(x));
 const negativePerson=text.some(x=>usPerson.test(x)&&identityAbsent.test(x));
 return requirements.every(line=>{
  const ids=[[usCitizen,affirmativeCitizenship&&!negativeCitizenship],[permResident,permanent&&!negativePermanent],[usPerson,person&&!negativePerson]].filter(([re])=>re.test(line));
  const alt=ids.length>1&&/\b(?:or|oder|ou)\b|\//iu.test(line.replace(/ts\/sci/giu,''));
  const idPass=!ids.length||(alt?ids.some(([,yes])=>yes):ids.every(([,yes])=>yes));
  if(!clearanceTerm.test(line))return idPass;
  const existing=/\b(?:active|current|existing|currently (?:hold|possess)|must (?:hold|possess|have))\b.{0,55}\bclearance\b/iu.test(line)&&!clearanceObtain.test(line);
  const willingness=/\b(?:willing|willingness)\b/iu.test(line),tier=securityTier(line);
  const relevant=text.filter(x=>clearanceTerm.test(x)&&(!tier||!securityTier(x)||securityTier(x)===tier));
  const hasActive=relevant.some(x=>!clearanceAbsent.test(x)&&(!tier||securityTier(x)===tier)&&/\b(?:hold|possess|active|current)\b.{0,45}\bclearance\b/iu.test(x));
  const canGet=relevant.some(x=>!clearanceAbsent.test(x)&&clearanceObtain.test(x)&&/\b(?:able|eligible|eligibility|ability|qualif\w*)\b/iu.test(x)&&(!willingness||/\b(?:willing|willingness)\b/iu.test(x)));
  return idPass&&!relevant.some(x=>clearanceAbsent.test(x)&&!/(?:no (?:active|current|existing)|do not (?:currently )?hold)/iu.test(x))&&(hasActive||!existing&&clearanceObtain.test(line)&&canGet);
 });
}
function fitOne(job,ctx,base,scope,lang){
 const L=(en,de)=>lang==='de'?de:en;
 const bits=postingBits(job),body=flat(qualificationsText(job)),titleStage=adStage(job.title);
 const studentContract=/\b(?:part.time (?:position|role) for (?:currently )?(?:enrolled )?(?:university |engineering )?students?|student (?:employment|work.study) (?:position|role)|(?:this (?:role|position) is|we are hiring) (?:a |an )?(?:working student|student worker)|(?:position|opening|appointment) (?:is )?(?:only )?(?:for|open to) (?:currently )?(?:enrolled|matriculated) (?:university |engineering )?students|student opportunity|employment as (?:a )?(?:working )?student|in teilzeit neben dem studium|werkstudier·?end\w*|studienbegleitend\w* (?:tätigkeit|beschäftigung)|neben deinem studium)\b/iu;
 const requiredEnrollment=bits.find(x=>!x.optional&&/\b(?:currently (?:enrolled|matriculated)|current (?:university |college |degree )?enrollment|registered (?:as a student|at a university)|immatriku\w*|du studierst|eingeschriebene?r? student\w*)\b/iu.test(x.line)&&(x.mandatory||/\b(?:for (?:currently )?enrolled|must|required|voraussetzung|du studierst|du bist)\b/i.test(x.line)));
 const roleType=flat(job.employmentType||job.typeOfEmployment||'');
 const studentPosting=titleStage==='student'||/\b(?:working.student|student work.study|werkstud\w*|student assistantship)\b/i.test(roleType)||(['mid','intern','graduate'].includes(titleStage)&&(studentContract.test(body)||(/\b(?:assistant|associate|placement|praktik\w*|hilfskraft|mitarbeit\w*|student\w*|aushilfe|apprentice)\b/i.test(job.title)&&Boolean(requiredEnrollment))));
 const stage=studentPosting?'student':titleStage,hardChecks=[],reviews=[];
 const other=split(qualificationsText(job)).map(x=>x.replace(/^[-*•▪#]+\s*/,'')).filter(x=>x.length<300&&!opt.test(x));
 const boundaryAuth=other.filter(x=>clearAuth.test(x)||noSponsored.test(x)||auth.test(x)&&/\b(?:we (?:only|can only) consider|only eligible|must|mandatory|required|proof|cannot)\b/i.test(x));
 if(job.openCheck!=='verified')return {state:'ignore',job,gate:'active-status'};
 if((scope?.city||scope?.members)&&scope.country&&!compatiblePlace(job,scope))return {state:'ignore',job,gate:'market-or-mode'};
 const rows=Object.entries(roleMap);
 const dutyConcepts=[
  {ad:/\b(?:process (?:mapping|improvement|documentation|analysis|flows?|optimisation|optimization)|continuous improvement|lean (?:process|manufacturing|construction|management)|setup times?|standard work|workflow (?:design|mapping|improvement)|bpmn|prozess(?:optimierung|verbesserung|dokumentation|analyse|abl[äa]ufe?)|(?:auftrags|bestell|liefer|beschaffungs)prozesse?\b.{0,40}\b(?:analysier\w*|optimier\w*|verbess\w*|modellier\w*)|(?:analyse|verbesserung|optimierung|modellierung)\b.{0,45}\b(?:auftrags|bestell|liefer|beschaffungs)prozess\w*|arbeitsabläufe|optimierungsmaßnahmen|durchlaufzeit\w*|ablaufdiagramm\w*|geschäftsprozesse|engpässe|rüstzeit\w*|smed|visualisier\w* (?:\w+\s+){0,4}prozesse)\b/iu,cv:/\b(?:bpmn|prozess(?:optimierung|verbesserung|analyse|mapping|abl[äa]ufe?)|process (?:mapping|improvement|documentation)|prozess(?:e[ns]?)?|ablauf\w*|workflow)\b/iu},
  {ad:/\b(?:prototype\w*|circuits?|schematics?|cad (?:drawings?|models?)|engineering drawings?|solidworks|drawing changes|konstruktionszeichn\w*|schaltpl\w*|modellbau|bauteil\w*|elektronische\w* bauteil\w*)\b/iu,cv:/\b(?:prototype\w*|circuits?|schematics?|kicad|cad|schaltpl\w*|prototyp\w*|bauteil\w*)\b/iu},
  {ad:/\b(?:electrical test\w*|sensor\w*|calibrat\w*|measurement\w*|messaufbau|technische\w* messungen|vermess\w*|qualitätsprüfung\w*|quality (?:checks?|inspections?|assurance)|test (?:procedures?|runs?|plans?)|commissioning tests?|testing procedures|prüfabläuf\w*|prüfprotokoll\w*|pruefprotokoll\w*|funktionsprüfung\w*|versuchsreih\w*|versuche|signalmess\w*)\b/iu,cv:/\b(?:sensor\w*|calibrat\w*|messaufbau|measurement\w*|mess\w*|vermess\w*|test\w*|pr[üu]f\w*)\b/iu},
  {ad:/\b(?:technical (?:drawings?|documentation|records?|reports?)|engineering documentation|experimental reports?|technical work instructions|work instructions|technische\w* (?:zeichnungen|dokumentation|unterlagen|berichte?)|versuchsbericht\w*|messprotokoll\w*|arbeitsanweisung\w*|arbeitsabläufe dokumentier\w*|ergebnisse dokumentier\w*|dokumentation (?:der |neuer |von )?(?:standardarbeitsabläuf\w*|arbeitsabläuf\w*|versuch\w*|tests?|mess\w*)|dokumentier\w*\s+(?:\w+\s+){0,3}(?:geschäftsprozesse|technische\w* (?:abläuf\w*|ergebnisse|arbeiten|arbeitsschritt\w*)))\b/iu,cv:/\b(?:technical (?:documentation|record\w*|drawings?)|records?|technische\w* (?:zeichnungen|dokumentation|unterlagen)|prüfprotokoll\w*|messprotokoll\w*|technische\w* bericht\w*|(?:dokumentier\w*|dokumentation)\b.{0,45}\b(?:ergebnisse|schritte|mess\w*|test\w*|versuch\w*))\b/iu},
  {ad:/\b(?:project (?:tracking|scheduling|coordination|planning|updates|milestones?)|technical project support|coordinate project deliverables|project plans?|project schedules?|terminplän\w*|terminplan\w*|projekttermin\w*|project portfolio|projektportfolio|statusabfrag\w*|projektkoordination|projektplanung|projektverfolgung|projektorganisation(?:en)?|projektablauf\w*|vorgangsliste|terminplanung|meilenstein\w*|aufgaben(?:pakete)? und termine)\b/iu,cv:/\b(?:project (?:tracking|scheduling|coordination|planning)|aufgaben(?:pakete)? und termine|terminplanung|projektkoordination|projektplanung|excel\b.{0,65}\b(?:projekt|termin|aufgabe)|(?:projekt|termin|aufgabe)\w*\b.{0,65}\bexcel)\b/iu},
  {ad:/\b(?:data collection|collect (?:production|engineering|test|measurement) data|reporting (?:production|testing|quality)|operational (?:data|metrics|dashboards?)|production (?:data|metrics)|spreadsheet reporting|datenerfassung|messdaten|kennzahlen\w*|produktionsdaten|datenaufbereitung|messwert\w*\s+(?:analyse|auswertung)|visualisier\w*\b.{0,40}\b(?:daten|kennzahlen))\b/iu,cv:/\b(?:data (?:collection|capture|export|cleaning)|messdaten|messwert\w*|auswertung|production data|spreadsheet|messprotokoll\w*|python\b.{0,35}\b(?:daten|mess\w*|export))\b/iu}
 ];
 // Employer duty clauses describe the work in verbs, briefs and nouns; match
 // separate task families rather than requiring a shared title or exact noun.
 const verbObject=(a,b)=>{const edges=x=>x.source.replace(/^\\b/,'(?<![\\p{L}\\p{N}_])').replace(/\\b$/,'(?![\\p{L}\\p{N}_])');return new RegExp('(?:'+edges(a)+')[^.!?;]{0,65}(?:'+edges(b)+')|(?:'+edges(b)+')[^.!?;]{0,54}(?:'+edges(a)+')','iu');};
 // Supply and order operations are scoped duty families, not keyword overlap.
 const supplyDutyConcepts=[
  [/(?:auftrags(?:abwicklung|bearbeitung|erfassung|bestätig\w*)|bestell(?:abwicklung|bearbeitung|erfassung)|order (?:entry|processing|administration|confirmation)|purchase order administration)/iu,/\b(?:enter\w*|captur\w*|process\w*|manag\w*|maintain\w*|confirm\w*|check\w*|updat\w*|reconcil\w*|verfolg\w*|erfass\w*|pfleg\w*|bearbeit\w*|prüf\w*|bestätig\w*|abgleich\w*|aktualisier\w*)\b/iu,/\b(?:auftr[aä]g\w*|bestellung\w*|bestell(?:daten|positionen)|auftrags(?:daten|status|positionen|bestätigungen)|orders?|order records?|order confirmations?|order lines?|order status|purchase orders?|purchase requests?)\b/iu],
  [/(?:liefer(?:termin|verzögerung|abweichung|engpass|rückstand|störung|problem|status|verfolgung|eskalation)\w*|versand(?:planung|koordination|termin)\w*|terminierte auslieferung|(?:terminplanung|terminabstimmung|projektplanung|zeitplanung|terminüberwachung)\b.{0,60}\b(?:liefer\w*|versand\w*|ausliefer\w*|zustell\w*)|delivery (?:exceptions?|delays?|discrepancies|escalations?|tracking)|shipment (?:exceptions?|delays?|tracking|schedules?|scheduling|coordination)|delivery (?:schedules?|scheduling|planning)|late deliveries|missed deliveries|backorder management)/iu,/\b(?:monitor\w*|track\w*|escalat\w*|triag\w*|resolv\w*|clarif\w*|expedit\w*|investigat\w*|review\w*|schedul\w*|plan\w*|coordinat\w*|follow\w* up|nachverfolg\w*|verfolg\w*|klär\w*|abklär\w*|überwach\w*|eskalier\w*|abstimm\w*|stimmt\w*|plan\w*|terminier\w*|koordinier\w*|bearbeit\w*|prüf\w*|analysier\w*)\b/iu,/\b(?:liefer\w*|wareneing\w*|fehlmengen?|rückstände?|lieferterminabweichung\w*|shipment\w*|deliver\w*|backorders?|stock shortages?|dispatch(?:es)?|receipt discrepancies|dispatch windows?|ausliefer\w*|versand\w*|zustell\w*)\b/iu],
  [/(?:lieferanten(?:kommunikation|abstimmung|koordination|betreuung|kontakte?)|zulieferer(?:abstimmung|koordination)|supplier (?:coordination|communications?|liaison|follow.up)|vendor (?:coordination|communications?|follow.up))/iu,/\b(?:coordinat\w*|liais\w*|communicat\w*|correspond\w*|follow\w* up|confirm\w*|clarif\w*|contact\w*|abstimm\w*|stimm\w*|koordini\w*|kommunizi\w*|klär\w*|betreu\w*|nachfass\w*|kontaktier\w*|mitwirk\w*)\b/iu,/\b(?:lieferant\w*|zuliefer\w*|dienstleister\w*|suppliers?|vendors?|manufacturing partners?|freight partners?|logistic partners?)\b/iu],
  [/(?:kennzahlen(?:bericht|report|übersicht|auswertung)\w*|berichtswesen|statusreport\w*|operations? reporting|(?:supply|order|delivery|operational|weekly status) (?:reports?|dashboards?|reporting|kpis?|metrics)|performance reports?)/iu,/\b(?:report\w*|compil\w*|prepar\w*|analy\w*|publish\w*|build\w*|built|creat\w*|updat\w*|track\w*|erstell\w*|aufbereit\w*|auswert\w*|bereit\w*|analysier\w*|aktualisier\w*|bericht\w*)\b/iu,/\b(?:kennzahl\w*|report\w*|bericht\w*|statusübersicht\w*|monitoring übersichten|dashboard\w*|kpis?|scorecards?|metrics|performance summary)\b/iu],
  [/(?:\b(?:erp|sap|warenwirtschaft)\b.{0,55}\bstammdaten\w*|\bstammdaten\w*.{0,55}\b(?:erp|sap|warenwirtschaft)\b|(?:artikel|material|lieferanten|bestell|auftrags)stammdaten\w*|(?:supplier|item|material|erp|order) master data)/iu,/\b(?:pfleg\w*|erfass\w*|bereinig\w*|abgleich\w*|prüf\w*|aktualisier\w*|maintain\w*|updat\w*|validat\w*|reconcil\w*|enter\w*|review\w*)\b/iu,/\b(?:(?:artikel|material|lieferanten|bestell|auftrags)?stammdaten\w*|master data|(?:erp|sap) (?:supplier |purchase |item |order )?records?|bestelldaten im (?:erp|sap|warenwirtschaftssystem))\b/iu],
  [/(?:\b(?:mitarbeit|mitwirkung|unterstützung|begleitung|koordination)\b.{0,65}\b(?:beschaffungs|einkaufs|lieferanten|logistik|supply.chain)[- ]?projekt\w*|\b(?:beschaffungs|einkaufs|lieferanten|logistik)[- ]?projekt\w*.{0,45}\b(?:unterstütz\w*|begleit\w*|koordinier\w*|mitwirk\w*)\b|\b(?:procurement|supply.chain|purchasing|supplier) project (?:support|coordination|tracking)\b|\b(?:mitarbeit|mitwirkung|unterstützung|begleitung|koordination|zuarbeit|zuarbeitung|betreuung)\b.{0,55}\b(?:projekt\w*|vorhaben|initiativen)\b.{0,40}\b(?:beschaffung|einkauf|lieferantenmanagement|procurement)\b|\b(?:beschaffung|einkauf|procurement)\b.{0,45}\b(?:projekte|projektarbeit|vorhaben)\b.{0,40}\b(?:unterstütz\w*|mitwirk\w*|begleit\w*|koordinier\w*)\b)/iu,/\b(?:unterstütz\w*|koordini\w*|organis\w*|begleit\w*|leit\w*|mitwirk\w*|arbeitete mit|arbeitet mit|track\w*|support\w*|coordinat\w*|manag\w*|organized?|plan\w*)\b/iu,/\b(?:(?:beschaffungs|einkaufs|lieferanten|logistik)[- ]?projekt\w*|(?:procurement|purchasing|supplier|supply.chain) project\w*|projekt\w* (?:im|in der|des|für den|für die|rund um den|im bereich) (?:einkauf|beschaffung|beschaffungsbereich))\b/iu],
  [/(?:\b(?:datenaufbereitung|datenanalyse|datenauswertung|analyse und aufbereitung(?: von daten)?|aufbereitung und analyse(?: von daten)?|aufbereitung und auswertung(?: von daten)?|aufbereitung von daten|auswertung von daten|data preparation|operational data analysis|analys\w* of operational data)\b)/iu,/\b(?:aufbereit\w*|auswert\w*|analysier\w*|bereitete\w*|wertete\w*|bereinig\w*|extrahier\w*|plausibilisier\w*|analy\w*|clean\w*|prepar\w*|extract\w*|consolidat\w*|evaluat\w*)\b/iu,/\b(?:daten\w*|(?:auftrags|bestell|liefer|beschaffungs|lieferanten)[- ]?daten|datensätze|csv|raw data|supplier data|order data|procurement data|erp exports?|records?)\b/iu],
  [/(?:auftragsbezogene\w* (?:kundenkommunikation|kundenabstimmung)|(?:kunden|geschäftspartner|handelspartner)(?:kommunikation|abstimmung|kontakt)\w*|\b(?:kommunikation|abstimmung|kontakt|austausch)\b.{0,43}\b(?:kunden|geschäftspartner|handelspartner)\w*|\b(?:customer|business.partner|trade.partner) (?:communication|coordination|liaison|follow.up)\b)/iu,/\b(?:koordinier\w*|abstimm\w*|stimm\w*|kommunizier\w*|kontaktier\w*|informier\w*|klär\w*|betreu\w*|beantwort\w*|coordinat\w*|communicat\w*|contact\w*|inform\w*|respond\w*|answer\w*|liais\w*|resolv\w*|follow\w* up)\b/iu,/\b(?:kund\w*|geschäftspartner\w*|handelspartner\w*|customers?|clients?|business partners?|trade partners?)\b/iu],
 ].map(([nominal,act,obj])=>({nominal,proof:verbObject(act,obj)}));
 // Applied technical-project work needs affirmative actions and scoped
 // objects in both records. A generic calendar or literature mention is
 // not digital planning control or project feasibility work.
 const projectDigitalObject=/(?:digital\w*[^.!?;]{0,45}(?:planung\w*|planungsprozess\w*|planungsschnittstell\w*|projektsteuer\w*|planungssteuer\w*|berechnungsprozess\w*|planungsstand\w*|planning (?:workflow|process|control|coordination|platform)|building model\w*|planning model\w*)|(?:planungsprozess\w*|planungssteuer\w*|projektsteuer\w*|planning workflo\w*)[^.!?;]{0,36}digital\w*|\bBIM(?!\p{L})(?:[- ](?:workflow|modell|koordination|prozess|planung|workflo\w*|modell\w*))?|building information model\w*|digital project controls?)/iu;
 const projectDigitalAct=/\b(?:koordinier\w*|abstimm\w*|stimmt\w*|überwach\w*|überprüf\w*|prüf\w*|mitwirk\w*|unterstütz\w*|monitor\w*|coordinat\w*|oversee\w*|overv\w*|review\w*|validat\w*|reconcil\w*|managed?|leit\w*|verfolg\w*|nachverfolg\w*|track\w*)\b/iu;
 const projectResearchAct=/\b(?:recherchier\w*|recherchen?|untersuch\w*|verglich\w*|vergleich\w*|bewert\w*|auswert\w*|analysier\w*|ermittel\w*|untersuch\w*|research\w*|compar\w*|assess\w*|evaluat\w*|investigat\w*)\b/iu;
 const projectResearchObject=/(?:bau(?:varianten?|alternativen?|optionen?|konzepte?|unterlagen|ablauf\w*|restriktionen|randbedingung\w*|verfahren|phasen|pläne)|(?:technisch\w*|wirtschaftlich\w*|organisatorisch\w*)[^.!?;]{0,42}(?:projektfragen?|projektthemen|machbarkeit|randbedingungen|fragestellungen|recherchen?|grundlag\w*|rahmenbedingung\w*|anforderung\w*)|technisch\w*[^.!?;]{0,72}(?:wirtschaftlich\w*|organisatorisch\w*)[^.!?;]{0,44}(?:fragen|aspekte|sachverhalt\w*|themen\w*)|(?:bau|technik|infrastruktur|instandhaltung|konstruktion|sanierung)[^.!?;]{0,70}(?:optionen?|alternativen?|varianten?|anforderung\w*|machbarkeit|bestandsunterlag\w*|planunterlag\w*|rahmenbedingungen|randbedingungen)|(?:engineering|construction|infrastructure|technical) (?:alternatives?|options?|design proposals?|feasibility|constraints?|specifications?|standards?)|(?:bau|projekt|planung|construction|design|engineering|planning)[^.!?;]{0,22}(?:spezifikation\w*|feasibilit\w*))/iu;
 const projectDutyConcepts=[
  {skill:'Digital planning coordination',act:projectDigitalAct,object:projectDigitalObject},
  {skill:'Applied technical project research',act:projectResearchAct,object:projectResearchObject},
 ];
 const projectDutyProof=(concept,x)=>concept.act.test(x)&&concept.object.test(x)&&!/(?:\b(?:markt|kunden|bewerber|trends?)recherche|learning only|nur beobacht|beobachten lernen|einblicke bekommen|only observing|shadowing|literatur(?:recherche|lesen)|literature review only)\b/iu.test(x);
 const employerActions=[
  verbObject(/\b(?:analys\w*|analyz\w*|abbild\w*|modellier\w*|kartier\w*|strukturier\w*|vereinheitlich\w*|beschreib\w*|optimier\w*|mapping|map\w*|streamlin\w*|standardis\w*|standardiz\w*|assess\w*|refin\w*|improv\w*)\b/,/\b(?:ablauf\w*|abläufe\w*|arbeitsabl\w*|prozess\w*|workflows?|work processes?|operations?|handoffs?|prozessketten?|work sequences?)\b/),
  verbObject(/\b(?:entwirf\w*|entwerf\w*|erstell\w*|zeichn\w*|konstrui\w*|überarbeit\w*|desig\w*|draft\w*|build\w*|assembl\w*|maintain\w*)\b/,/\b(?:bauteil\w*|schaltungen?|schaltplan\w*|schaltpläne|baugrupp\w*|circuit\w*|electrical layouts?|schematic\w*|cad|prototyp\w*)\b/),
  verbObject(/\b(?:test\w*|prüf\w*|pruef\w*|erprob\w*|verifi\w*|validier\w*|validat\w*|measure\w*|[üu]berprüf\w*|pr[üu]f\w*|aufnehm\w*|überwach\w*)\b/,/\b(?:mess\w*|sensor\w*|signal\w*|hardware|baugrupp\w*|bauteil\w*|geräte\w*|equipment|bench tests?|prüfstände|prüfstand\w*|versuch\w*|prüf\w*|qualität\w*|qualitätssicher\w*|funktion\w*|abnahme\w*)\b/),
  verbObject(/\b(?:dokumentier\w*|protokollier\w*|notier\w*|verschriftlich\w*|aufbereit\w*|record\w*|document\w*|log\w*|summariz\w*|zusammenfass\w*|fass\w*|aktualisier\w*|pfleg\w*|prepare\w*)\b/,/\b(?:befund\w*|ergebnis\w*|prüfbericht\w*|prüfunterlag\w*|versuchsunterlag\w*|test (?:results?|records?)|technical findings?|evaluation reports?|technisch\w* (?:unterlag\w*|bericht\w*|arbeitsschritt\w*|antwort\w*)|anleitung\w*|prüfnachweis\w*|work instructions?|prüfschritt\w*)\b/),
  verbObject(/\b(?:verfolg\w*|koordinier\w*|abstimm\w*|organis\w*|nachhalt\w*|nachverfolg\w*|plan\w*|verwalte\w*|track\w*|coordinat\w*|scheduling|maintain\w*|monitor\w*)\b/,/\b(?:arbeitspakete?\w*|teilaufgaben?|termine?n?|meilenstein\w*|zeitpläne|zeitplan\w*|projektstände|fortschritt\w*|projektschritt\w*|deliverabl\w*|mileston\w*|action items?|schedules?|project progress)\b/),
  verbObject(/\b(?:erfass\w*|auswert\w*|analys\w*|aufbereit\w*|sammel\w*|übertrag\w*|consolidat\w*|compil\w*|chart\w*|extract\w*|record\w*|log\w*|captur\w*|collect\w*|strukturier\w*)\b/,/\b(?:messwert\w*|messreih\w*|prüfdaten|versuchsdaten|störungsdaten|kennziffer\w*|mess\w* daten|produktionskennzah\w*|leistungskennzahl\w*|operating figures|test data|process metrics|operation logs?|measurements?)\b/)
 ];
 const patternedTerms=[
  /\b(?:arbeitsprozesse|prozessaufnahme|ablaufaufnahme|prozessdarstellung|optimierungspotenzial\w*|schnittstellenanalyse|prozessmodell\w*|wertstromanalys\w*|schwachstellenanalys\w*|standardisier\w* arbeits\w*|flussdiagramm\w*|operational procedures?|swimlanes?|current.state (?:diagrams?|flows?)|map (?:how )?work (?:moves|flows)|prozess\w* (?:evaluier\w*|nachvollzieh\w*|beschreib\w*)|verbesserungsmaßnahm\w*|standardisierung von abläuf\w*|kvp.maßnahm\w*|arbeitsabl\w* erfass\w*|schnittstellen im (?:prozess|ablauf))\b/iu,
  /\b(?:technische\w* (?:entwürfe|komponent\w*)|stücklisten?|stuecklisten?|baugrupp\w* (?:ändern|anpass\w*|entw\w*)|bauteil\w* (?:ausleg\w*|einbau|montier\w*)|stromlaufpl\w*|wire harness\w*|circuit layouts?|component lists?|bill of materials|solid modelling|mechanical assemblies)\b/iu,
  /\b(?:messreih\w*|prüfserien|vergleichsmess\w*|reproduzierbar\w* (?:tests?|prüf\w*)|prüfung von (?:proben|komponenten|systemen)|serienversuch\w*|versuchsaufbau|tests? (?:of sample|on sample)|characteri[sz]ation of (?:components?|samples?)|functional (?:checks?|verification)|diagnos\w* (?:signals?|test equipment)|teststand\w*|komponent\w* prüfen|messmittel\w*)\b/iu,
  /\b(?:technisch\w* nachweis\w*|prüfergebnis\w* (?:festhalt\w*|dokumentier\w*|auswert\w*)|versuchsdokumentation|nachweisführung|prüfdokumentation|ergebnisprotokoll\w*|arbeitsstand dokumentier\w*|prüfverfahr\w* schriftlich|technisch\w* leitfaden|lab notebooks?|engineering summaries|document (?:lab|bench|trial) results|bench notes?|verification reports?|technical procedures?)\b/iu,
  /\b(?:projektfortschritt|übergabetermin\w*|terminabstimmung|terminübersicht\w*|terminverfolgung|arbeitsauftrag\w* (?:koordinier\w*|verfolg\w*)|maßnahm\w* (?:nachhalt\w*|koordini\w*|verfolg\w*)|projektbeteiligt\w* (?:koordinier\w*|abstimm\w*)|listen? (?:offener |mit )?aufgaben|project trackers?|maintain(?:ing)? an action log|delivery timelines?|schedule updates?|milestones?|handover dates?|priorisier\w* von arbeitspaket\w*|statusbericht\w* (?:über|zu) projekt\w*|projektstatus\w*|maßnahmenverfolgung|offene punkte\w* nachhalten)\b/iu,
  /\b(?:datens[aä]tz\w* (?:auswert\w*|aufbereit\w*|pfleg\w*)|statistisch\w* auswert\w*|kennzahlenermittlung|kennzahlenbericht\w*|messwert\w* (?:aufbereit\w*|ausles\w*|aufnehm\w*|übertrag\w*)|datengrundlag\w*|messreih\w* auswert\w*|bereinigen von daten|data (?:logs?|logging|cleanup|preparation)|analys\w* of (?:measurements|production records)|records? of (?:output|readings)|trend sheets?|monitor(?:ing)? operating figures|aufbereitung von (?:produktions|prüf|mess)\w*|aufbereitung (?:technischer|betrieblicher) daten|datenanalysen für (?:produktion|fertigung|prüfstand))\b/iu
 ];
 const nonCandidateDuty=/\b(?:we (?:specialize|specialise|offer|teach)|our (?:company|clients|customers) (?:do|work|use|rely)|you(?:'ll| will) (?:observe|shadow|learn about)|opportunity to (?:observe|learn about)|lernst du kennen|du erhältst einblicke|schul\w* (?:angebot|in))\b/iu;
 const advertDuty=(t,i,line,explicitDuty=false)=>positiveAssignmentParts(line).find(part=>!nonCandidateDuty.test(part)&&!isLearning(part,true)&&!qualificationSentence.test(part)&&(t.ad.test(part)||(employerActions[i].test(part)||patternedTerms[i].test(part))&&(explicitDuty||candidateAction(part)||dutyStart.test(part)||/\b(?:you|deine?|du|mitarbeit|mitwirkung|erfassung|koordination|prüfung|auswertung|nachverfolgung|pflege|erstellung|aufbereitung|zur unterstützung|unterstützung|hilfe)\b/iu.test(part))));
 const excludedDomain=/\b(?:hr|recruit\w*|payroll|sales|marketing|customer support|enterprise architecture|bookkeep\w*|front desk|retail|verkauf|personalwesen|entgeltabrechnung|buchhaltung|vertrieb)\b/i;
 const coreTitle=/\b(?:student|werkstud\w*|aushilfe|hilfskraft|intern|placement|co.op)\b/i.test(job.title);
 const dutyStart=/^(?:assist|coordinate|create|document|develop|help|maintain|prepare|support|test|track|unterstütz\w*|erstell\w*|bearbeit\w*|pfleg\w*|entwickel\w*|dokumentier\w*|mitwirk\w*|unterstützung|mitarbeit|erstellung|pflege|vorbereitung|durchführung|dokumentation|visualisieren|erfassen|messen|prüfen|verfolgen|erarbeiten)\b/iu;
 // Keep the non-student parser path identical to v13 so adjacent scope
 // evidence, including genuine unbulleted continuation, remains intact.
 const dutyBits=studentPosting?postingBits(job,true):bits;
 const duties=dutyBits.filter(x=>!x.optional&&!isLearning(x.line,studentPosting)&&!qualificationSentence.test(x.assignedWork)&&(x.duty||!x.mandatory&&x.context!=='qual'&&(dutyStart.test(x.assignedWork)||dutyConcepts.some((t,i)=>advertDuty(t,i,x.assignedWork))))&&!/\b(?:company overview|we are a|our team is responsible for|you will learn about|benefits)\b/i.test(x.line));
 const usedEvidence=new Set(),legacyDutyMatches=dutyConcepts.flatMap((t,i)=>{const ad=duties.map(q=>advertDuty(t,i,q.assignedWork,q.duty)).find(Boolean),pool=[...ctx.actions,...ctx.projects].filter(x=>t.cv.test(x)&&!/\b(?:did not|no (?:experience|exposure))\b/i.test(x)),cv=pool.find(x=>!usedEvidence.has(x))||pool[0];if(!ad||!cv)return [];usedEvidence.add(cv);return [{skill:'Engineering duty '+(i+1),cv,ad}];});
 const operationsMatches=[];let supplyDominant=false,supplyScope=false;
 if(studentPosting){
   const advertised=postingBits(job,true).filter(x=>!x.optional&&x.duty&&!isLearning(x.line,true)&&!qualificationSentence.test(x.assignedWork)).flatMap(x=>positiveAssignmentParts(x.assignedWork)).filter(x=>!nonCandidateDuty.test(x));
   const ads=[...new Set(advertised.map(flat))].filter(x=>!/\b(?:einblick\w* (?:in|zur|zum)|kennenlernen|hospitier\w*|beobacht\w*|shadow\w*|observ\w+|be trained|learn about)\b/iu.test(x));
   const adsBy=supplyDutyConcepts.map(({nominal,proof})=>ads.filter(x=>nominal.test(x)||proof.test(x)));
   // Generic report/admin text cannot bootstrap this family: it needs at
   // least two substantively different posted supply duties in distinct clauses.
   const anchored=[0,1,2,4,5].map(i=>adsBy[i]);
   const anchoredScope=anchored.some((a,i)=>a.some(x=>anchored.slice(i+1).some(b=>b.some(y=>tenureKey(x)!==tenureKey(y)))));
   // Business-facing communication can establish a second logistics duty
   // only with independently posted order/dispatch work (not admin alone).
   const fulfillmentScope=[...adsBy[0],...adsBy[1]].some(a=>adsBy[7].some(b=>tenureKey(a)!==tenureKey(b)))&&ads.some(z=>/\b(?:erp|sap|auftragsabwicklung|order processing|fulfillment|fulfilment|versand|lieferstatus)\b/iu.test(z));
   supplyScope=anchoredScope||fulfillmentScope;
   if(supplyScope){
    const assignedSupply=new Set(adsBy.flat().map(tenureKey));
    supplyDominant=assignedSupply.size>=3&&assignedSupply.size*2>=ads.length;
    const alreadyAd=new Set(legacyDutyMatches.map(x=>tenureKey(x.ad))),alreadyCv=new Set(legacyDutyMatches.map(x=>tenureKey(x.cv)));
    const datedRows=ctx.work.flatMap(w=>w.actions).map(row=>({row,bits:affirmativeTenureParts(row).filter(x=>!nonCandidateDuty.test(x)&&positiveAssignmentParts(x).length)}));
    const options=adsBy.map((ad,i)=>({i,ad,cv:datedRows.filter(x=>x.bits.some(b=>supplyDutyConcepts[i].proof.test(b)&&(i!==7||/\b(?:auftr\w*|bestell\w*|liefer\w*|versand\w*|order\w*|shipment\w*|deliver\w*)\b/iu.test(b)))).map(x=>x.row)})).sort((a,b)=>a.ad.length*a.cv.length-b.ad.length*b.cv.length);
    // Match only distinct concepts, distinct assigned clauses and distinct
    // original dated work statements; a repeated task is not a second proof.
    for(const {i,ad,cv} of options){const a=ad.find(x=>!alreadyAd.has(tenureKey(x))),c=cv.find(x=>!alreadyCv.has(tenureKey(x)));if(a&&c){alreadyAd.add(tenureKey(a));alreadyCv.add(tenureKey(c));operationsMatches.push({skill:['Order administration','Delivery exception handling','Supplier coordination','Operations reporting','ERP master-data upkeep','Procurement project support','Operations data preparation','Fulfillment communications'][i],cv:c,ad:a});}}
   }
 }
 const projectOpsMatches=[];let projectOpsDutiesSeen=false;
 if(studentPosting&&!excludedDomain.test(job.title)){
  const assigned=postingBits(job,true).filter(x=>!x.optional&&x.context!=='qual'&&!isLearning(x.line,true)&&!qualificationSentence.test(x.assignedWork)).flatMap(x=>positiveAssignmentParts(x.assignedWork).map(clause=>({clause,duty:x.duty}))).filter(x=>!nonCandidateDuty.test(x.clause));
  const usedAd=new Set([...legacyDutyMatches,...operationsMatches].map(x=>tenureKey(x.ad))),usedCV=new Set([...legacyDutyMatches,...operationsMatches].map(x=>tenureKey(x.cv)));
  const dated=ctx.work.flatMap(w=>w.actions).map(row=>({row,bits:affirmativeTenureParts(row,2).filter(x=>positiveAssignmentParts(x).length)}));
  const clearAssignment=/\b(?:du|dein\w*|you|mitwirkung|mitarbeit|unterstützung|koordination|abstimmung|begleitung|überwachung|recherch\w*|auswertung|koordinier\w*|unterstütz\w*|überwach\w*)\b/iu;
  const options=projectDutyConcepts.map(concept=>({concept,ads:assigned.filter(x=>(x.duty||clearAssignment.test(x.clause))&&projectDutyProof(concept,x.clause)),cv:dated.filter(z=>z.bits.some(b=>projectDutyProof(concept,b)))})).sort((a,b)=>a.ads.length*a.cv.length-b.ads.length*b.cv.length);
  projectOpsDutiesSeen=options.some(x=>x.ads.length);
  for(const {concept,ads,cv} of options){ const ad=ads.find(x=>!usedAd.has(tenureKey(x.clause))), cand=cv.find(x=>!usedCV.has(tenureKey(x.row)));if(ad&&cand){usedAd.add(tenureKey(ad.clause));usedCV.add(tenureKey(cand.row));projectOpsMatches.push({skill:concept.skill,cv:cand.row,ad:ad.clause});}}
 }
 const dutyMatches=[...legacyDutyMatches,...operationsMatches,...projectOpsMatches];
 const hasTechnicalDuty=projectOpsDutiesSeen||operationsMatches.length>=2||duties.some(x=>dutyConcepts.some((t,i)=>i!==4&&advertDuty(t,i,x.assignedWork,x.duty)));
 const processMapped=(studentPosting&&hasTechnicalDuty&&!excludedDomain.test(job.title));
 const recovered=studentPosting&&hasTechnicalDuty&&!roleMap.process.title.test(job.title)&&!rows.some(([id,d])=>id!=='process'&&d.title.test(job.title))&&!excludedDomain.test(job.title)?new Set(['process']):new Set();
 const raw=rows.filter(([id,d])=>d.title.test(job.title)||recovered.has(id)).map(([id,d])=>{
   const v=ctx.primary.find(([k])=>id===k)?.[1]||0;
   const buckets=d.proof.flatMap((p,i)=>{const statement=[...ctx.actions,...ctx.projects].find(t=>p.test(t)&&!/\b(?:did not|no experience|not responsible for|no exposure to|ohne erfahrung)\b/i.test(t));const ad=(recovered.has(id)?duties:bits).find(b=>!b.optional&&p.test(b.line))?.line;return statement&&ad?[{skill:`${({financialCrime:'Financial crime',cloudData:'Cloud and data',success:'Customer success'})[id]||id} evidence ${i+1}`,cv:statement,ad}]:[]});
   // A supply-classified student title can use the same verified operational
   // pairs as a process-classified title. Do not create a second vote from
   // the paired CV statement or ad clause, or transfer generic engineering.
   const paired=id==='process'&&processMapped?dutyMatches:id==='supply'&&studentPosting&&supplyScope?operationsMatches:[];
   const selected=paired.length?[...paired,...buckets.filter(x=>!paired.some(t=>tenureKey(t.cv)===tenureKey(x.cv)||tenureKey(t.ad)===tenureKey(x.ad)))]:buckets;
   return {id,v,buckets:selected,d,score:selected.length*2+v};
 }).sort((a,b)=>b.score-a.score);
 const best=raw[0]; const unknownFamily=!raw.length;
 const supplyPairFloor=operationsMatches.length>=2&&new Set(operationsMatches.map(x=>tenureKey(x.cv))).size>=2&&new Set(operationsMatches.map(x=>tenureKey(x.ad))).size>=2;
 const occupationProof=Boolean(best&&best.v>=4&&best.buckets.length>=2&&(!(best.id==='process'&&studentPosting)||hasTechnicalDuty&&dutyMatches.length>=2&&(!supplyDominant||operationsMatches.length>=1)&&new Set(dutyMatches.map(x=>x.cv)).size>=2)&&(!(best.id==='supply'&&studentPosting&&supplyScope)||supplyPairFloor));
 const technicalField=/\b(?:engineering|industrial operations|manufacturing|automation|mechatronic\w*|electronic\w*|electrical|mechanical|engineering laboratory|lab operations|materials science|technical quali\w*|test laborator\w*|technical (?:projects?|operations?|product\w*|team|department)|technik|technisch\w* (?:projekt\w*|betrie\w*|produkt\w*|team|abteilung)|entwicklungslabor|prüflabor|produktionstechnik|fertigungstechnik|ingenieur\w*|maschinenbau|elektrotechnik|mechatronik|automatisierungstechnik|verfahrenstechnik|qualitätssicherung)\b/iu;
 const technicalDepartment=[job.department,job.team,job.function,job.jobFamily].flatMap(v=>typeof v==='string'?[v]:Array.isArray(v)?v.filter(z=>typeof z==='string'):[]).some(v=>technicalField.test(v)&&!excludedDomain.test(v));
 // A required field of study is an employer signal even when the source uses
 // degree suffixes, an education label, or a nominal list instead of a verb.
 const studyCue=/(?:studier\w*|studium|studien\w*|studierend\w*|immatrikul\w*|bachelor|b\.?sc\.?|b\.?eng\.?|master|m\.?sc\.?|m\.?eng\.?|matrikul\w*|étud\w*|dipl[ôo]m\w*|formation|student|education|degree|undergraduate|university course|college (?:major|program)|current (?:major|progr[ae]m)|academic background|major in)/iu;
 const fieldOfStudy=/(?:[\p{L}-]*ingenieur[\p{L}-]*|elektro[\p{L}-]*techn[\p{L}-]*|maschinenbau[\p{L}-]*|informatik[\p{L}-]*|mechatronik[\p{L}-]*|mathematik[\p{L}-]*|physik[\p{L}-]*|material[\p{L}-]*wissensch[\p{L}-]*|verfahrenstech[\p{L}-]*|automation|robotics|robotik|naturwissenschaft[\p{L}-]*|technik[\p{L}-]*|[\p{L}-]+stechnik|information technology|computer science|engineering|data science|computer systems|applied sciences|industrial (?:operations|design|technology)|manufacturing technology|electronics|electrical|physics|mathematics|materials science|g[ée]nie (?:industriel|[ée]lectrique|m[ée]canique|civil)|informatique|[ée]lectronique|m[ée]catronique|sciences (?:appliqu[ée]es|de l.ing[ée]nieur))/iu;
 const educationHeading=/^(?:education(?: and training)?|academic background|field of study|study field|degree program|studium|studienrichtung|studienfach|studiengang|fachrichtung|hochschulbildung|fachlicher hintergrund|ausbildung|formation|domaine d.études|cursus)\s*[:：]/iu;
 const notStudyEvidence=/\b(?:optional|not (?:essential|required)|including training|our degrees|learn about|university (?:partner|partnership)|training provided|schulungsangebot|kein muss|nicht erforderlich|lernangebot|wir bieten|du lernst|wechsel willkommen|tous les cursus)\b/iu;
 const recognisableStudy=line=>fieldOfStudy.test(line)&&(studyCue.test(line)||educationHeading.test(line))&&!notStudyEvidence.test(line);
 const fieldRequirement=bits.some((x,i)=>{if(x.optional||nonCandidateDuty.test(x.line))return false;if(recognisableStudy(x.line)&&(x.mandatory||educationHeading.test(x.line)||!x.duty&&/\b(?:du|you|your|required|profil|immatrikuliert|enrolled|current|laufend|laufendes|aktuell|fortgeschritten|semester)\w*\b/iu.test(x.line)))return true;
 const y=bits[i+1];return Boolean(y&&!y.optional&&!x.duty&&!y.duty&&(x.mandatory||educationHeading.test(x.line))&&(studyCue.test(x.line)||educationHeading.test(x.line))&&x.line.length<=95&&fieldOfStudy.test(y.line)&&y.line.length<=160&&!notStudyEvidence.test(x.line+' '+y.line)&&!nonCandidateDuty.test(y.line));});
 const fieldAssignment=bits.some(x=>!x.optional&&technicalField.test(x.line)&&/\b(?:join|work in|work within|support|placement in|posted in|part of|im bereich|in der abteilung|in unserem|zu unserem|mitarbeit|unterstütz\w*)\b/iu.test(x.line)&&!nonCandidateDuty.test(x.line));
 const engineeringCv=(ctx.primary[0]?.[0]==='process'&&ctx.primary[0][1]>=4)||technicalField.test(ctx.educationText||'')&&ctx.actions.length>=2&&ctx.primary.some(([k,v])=>k==='process'&&v>=4);
 const incompleteStudentDuty=!occupationProof&&!dutyMatches.length&&studentPosting&&ctx.enrolled&&engineeringCv&&!excludedDomain.test(job.title)&&(technicalField.test(job.title)||technicalDepartment||fieldRequirement||fieldAssignment);
 if(!occupationProof){
  if(incompleteStudentDuty)reviews.push({code:'unverified-duties',quote:L('This local student listing points to a technical field, but the posting did not give enough recognisable job duties to establish a match. Check the original job responsibilities.','Diese studentische Stelle zeigt in eine technische Richtung, aber die Anzeige nennt zu wenige erkennbare Aufgaben für einen Abgleich. Prüfe die Aufgaben in der Originalanzeige.')});
  else {
   if(studentPosting&&hasTechnicalDuty&&!excludedDomain.test(job.title)&&(ctx.primary[0]?.[0]==='process'||dutyMatches.length))return {state:'review',job,gate:'occupation-evidence',showSourceLink:true,reasons:[{code:ctx.enrolled?'role-evidence':'enrolment',quote:ctx.enrolled?L('The checker found technical student duties but could not verify enough matches in the CV’s work or projects.','Der Abgleich fand technische studentische Aufgaben, konnte aber nicht genug Übereinstimmungen in deinem Lebenslauf bestätigen.'):L('Current enrollment could not be confirmed from the CV.','Die aktuelle Immatrikulation ließ sich aus dem Lebenslauf nicht bestätigen.')}]};
   const cvFam=(ctx.primary||[]).slice(0,2).map(x=>x[0]);
   const wordSet=x=>new Set(String(x||'').toLowerCase().split(/[^a-zäöüß0-9+#.]+/).filter(w=>w.length>3));
   const jobWords=wordSet(job.title);const titleHit=(ctx.work||[]).some(w=>[...wordSet(w.title)].some(x=>jobWords.has(x)));
   const baseLen=(base?.matched?.length||0);
   const covTotal=Number(base?.coverage?.total)||0;
   const covRatio=covTotal?baseLen/covTotal:0;
   const strongEvidence=baseLen>=3||(baseLen>=2&&covRatio>=0.5);
   const famHit=cvFam.length&&(raw.some(r=>cvFam.includes(r.id))||titleHit);
   if(strongEvidence&&(unknownFamily||famHit))return {state:'review',job,reasons:[{code:'partial-evidence',quote:L(`Your CV covers ${baseLen} of the ${covTotal||baseLen} requirements this ad lists. Read the duties before applying.`,`Dein Lebenslauf deckt ${baseLen} von ${covTotal||baseLen} Anforderungen dieser Anzeige ab. Lies die Aufgaben, bevor du dich bewirbst.`)}]};
   {
    // Nothing above could prove the occupation, but the user asked to see why, not a silent zero.
    // Rank the closest listings by how much of the ad the CV actually evidences.
    const cvBlob=String([(ctx.work||[]).map(w=>w.title).join(' '),ctx.educationText||'',(ctx.actions||[]).join(' ')].join(' ')).toLowerCase();
    const titleOverlap=[...wordSet(job.title)].filter(w=>cvBlob.includes(w)).length;
    const covN=Number(base?.coverage?.matched)||0, covT=Number(base?.coverage?.total)||0;
    // Absolute overlap matters more than ratio: a one-line ad must not outrank a 4-of-8 real overlap.
    const nearScore=(base?.matched?.length||0)*10+(covT>=3?(covN/covT)*10:(covT?covN/covT*2:0))+titleOverlap*2;
    const gapList=(base?.gaps||[]).map(g=>String(g&&g.skill||g||'')).filter(Boolean).slice(0,3);
    // A near miss still has to be plausibly the user's field: drop engineering ads for a non-technical CV,
    // and drop listings that share nothing but one generic word.
    const techTitle=technicalField.test(job.title)||/\b(?:engineer|engineering|scientist|developer|architect|devops|sre|machine learning)\b/i.test(job.title);
    const cvTechnical=Boolean(ctx.primary[0]&&ctx.primary[0][0]==='process');
    if((techTitle&&!cvTechnical)||((base?.matched?.length||0)<2&&!titleOverlap))return {state:'ignore',job,gate:'occupation-evidence'};
    const gapPhrase=gapList.length?L(` It also asks for ${gapList.join(', ')}.`,` Zusätzlich verlangt sie ${gapList.join(', ')}.`):'';
    const quote=base?.matched?.length
      ? (covT<=1?L(`The only requirement term this ad lists appears in your CV.${gapPhrase}`,`Der einzige Anforderungsbegriff dieser Anzeige steht in deinem Lebenslauf.${gapPhrase}`)
        :L(`${covN} of ${covT} requirement terms in this ad appear in your CV.${gapPhrase}`,`${covN} von ${covT} Anforderungsbegriffen dieser Anzeige stehen in deinem Lebenslauf.${gapPhrase}`))
      : L(`No requirement in this ad matches your CV yet${titleOverlap?' beyond the job title':''}. It is listed only because the role is open in this market.`,`Noch keine Anforderung dieser Anzeige passt zu deinem Lebenslauf${titleOverlap?' außer dem Berufstitel':''}. Sie erscheint nur, weil die Stelle in diesem Markt offen ist.`);
    return {state:'review',job,gate:'near-miss',nearScore,reasons:[{code:'near-miss',quote}]};
   }
   return {state:'review',job,reasons:[{code:'role-evidence',quote:L('This job family has not been confidently mapped. Review its duties before applying.','Diese Tätigkeitsfamilie ließ sich nicht sicher zuordnen. Prüfe die Aufgaben, bevor du dich bewirbst.')}]};
  }
 }
 if(stage==='exec'&&!ctx.leadership)return {state:'review',job,reasons:[{code:'level',quote:L('This role asks for department or executive leadership, beyond the scope evidenced in the CV.','Diese Stelle verlangt Abteilungs- oder Geschäftsleitung, mehr als dein Lebenslauf belegt.')}]};
 if(stage==='lead'&&!["lead","exec"].includes(ctx.stage))return {state:'review',job,reasons:[{code:'level',quote:L('Staff, principal or team-level responsibility is not established by the CV.','Personal- oder Teamverantwortung auf dieser Ebene belegt dein Lebenslauf nicht.')}]};
 if((stage==='student'||requiredEnrollment)&&!ctx.enrolled)hardChecks.push({code:'enrolment',quote:'Current enrollment could not be confirmed from the CV.'});
 if(ctx.prefersStudent&&!['student','intern'].includes(stage))return {state:'ignore',job,gate:'candidate-student-scope'};
 if(stage==='intern'&&ctx.stage!=='intern'&&!ctx.prefersStudent&&!ctx.enrolled&&ctx.work.length>1)return {state:'ignore',job};
 if(ctx.maxHours&&['student','intern'].includes(stage)){
  const obligations=hoursForForm(bits,stage);
  const own=obligations.filter(x=>x.scoped);
  const clash=(own.length?own:obligations).find(x=>x.min>ctx.maxHours);
  if(clash)hardChecks.push({code:'hours',quote:clash.quote});
 }
 if(studentPosting&&ctx.enrolled){
  const advancedStudy=bits.find(x=>x.mandatory&&!x.optional&&/\b(?:fortgeschritten\w* studium|advanced stage of (?:your |a )?(?:degree|studies)|(?:at least|mindestens) (?:im |in (?:your |the )?)?(?:third|fourth|fifth|sechsten?|dritten?|vierten?|fünften?|[3-9]\.?) (?:semester|year))\b/iu.test(x.line));
  const namedProgress=/(?:\b(?:semester|fachsemester|year)\s*[3-9]\b|\b(?:[3-9](?:\.|rd|th)|third|fourth|fifth|final|dritten?|vierten?|fünften?) (?:year|semester|fachsemester)\b|\b(?:advanced stage|fortgeschritten\w*|graduation expected in less than (?:a year|12 months))\b)/iu;
  if(advancedStudy&&!namedProgress.test(ctx.educationText||''))reviews.push({code:'qualification-scope',quote:advancedStudy.line});
  const tooling=/\b(?:power bi|tableau|solidworks|autocad|sap|intune|entra id|windchill)\b/iu;
  const eagerness=/\b(?:or (?:strong |clear |demonstrated )?(?:willingness|motivation|readiness) to (?:learn|train|build (?:your )?skills)|oder (?:große |hohe |glaubhafte )?(?:motivation|bereitschaft)[^.!?;]{0,45}(?:ein(?:zu)?arbeit\w*|lern\w*|anzu?eign\w*|aneign\w*))\b/iu;
  const alternativeRequirements=bits.flatMap(x=>x.optionalSection?[]:x.line.split(/\s*;\s*|(?<=[.!?])\s+|\s+[,–-]\s+(?=(?:optional|preferably|ideally|wünschenswert|von vorteil))/iu).filter(l=>tooling.test(l)&&eagerness.test(l)&&!opt.test(l)&&(x.mandatory||/\b(?:must|required|you have|you bring|we expect|du (?:bringst|hast|verfügst)|voraussetzung)\b/iu.test(l))));
  for(const requirement of alternativeRequirements){
   const tool=tooling.exec(requirement)?.[0];if(!tool)continue;
   const expressed=ctx.intakeNotes?.some(l=>l.toLowerCase().includes(tool.toLowerCase())&&/\b(?:willing to learn|motivated to learn|motivation|ein(?:zu)?arbeit\w*|erlernen|interested in learning)\b/iu.test(l)&&!/\b(?:not willing|unwilling|no interest|keine motivation|nicht bereit)\b/iu.test(l));
   const practiced=[...ctx.actions,...ctx.projects].some(l=>l.toLowerCase().includes(tool.toLowerCase())&&!/\b(?:did not|without|no experience|keine erfahrung|not yet|plan to learn|want to learn)\b/iu.test(l));
   if(!expressed&&!practiced)reviews.push({code:'qualification-scope',quote:requirement});
  }
  const endpointContexts=[
   /\b(?:endpoint (?:management|deployment|provisioning)|windows (?:endpoint|client|geräte|endgerät|device|imaging|workstation)|[a-z]+.endgeräte (?:bereitstell|konfigurier)|endgerätebereitstellung|workstation provisioning|gerätebereitstellung|managed devices?|client imaging|intune|autopilot|jamf|mdm|endpoint configuration)\w*\b/iu,
   /\b(?:it asset(?:s| management| inventory)?|it.am|comput(er|ing) (?:inventory|assets)|asset.{0,4}(?:lizenz|register|daten)|geräteinventar|lizenzverwaltung|inventar\w* von (?:endgeräten|notebooks)|laptop (?:asset |device )?inventor\w*|hardware asset register|inventory of (?:company )?(?:endpoints|laptops|workstations))\b/iu,
   /\b(?:it (?:help.?desk|service.?desk|serviceanfrag\w*|support tickets?|ticketing)|help.?desk tickets?|service desk tickets?|service requests? in (?:service ?now|jira)|endpoint support|end.user support|it.ticket\w*|workplace support|ente?ra id)\b/iu
  ];
  const endpointTitle=/\b(?:it workplace|workplace it|endpoint (?:management|operations?|support|deployment)|desktop (?:support|deployment)|it service.?desk|it arbeitsplatz|it.arbeitsplatz)\b/iu;
  const endpointWork=duties.filter(q=>endpointContexts.some(re=>re.test(q.line)));
  const endpointDomain=endpointTitle.test(job.title)||endpointWork.length>=2&&endpointContexts.filter(re=>endpointWork.some(x=>re.test(x.line))).length>=2;
  if(endpointDomain){const proof=[...ctx.actions,...ctx.projects].filter(l=>endpointContexts.some(re=>re.test(l))&&!/\b(?:no experience|not involved|did not|keine erfahrung|plan(?:ning)? to learn)\b/iu.test(l));const categories=endpointContexts.filter(re=>proof.some(l=>re.test(l)));if(categories.length<2||new Set(proof).size<2)reviews.push({code:'qualification-scope',quote:'Core duties include workplace IT or endpoint operations. The CV does not show two concrete examples in the role’s work, such as device deployment, IT asset management or service desk support.'});}

  const specialist=bits.find(x=>!x.optional&&x.mandatory&&/\b(?:schwerpunkt (?:bau|architektur)|bautechnisch\w* grundlagen|construction engineering fundamentals|must know construction methods|must have experience (?:on|with) (?:active )?construction sites|site safety certification)\b/iu.test(x.line));
  const builtEnvironment=/\b(?:bauingenieur\w*|bautechnik|hochbau|architektur|architecture|construction (?:engineering|methods?|site management)|schwerpunkt bau|civil engineering|baustellen\w*|bauprojekt\w*)\b/iu;
  if(specialist&&!ctx.work.some(w=>builtEnvironment.test(w.title))&&![...ctx.actions,...ctx.projects].some(x=>builtEnvironment.test(x))&&!builtEnvironment.test(ctx.educationText||''))reviews.push({code:'qualification-scope',quote:specialist.line});
 }
 if((stage==='senior'||stage==='mid'&&ctx.graduate&&ctx.primary[0]?.[0]!==best?.id)&&['intern','student','graduate'].includes(ctx.stage))reviews.push({code:'level',quote:'Senior ownership is a stretch from the work shown.'});
 const needed=best&&occupationProof?yearNeeds(job,bits,stage):[];
 const trackThresholds=new Map();for(const x of needed.filter(x=>!x.equivalent)){const k=x.manage?'management':x.nested?'nested:'+(x.branches.length?x.branches.map(y=>y.at(-1).source).join('|'):x.tracks.map(y=>y[0]).join('|')||x.unrecognized||'unclear'):x.tracks.map(y=>y[0]).join('|')||x.unrecognized||'overall';if(!trackThresholds.has(k))trackThresholds.set(k,new Set());trackThresholds.get(k).add(x.min);}
 if([...trackThresholds.values()].some(x=>x.size>1)&&!needed.some(x=>/\b(?:mid.level|intermediate)\b/i.test(x.quote)&&bits.some(y=>/\b(?:senior|staff|principal)\b/i.test(y.line)&&new RegExp(yearsRx.source,'iu').test(y.line))))reviews.push({code:'years-conflict',quote:'The posting lists differing experience thresholds. Review the original posting and which threshold applies.'});
 for(const n of needed){const relevant=ctx.work.filter(w=>!/(?:capstone|university lab|class project)/i.test(w.title)&&(!n.professional||!['student','intern'].includes(chooseStage(w.title))&&!/\b(?:student|volunteer|class|academic only)\b/i.test(w.title))&&(best.d.title.test(w.title)||best.d.proof.filter(rx=>w.actions.some(l=>rx.test(l))).length>=2));
  const scoping=n.tracks||[];
  const meets=datedSpecialtyProof;
  const literal=n.unrecognized?new RegExp('\\b'+n.unrecognized.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b','i'):null;
  const genericCompliance=!n.nested&&!n.manage&&!n.branches.length&&!n.tracks.length&&best.id==='financialCrime'&&/^(?:regulatory |general )?compliance$/iu.test(n.unrecognized);
  const dated=relevant.filter(w=>!n.scopeUnresolved&&(!n.branches.length||n.branches.some(branch=>branch.some(re=>meets(w,re))))&&(!literal||meets(w,literal)||genericCompliance&&generalComplianceProof(w))&&(!n.manage||['exec','lead'].includes(chooseStage(w.title))||w.actions.some(l=>/\bdirect reports|line.management\b/i.test(l)&&!/\b(no|not|without)\b/i.test(l)))&&(!scoping.length||(n.trackAny?scoping.some(([,_,re])=>meets(w,re)):scoping.every(([,_,re])=>meets(w,re)))));
  const months=combinedRanges(dated);
  if(months<n.min*12)reviews.push({code:'years',quote:n.quote});
 }
 const mustLang=langRequirement(bits,ctx);hardChecks.push(...mustLang);
 const strongClaim=/\b(?:run|own|owned|ownership|lead|led|managed|built|design\w*|deploy\w*|operat\w*|hands.on|experience|proficiency|owned end.to.end|execut\w*)\b/i;
 const checks=[
  {ad:/\b(?:production|commercial|live|mission.critical)\s+(?:backend|systems?|services?|software|platform\w*|pipelines?|deploy\w*|environments?|digital products?|industrial controls?)\b/i, proof:/\b(?:production|commercial|operated|on.call|deployed|shipped|live systems?)\b/i},
  {ad:/\b(?:direct reports|line management|hiring and performance|team of (?:\d+|several)|managing engineers|managing a team)\b/i, proof:/\b(?:direct reports|line management|hired and|supervised a team|managed a team)\b/i},
  {ad:/\b(?:quota carrying|quota.carrying|closed.won revenue|book of business|owned renewals)\b/i, proof:/\b(?:quota|closed.won|book of business|owned renewals|owned the renewal forecast)\b/i},
  {ad:/\b(?:p\s*&\s*l|profit and loss)\b/i, proof:/\b(?:p\s*&\s*l|profit and loss)\b/i},
  {ad:/\b(?:department budget|portfolio budget)\b/i, proof:/\b(?:department budget|portfolio budget)\b/i},
  {ad:/\b(?:regulatory submissions?|submitted filings|signed (?:regulatory|statutory)|audit sign.off)\b/i,proof:/\b(?:submitted|signed|authori[sz]ed)\b.{0,45}\b(?:regulatory|statutory|filing|audit|submission)\b/i},
 ];
 const mandatoryScoped=bits.filter(x=>!x.optional&&(x.mandatory||x.duty&&/\b(?:will be accountable|you will own|own end.to.end|sole ownership|primary responsibility)\b/i.test(x.line))&&strongClaim.test(x.line)&&/\b(?:must|required|essential|mandatory|proven|demonstrable|hands.on|track record|strong|experience|will be accountable|will own|own end.to.end|sole ownership|primary responsibility)\b/i.test(x.line));
 const hasProof=(re)=>ctx.actions.some(x=>{if(/\b(?:did not|no (?:experience|ownership|direct reports)|not responsible|without (?:experience|authority)|under supervision)\b/i.test(x))return false;const hit=re.exec(x);return hit&&!/\b(?:no|not|without|never)\b[^:;.!?]{0,36}$/i.test(x.slice(Math.max(0,hit.index-44),hit.index));});
 for(const x of mandatoryScoped){for(const g of checks){if(g.proof&&g.ad.test(x.line)&&!hasProof(g.proof))reviews.push({code:'qualification-scope',quote:x.line});}}
 const ownershipGates=mandatoryScoped.filter(x=>/\b(?:direct|independent|sole|end.to.end|primary)\s+(?:ownership|responsibility)|\b(?:full (?:budget|program|people|platform) ownership|independently (?:led|managed|owned)|owns? end.to.end)\b/i.test(x.line));
 for(const x of ownershipGates){const themes=experienceThemes.filter(([,gate])=>gate.test(x.line));const owned=ctx.actions.some(l=>/\b(?:owned|led|managed|accountable|verantwort\w*|built and operated)\b/i.test(l)&&!/\b(?:no|not|assisted|under supervision|without (?:ownership|authority))\b/i.test(l)&&(!themes.length||themes.some(([,_,e])=>e.test(l))));if(!owned)reviews.push({code:'qualification-scope',quote:x.line});}

 if(best?.id==='design'){
  const independence=/\b(?:independent(?:ly)?|sole|autonomous|autonom\w*|lead|drive|own\w*|accountable|take full responsibility|vollständig verantwortlich|eigenverantwort\w*)\b/iu;
  const cycle=/\b(?:end.to.end|entire (?:product(?: design)? |design )?(?:lifecycle|cycle|process)|full (?:product(?: design)? |design )?(?:lifecycle|cycle)|from (?:discovery|framing|problem definition|research|ideation|concept(?:ion)?) (?:through|to|all the way to) (?:delivery|design delivery|launch|shipping|release|implementation|production|handoff)|across all (?:product |design )?stages|conception to launch|de bout en bout|konzept bis (?:zum )?(?:launch|rollout|umsetzung))\b/iu;
  const designStages=[/\b(?:discovery|user research|interviews?|framing|problem definition|discovery workshops?|recherche utilisateur|nutzerforschung)\b/iu,/\b(?:prototype\w*|wireframes?|interaction design|validated design|figma|user flows?|prototyp\w*)\b/iu,/\b(?:shipp\w*|launch\w*|release\w*|product delivery|rollout|(?:engineering|developer) handoff|implemented in production|mise en production)\b/iu];
  const assertedIndependent=/\b(?:independent(?:ly)?|sole|primary designer|only designer|autonom\w*|with (?:minimal|limited|no) oversight|full (?:ownership|responsibility)|accountable for (?:the )?(?:entire|full|complete|whole)|eigenverantwort\w*|en autonomie)\b/iu;
  const entireProduct=/\b(?:entire|full|complete|whole) (?:product(?: design)? |design )?(?:lifecycle|product lifecycle|lifetime)\b/i;
  const sharedOrBound=/\b(?:jointly|joint |defined (?:design )?workstream|bounded (?:work|design)|a specific (?:feature|workstream)|in partnership with)\b/i;
  const personnelLead=/\b(?:you will|you(?:'|’)ll|you are expected to|we expect|must|responsible for|your (?:role|responsibility)|take (?:the )?lead|take charge|you (?:(?:personally|fully|directly|independently) )?(?:own|drive|lead|shape|design|take)|lead\b|own\b|drive\b|carry\b|steer\b|guide\b|be the|end.to.end ownership|full ownership|independently|autonom|gérer|piloter|prendre en charge)\b/iu;
  const discovery=/\b(?:discovery|user research|conceptualization|initial (?:problem|concept|idea)|framing|research|ideation|exploration|concept|starting brief|problem definition|conception|cadrage|nutzerforschung|konzeption|design brief|early (?:concepts?|strategy|research)|opportunity (?:identification|definition|framing)|scoping|problem space|problem framing|initial (?:brief|proposal|hypotheses)|research brief)\b/iu;
  const launch=/\b(?:delivery|design delivery|shipping|shipment|launch|release|handover|handoff|rollout|implementation|production|go.live|livraison|mise en production|markteinführung|umsetzung)\b/iu;
  const phaseSpan=x=>{const d=discovery.exec(x),l=launch.exec(x);return d&&l&&d.index<l.index&&/\b(?:from|through|to|until|across|all the way|via|bis|jusqu|de)\b/iu.test(x.slice(Math.max(0,d.index-22),Math.min(x.length,l.index+30)));};
  const designAssignedParts=line=>positiveAssignmentParts(line).flatMap(x=>x.split(/\s*,?\s+\b(?:and|und)\b\s+(?=(?:also |ebenfalls )?(?:own|lead|drive|guide|carry|manage|oversee|verantwort\w*|übernimm\w*)\b)/iu).map(y=>y.replace(/^(?:also|ebenfalls)\s+/iu,'').trim()));
  const candidates=[];for(let i=0;i<bits.length;i++){const x=bits[i];if(x.optional||!personnelLead.test(x.line)&&!(x.duty||x.mandatory))continue;const yes=designAssignedParts(x.line);candidates.push(...yes);const next=bits[i+1];if(next&&!next.optional&&(x.duty&&next.duty||x.mandatory&&next.mandatory)&&!/^(?:benefits|we offer|the team|we are)\b/i.test(next.line)){const after=designAssignedParts(next.line);if(yes.length&&after.length)candidates.push(yes.at(-1)+' '+after[0]);}} 
  // Assign the span to the candidate's own design responsibility, not to
  // company/product context. Ownership of a bounded slice is not a full role.
  const assignedAccountability=/\b(?:(?:you(?:'|’)ll|you will|you are (?:accountable|responsible) (?:for|to)|the designer (?:owns?|leads?|drives?|is responsible for))\s+(?:(?:be|have|take|hold)\s+)?(?:accountab\w*|responsib\w*|own\w*|champion\w*|shepherd\w*|spearhead\w*|manage\w*|oversee\w*|run\w*|direct\w*|deliver\w*|carry|drive|lead|guide|steer|shape|take)|^(?:(?:be|take|hold)\s+)?(?:own\w*|champion\w*|shepherd\w*|spearhead\w*|manage\w*|oversee\w*|be accountable|be responsible|deliver\w*|lead\w*|drive\w*|guide\w*|steer\w*|carry|take\s+(?:charge|responsibility|ownership))\b|(?:your (?:remit|mandate|responsibility|accountability) (?:is|covers|spans)|accountable for|responsible for|design (?:owner|lead|point person|steward)|apporter la responsabilité|eigenverantwort\w*|verantwortest|übernimm\w* (?:die )?verantwortung))\b/iu;
  const designObject=/\b(?:product design|design responsibility|design delivery|design decisions?|design work|design process|design execution|design outcomes?|design lifecycle|design (?:practice|function|effort)|design (?:of|for|across)|lifecycle|end.to.end design|design vision|product (?:interfaces?|journeys?|flows?)|mobile (?:app |product |user )?flows?|customer.facing (?:interfaces?|experiences?|flows?)|responsibility for design|design workstreams?|mobile experiences?|product experiences?|user experiences?|the (?:mobile |digital |consumer )?product\b(?!\s+(?:design projects?|projects?|workstreams?|team|manager|requirements))|gestaltung|produktdesign|produkterlebnis|conception|parcours utilisateurs?)\b/iu;
  const roleAttribution=/\b(?:responsibility for|design is yours|you (?:will |shall )?(?:(?:personally|fully|directly|independently) )?(?:own|lead|deliver|drive|carry)|you(?:'|’)ll (?:be (?:the |our )?(?:sole |primary |lead )?(?:designer|owner)|be responsible (?:for|to)|be accountable (?:for|to)|take (?:the |full )?(?:lead|ownership|responsibility|charge))|you are responsible (?:for|to)|you are accountable (?:for|to)|ownership lies with you|you have ownership|you carry responsibility|du (?:verantwortest|leitest|übernimmst)|vous (?:pilotez|assurez|portez))\b/iu;
  const candidateDuty=(line)=>(assignedAccountability.test(line)||roleAttribution.test(line))&&designObject.test(line)&&!/(?:^|[.!?]\s*)\b(?:we|our (?:team|mission|designers)|the team|the company|you can (?:watch|observe)|partner with (?:the|a) (?:lead|owner)|support|assist|contribute to|help out|participate in)\b/iu.test(line);
  const roleSharesScope=bits.some(x=>!x.optional&&/\b(?:jointly responsible|shared (?:ownership|responsibility|accountability)|joint accountability|co.own\w*|responsibility is shared|teilen sich die verantwortung|gemeinsam verantwortlich)\b[^.!?;]{0,105}\b(?:end.to.end|entire lifecycle|whole product|full (?:cycle|lifecycle|process)|von .* bis)\b/iu.test(x.line));
  const namedCycle=candidates.find(line=>{const span=(cycle.test(line)||phaseSpan(line)), unique=assertedIndependent.test(line), owner=unique||!roleSharesScope&&((entireProduct.test(line)&&personnelLead.test(line))||candidateDuty(line)&&(phaseSpan(line)||/\bend.to.end\b/i.test(line)));return span&&owner&&!sharedOrBound.test(line)&&!/\b(?:support the owner|assist the (?:lead|owner)|as directed by|learn about|shadow|mentored through|service to the product team|separate team owns)\b/i.test(line);});
  if(namedCycle){const evidence=ctx.work.some(w=>!/(?:intern|student|university|capstone|class project|assistantship)/i.test(w.title)&&w.actions.some(l=>independence.test(l)&&cycle.test(l)&&!/\b(?:no|not|assisted|under supervision|supported|shadowed)\b/i.test(l))&&designStages.every(rx=>w.actions.some(l=>rx.test(l)&&!/\b(?:did not|not responsible|not involved|no exposure)\b/i.test(l))));if(!evidence)reviews.push({code:'lifecycle-scope',quote:namedCycle});}
 }

 for(const [label,re] of scopedSkills){const sentence=bits.find(x=>!x.optional&&re.test(x.line)&&(x.mandatory||/^(?:strong |practical |significant |demonstrated |proven |hands.on )?(?:experience with|experience in|proficiency in|proficient in|expertise in)\b/i.test(x.line))&&/\b(?:experience|proficiency|expertise|knowledge|required|strong|proficient|demonstrated|hands.on|familiarity)\b/i.test(x.line));if(sentence&&!ctx.actions.some(x=>re.test(x)&&!/\b(?:no experience|did not use|not used|no hands.on)\b/i.test(x)))reviews.push({code:'qualification-scope',quote:sentence.line});}
 if(/\bsoftware engineer.*(?:ai\/ml|machine learning)\b/i.test(job.title)&&!ctx.actions.some(l=>scopedSkills[0][1].test(l)))reviews.push({code:'qualification-scope',quote:'This role is for AI or machine learning implementation. The CV does not establish that experience.'});
 for(const [label,re] of special){const sentence=bits.find(x=>x.mandatory&&re.test(x.line)&&/\b(?:experience|experti\w*|clearance|license|background|familiarity|knowledge|must|required|hands.on|work(?:ed)? in|proficient)\b/i.test(x.line));if(sentence&&!ctx.actions.some(x=>re.test(x)))reviews.push({code:'specialty',quote:sentence.line});}
 const authoredMode=String(job.workplaceType||job.workMode||'');
 const cadence=/(?:\b(?:\d{1,2}\s*\+?|one|two|three|four|five|six|ein|zwei|drei|vier|fünf)\s*(?:days?|tage[n]?)\b[^.!?;]{0,80}\b(?:in[ -](?:the |our |an? )?office|office (?:presence|attendance)|office.based|on[ -]?site|(?:at|from) (?:the |our )office|im büro|vor ort|präsenz)\b|\b(?:in[ -](?:the |our |an? )?office|office (?:presence|attendance)|office.based|on[ -]?site|(?:at|from) (?:the |our )office|im büro|vor ort|präsenz)\b[^.!?;]{0,55}\b(?:\d{1,2}\s*\+?|one|two|three|four|five|six|ein|zwei|drei|vier|fünf)\s*(?:days?|tage[n]?)\b)/iu;
 const officeRecurring=/(?:\b(?:\d{1,2}\s*\+?|one|two|three|four|five|six|ein|zwei|drei|vier|fünf)\s*(?:business\s+)?(?:days?|tage[n]?)\s*(?:\/\s*|(?:a|per|each|every|pro|je)\s+)?(?:week(?:ly)?|woche)\b|\b(?:weekly|every week|wöchentlich|jede woche)\b.{0,50}\b(?:days?|tage[n]?)\b)/iu;
 const locatedOffice=/\b(?:at|in|from|im|am|at our|in our)\s+(?:(?:the|our|your|an?)\s+)?(?:[\p{L}0-9][\p{L}0-9 .'’()\/-]{1,65}\s+)?(?:office|büro|standort)\b|\b(?:on[ -]?site|präsenz|vor ort)\b/iu;
 const optionalOffice=/\b(?:optional|if you choose|if desired|as you like|choose to|can choose|may (?:choose|come|work)|not required|no (?:set |fixed |required )?office days|no (?:in.office |on.site )?attendance required|freiwillig|nicht erforderlich)\b/iu;
 const describedOffice=split(qualificationsText(job)).flatMap(x=>x.split(/(?<=[.!?])\s+(?=\p{Lu})|;\s*/u)).find(l=>l.length<540&&!optionalOffice.test(l)&&officeRecurring.test(l)&&locatedOffice.test(l)&&!/\b(?:permitted to work remotely|days? (?:can be|are) remote|remote (?:option|allowance)|up to [^.!?;]{0,18} days? (?:a|per|each) week remote)\b/i.test(l));
 const officeNeed=other.find(l=>!optionalOffice.test(l)&&cadence.test(l))||describedOffice;
 if(ctx.remoteOnly&&(officeNeed||/\b(?:hybrid|on.site|in office|onsite|in person)\b/i.test(authoredMode)||/\b(?:hybrid|on.site|in.office|onsite)\b.{0,55}\b(?:required|mandatory|days (?:a|per|each) week|days in the office)|\b(?:must|requires?)[^.]{0,55}\b(?:hybrid|on.site|in (?:the )?office)|\b(?:hybrid (?:position|role|schedule)|attendance at our .{0,35}office)\b/i.test(body)))hardChecks.push({code:'workplace',quote:officeNeed||'The CV says remote-only; this posting requires local office attendance.'});
 const explicit=bits.filter(x=>!x.optional&&auth.test(x.line)&&(x.mandatory||noSponsored.test(x.line)||clearAuth.test(x.line))&&!/equal (?:opportunit|employment)|lawful and legal|authorization to contact/i.test(x.line));
 const specific=bits.filter(clearSpecificCredential).map(x=>x.line);
 const authorizationLines=[...new Set([...explicit.map(x=>x.line),...boundaryAuth,...specific])];
 const eligibility=Boolean(authorizationLines.length||job.authorizationRequired===true||job.sponsorshipAvailable===false);
 const noSponsor=Boolean(noSponsored.test(body)||/\b(?:without (?:employer |visa )?sponsorship|sponsorship (?:is )?not (?:offered|available|provided)|no (?:current or future )?(?:immigration|employment|visa|employer) sponsorship)\b/i.test(body)||job.sponsorshipAvailable===false);
 const quote=authorizationLines.join(' ').slice(0,480)||'The employer has an explicit work-eligibility or sponsorship requirement.';
 const relevantCountry=({US:/\b(?:u\.?s\.?a?\.?|united states|american)\b/i,DE:/\b(?:germany|deutschland)\b/i,FR:/\b(?:france|frankreich)\b/i,NL:/\b(?:netherlands|nederland)\b/i})[scope?.country];
 const proof=ctx.authPositive.filter(x=>relevantCountry?.test(x)&&!identityAbsent.test(x));
 const restrictive=authorizationLines.filter(x=>usCitizen.test(x)||usPerson.test(x)||permResident.test(x)||clearanceTerm.test(x));
 const specificOK=meetsRestrictedCredential(restrictive,ctx.intakeNotes);
 const generalRequired=job.authorizationRequired===true||authorizationLines.some(x=>!restrictive.includes(x)&&auth.test(x))||noSponsor;
 const citizenOrResidentProof=restrictive.some(x=>usCitizen.test(x)||permResident.test(x));
 const eligibleProof=specificOK&&(!generalRequired||proof.length>0||citizenOrResidentProof);
 if(eligibility&&(ctx.unauthorized.some(x=>!relevantCountry||relevantCountry.test(x)||!Object.values(countries).some(re=>re.test(x)))||ctx.needsSponsorship&&(noSponsor||authorizationLines.length>0)))hardChecks.push({code:'authorization',quote});
 else if(eligibility&&(!eligibleProof||ctx.needsSponsorship||noSponsor&&!(ctx.noSponsorship||citizenOrResidentProof&&specificOK||proof.some(x=>/\b(?:citizen|permanent resident|unrestricted)\b/i.test(x)))))reviews.push({code:'authorization',quote});
 if(/\b(?:reisebereitschaft|willingness to travel|must be willing to travel)\b/i.test(body)&&!ctx.travelYes)reviews.push({code:'travel',quote:'The posting mentions travel; availability is not evidenced.'});
 const block=[...hardChecks,...reviews];
 if(block.length)return {state:'review',job,gate:incompleteStudentDuty?'unverified-duties':undefined,showSourceLink:studentPosting&&block.some(x=>x.code==='enrolment'),reasons:[...new Map(block.map(x=>[x.code+'|'+x.quote,x])).values()].slice(0,5)};
 const shown=[...best.buckets];for(const m of base?.matched||[])if(!shown.some(x=>x.cv===m.cv))shown.push(m);
 const rank=best.score+(stage===ctx.stage?2:0)+Math.min(2,(base?.matched?.length||0)*.2)-Math.max(0,stage==='senior'&&ctx.stage==='mid'?2:0);
 return {state:'core',job,match:{...base,job,verifiedStudentEnrollment:Boolean((stage==='student'||requiredEnrollment)&&ctx.enrolled),matched:shown.slice(0,12),gaps:base?.gaps||[],requirements:base?.requirements||[],language:base?.language||{kind:'unknown'},coverage:base?.coverage||{matched:shown.length,total:shown.length},rank}};
}
const placeAliases={boston:['boston'], 'new-york':['new york','nyc','new york city'], austin:['austin'],dallas:['dallas'],amsterdam:['amsterdam'],paris:['paris'],berlin:['berlin'],frankfurt:['frankfurt','frankfurt am main','frankfurt main'],leipzig:['leipzig']};
const countries={US:/\b(?:united states|usa|us)\b/i,DE:/\b(?:germany|deutschland)\b/i,NL:/\b(?:netherlands|the netherlands|nederland|niederlande)\b/i,FR:/\b(?:france|frankreich)\b/i};
export function compatiblePlace(job,scope){
 if(scope.members)return scope.members.some(m=>compatiblePlace(job,m));
 const workmode=String(job.workplaceType||job.workMode||'');
 const remote=job.remote===true||/^(?:fully[- ]?remote|remote)$/i.test(workmode)||/^(?:remote|fully remote|anywhere)(?:\b|$)/i.test(flat(job.location))||/\b(?:fully remote position|this role is remote.only|remotely only|fully remote with no in.office work)\b/i.test(String(job.description||''));if(remote)return false;
 const aliases=placeAliases[scope.id]||[norm(scope.city)];
 // Native and reviewed display location stay separate. Explicitly different state/country is not rescued by a city substring.
 const locations=job.native_location||job.location;
 for(const part of String(locations||'').split(/\s*(?:;|\||•|\/|\n)\s*/u)){
  const candidate=norm(part);if(/remote|worldwide/i.test(candidate))continue;
  const contains=aliases.some(a=>new RegExp('(^|[^a-z])'+a+'($|[^a-z])','i').test(candidate));if(!contains)continue;
  if(Object.entries(countries).some(([k,r])=>k!==scope.country&&r.test(candidate)))continue;
  if(scope.country==='US'){
   const american={MA:'massachusetts',NY:'new york',TX:'texas'}; const wrong=Object.entries(american).some(([k,v])=>k!==scope.region&&(new RegExp('(?:,|\\()\\s*'+v+'\\b','i').test(candidate)||new RegExp('(?:,|\\()\\s*'+k+'\\b','i').test(candidate)));if(wrong||/\b(?:england|united kingdom|canada|ontario|virginia|washington|california|florida)\b/i.test(candidate))continue;
  } else if(scope.country==='FR'&&/(?:\btexas\b|,\s*tx\b)/i.test(candidate))continue;
  return true;
 }
 return false;
}
export function diagnoseFitStages(jobs,cv,scope={},base=[]){
 const ctx=fitContext(cv),lookup=new Map(base.map(x=>[x.job.url,x]));return {received:jobs.length,states:jobs.map((job,index)=>{const r=fitOne(job,ctx,lookup.get(job.url),scope);return {index,state:r.state,gate:r.gate||((r.reasons||[]).map(x=>x.code).sort().join('|'))||r.state};})};
}
export function localFit(jobs,cv,base=[],scope={},lang='en'){
 const ctx=fitContext(cv), lookup=new Map(base.map(x=>[x.job.url,x]));
 const items=jobs.map(j=>fitOne(j,ctx,lookup.get(j.url),scope,lang));
 const ranked=items.filter(x=>x.state==='core').map(x=>x.match).sort((a,b)=>b.rank-a.rank||(b.job.posted||0)-(a.job.posted||0)||a.job.title.localeCompare(b.job.title));
 const review=items.filter(x=>x.state==='review');
 const usual=review.filter(x=>x.gate!=='unverified-duties'&&x.gate!=='near-miss');
 const near=review.filter(x=>x.gate==='near-miss').sort((a,b)=>(b.nearScore||0)-(a.nearScore||0)).slice(0,20);
 const flagged=[...usual.filter(x=>!x.showSourceLink).slice(0,20),...review.filter(x=>x.showSourceLink||x.gate==='unverified-duties')];
 // A search that ranks nothing must still tell the user where they stand: show the closest listings instead of an empty page.
 // The near list is trimmed to the room left in the panel, so the count above and the cards below always agree.
 const shown=ranked.length?[]:near.slice(0,Math.max(0,20-flagged.length));
 return {ranked,review:ranked.length?flagged:[...flagged,...shown],near:shown,ctx};
}
