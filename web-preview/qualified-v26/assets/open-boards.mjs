// Curated, anonymous, provider-documented listing reads. No CV, name, text query, profile ID or personal details enter this module.
import {compatiblePlace,flat} from './fit-local.mjs';
const g=(slug,label,withList=false)=>Object.freeze({provider:'greenhouse',slug,label,withList});
const a=(slug,label)=>Object.freeze({provider:'ashby',slug,label});
const l=(slug,label,location)=>Object.freeze({provider:'lever',slug,label,location});
const p=(slug,label,tld='de')=>Object.freeze({provider:'personio',slug,label,tld});
const sr=(slug,label,location)=>Object.freeze({provider:'smartrecruiters',slug,label,location});
const m=(id,city,country,region,boards)=>Object.freeze({id,city,country,region,boards:Object.freeze(boards)});
const cityMarkets=Object.freeze({
 boston:m('boston','Boston','US','MA',[g('fusionworldwide','Fusion Worldwide'),g('tenableinc','Tenable'),g('commercetools','commercetools'),g('bstocksolutions','B-Stock'),g('showpad','Showpad'),l('veeva','Veeva','Massachusetts - Boston')]),
 'new-york':m('new-york','New York','US','NY',[g('coast','Coast'),g('fanduel','FanDuel'),g('robinhood','Robinhood'),g('asana','Asana'),g('figma','Figma'),a('Confido','Confido')]),
 austin:m('austin','Austin','US','TX',[g('selffinancial','Self Financial'),g('elastic','Elastic',true),g('mongodb','MongoDB',true),a('mia-labs','Mia Labs')]),
 dallas:m('dallas','Dallas','US','TX',[g('berlinpackaging','Berlin Packaging'),sr('Carlisle','Carlisle','Dallas, Texas'),g('mongodb','MongoDB',true),g('datadog','Datadog',true),g('figma','Figma')]),
 amsterdam:m('amsterdam','Amsterdam','NL','',[g('orbisk','Orbisk'),g('openup','OpenUp'),g('hellofresh','HelloFresh'),g('datadog','Datadog',true),a('bynder','Bynder')]),
 paris:m('paris','Paris','FR','',[g('datadog','Datadog',true),g('hellofresh','HelloFresh'),a('Yubo','Yubo'),l('vestiairecollective','Vestiaire Collective','Paris')]),
 berlin:m('berlin','Berlin','DE','',[{'provider':'arbeitnow','label':'Arbeitnow','slug':'an1','page':1},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an2','page':2},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an3','page':3},p('christundcompany','Christ & Company group'),sr('Vattenfall','Vattenfall','Berlin'),sr('DeliveryHero','Delivery Hero','Berlin'),g('staffbase','Staffbase'),g('flix','Flix'),g('n26','N26'),g('intercom','Intercom'),g('hellofresh','HelloFresh')]),
 frankfurt:m('frankfurt','Frankfurt am Main','DE','',[{'provider':'arbeitnow','label':'Arbeitnow','slug':'an1','page':1},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an2','page':2},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an3','page':3},p('bloomwell','Bloomwell','com'),p('cotinga','COTINGA'),g('verve','Verve'),g('mongodb','MongoDB',true),g('datadog','Datadog',true),g('flix','Flix')]),
 munich:m('munich','Munich','DE','',[{'provider':'arbeitnow','label':'Arbeitnow','slug':'an1','page':1},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an2','page':2},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an3','page':3},p('personio','Personio'),a('egym','EGYM'),a('holidu','Holidu'),p('westwing','Westwing'),g('celonis','Celonis'),g('flix','Flix')]),
 leipzig:m('leipzig','Leipzig','DE','',[{'provider':'arbeitnow','label':'Arbeitnow','slug':'an1','page':1},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an2','page':2},{'provider':'arbeitnow','label':'Arbeitnow','slug':'an3','page':3},p('adragos-leipzig','Adragos Pharma Leipzig'),sr('DreesSommerSE','Drees & Sommer','Leipzig'),p('cargobeamer','CargoBeamer'),g('staffbase','Staffbase'),g('flix','Flix'),g('prisma6','PRISMA')]),
});
const regional=(id,label,country,ids)=>{const members=ids.map(k=>cityMarkets[k]),rounds=[];for(let n=0;n<Math.max(...members.map(y=>y.boards.length));n++)for(const m of members)if(m.boards[n])rounds.push(m.boards[n]);return Object.freeze({id,city:'',label,country,region:'',members,boards:[...new Map(rounds.map(b=>[b.provider+'|'+b.slug+'|'+(b.location||''),b])).values()].slice(0,12)});};
export const markets=Object.freeze({...cityMarkets,massachusetts:regional('massachusetts','Massachusetts','US',['boston']),'new-york-state':regional('new-york-state','New York State','US',['new-york']),texas:regional('texas','Texas','US',['austin','dallas']),usa:regional('usa','United States','US',['boston','new-york','austin','dallas']),germany:regional('germany','Germany','DE',['berlin','frankfurt','leipzig','munich']),netherlands:regional('netherlands','Netherlands','NL',['amsterdam']),france:regional('france','France','FR',['paris'])});
const countryOptions={usa:['united states','united states of america','usa','us','u.s.','u.s.a.'],germany:['germany','deutschland','allemagne'],netherlands:['netherlands','the netherlands','nederland','niederlande'],france:['france','frankreich']};
const normalized=x=>flat(x).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
const places={boston:['boston','greater boston'],'new-york':['new york city','nyc','new york','manhattan'],austin:['austin'],dallas:['dallas'],amsterdam:['amsterdam'],paris:['paris'],berlin:['berlin'],frankfurt:['frankfurt','frankfurt am main','frankfurt-main'],leipzig:['leipzig'],munich:['munich','münchen','muenchen']};
const states={massachusetts:['massachusetts','ma','greater boston area'],'new-york-state':['new york state','nys','ny'],texas:['texas','tx']};
const normalizePostal=x=>x.replace(/\s+(?:[0-9]{5}(?:-[0-9]{4})?)$/,'').replace(/^[0-9]{4,5}\s+/,'').trim();
function routeLocation(raw){
 const normalizedRaw=normalizePostal(normalized(raw)).replace(/\.$/,'');
 const tokens=normalizedRaw.split(/\s*(?:,|·|\(|\)| \| | \u2013 )\s*/).filter(Boolean).map(normalizePostal);
 if(!tokens.length||tokens.length>4)return '';
 const toKey=(dict,val)=>Object.keys(dict).find(id=>dict[id].includes(val));
 const country=toKey(countryOptions,tokens.at(-1));const state=toKey(states,tokens[country&&tokens.length>1?tokens.length-2:tokens.length-1]);const city=toKey(places,tokens[0]);
 const expected={US:'usa',DE:'germany',NL:'netherlands',FR:'france'};
 if(city){const m=markets[city];const validState=!state||m.country==='US'&&markets[state].members.some(x=>x.id===m.id);if(!validState||country&&country!==expected[m.country])return '';
  if(tokens.length===1&&['paris','dallas','austin','boston','frankfurt'].includes(city))return ''; // name may exist in more than one region
  const regionInCity={boston:['ma','massachusetts'],'new-york':['ny','new york','new york state'],austin:['tx','texas'],dallas:['tx','texas'],berlin:['berlin'],frankfurt:['hesse','hessen'],leipzig:['sachsen','saxony'],paris:['ile-de-france','ile de france'],amsterdam:['north holland','noord-holland']};
  if(tokens.slice(1).some(x=>!countryOptions[country]?.includes(x)&&!(regionInCity[city]||[]).includes(x)))return '';return city;
 }
 if(state&&(!country||country==='usa')&&(tokens.length===1||tokens.length===2&&country))return state;
 return tokens.length===1&&country||'';
}
export function detectMarket(cv){
 const lines=String(cv||'').slice(0,60000).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const stop=lines.findIndex(x=>/^(?:profile|profil|summary|experience|work experience|professional experience|employment(?: history)?|berufserfahrung|education|ausbildung|skills|kenntnisse)\s*:?$/iu.test(x));
 const explicit=/^(?:current location|based in|resident in|job search location|target location|preferred location|wohnort|aktueller wohnort|suchort|wunschstandort|standort)\s*[:–-]\s*(.+)$/iu;
 const hints=[];for (const [i,rawLine] of lines.entries()){
  const line=rawLine.replace(/\s*[|·]\s*[\w.+-]+@[\w.-]+\b.*$/u,'').trim();
  if(line.length>95||line.includes('@')||/https?:|\b(?:relocat|umzug|previous|formerly|ehemalig|from |travel|remote|history)\w*/iu.test(line))continue;
  const m=explicit.exec(line);const header=i>0&&i<Math.min(stop<0?7:stop,9);
  if(m||header){const value=m?.[1]||line;const k=routeLocation(value);if(k)hints.push(k);}
 }
 const unique=[...new Set(hints)];
 if(!unique.length)return {id:'',state:'unconfirmed'};
 if(unique.length===1)return {id:unique[0],state:'detected'};
 const covered=(a,b)=>a.id===b.id||a.members?.some(x=>x.id===b.id)||a.members&&b.members&&b.members.every(x=>a.members.some(y=>y.id===x.id));
 const narrowed=unique.filter(x=>unique.every(y=>covered(markets[y],markets[x])));
 return narrowed.length===1?{id:narrowed[0],state:'detected'}:{id:'',state:'ambiguous'};
}
const memo=new Map(), pending=new Map(),blockedUntil=new Map();
const jsonMax=4_200_000;
const cutoff=120_000, fallback=900_000;
const validPath=/^[\w-]{1,70}$/;
function urlFor(b,{skip=0,scope}={}){
 if(!validPath.test(b.slug))throw Error('configuration');
 if(b.provider==='greenhouse')return `https://boards-api.greenhouse.io/v1/boards/${b.slug}/jobs?content=${b.withList?'false':'true'}`;
 if(b.provider==='ashby')return `https://api.ashbyhq.com/posting-api/job-board/${b.slug}`;
 if(b.provider==='personio')return `https://${b.slug}.jobs.personio.${b.tld}/xml`;
 if(b.provider==='arbeitnow')return `https://www.arbeitnow.com/api/job-board-api?page=${Number(b.page)||1}`;
 if(b.provider==='smartrecruiters'){const q=new URLSearchParams({limit:'60',country:scope.country.toLowerCase(),city:b.location,destination:'PUBLIC'});return `https://api.smartrecruiters.com/v1/companies/${b.slug}/postings?${q}`;}
 const q=new URLSearchParams({mode:'json',location:b.location,skip:String(skip),limit:'100'});
 return `https://api.lever.co/v0/postings/${b.slug}?${q}`;
}
const time=x=>{const n=typeof x==='number'?x:Date.parse(x||'');return Number.isFinite(n)&&n>0?n:0;};
const tags=x=>String(x??'').slice(0,50000).replace(/<\/?(?:h[1-6]|p|br|li|div|section)(?:\s[^>]*?)?\s*\/?>(?:[ \t]+)?/gi,'\n').replace(/<[^>]*>/g,' ').replace(/&(?:amp|quot|lt|gt|nbsp|apos|#\d+|#x[\da-f]+);/gi, x=>{const k=x.slice(1,-1).toLowerCase();if(k.startsWith('#')){const n=k.startsWith('#x')?Number.parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return ({amp:'&',lt:'<',gt:'>',nbsp:' ',quot:'"',apos:"'"})[k]||' ';}).replace(/\n{2,}/g,'\n').trim().slice(0,25000);
const decode=x=>tags(String(x??'').replace(/&lt;([^&]{1,400})&gt;/gi,'<$1>').replace(/&quot;/gi,'"'));
export function employerLink(x,b,id){
 let u;try{u=new URL(x);}catch{return '';}
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!validPath.test(b.slug))return '';
 const path=u.pathname.replace(/\/$/,'');
 if(b.provider==='greenhouse'){
  if(['job-boards.greenhouse.io','boards.greenhouse.io','job-boards.eu.greenhouse.io'].includes(u.hostname)&&path.toLowerCase()===`/${b.slug}/jobs/${id}`.toLowerCase())return `${u.hostname==='boards.greenhouse.io'?'https://job-boards.greenhouse.io':u.origin}${path}`;
  const firstParty={fanduel:'www.fanduel.careers',mongodb:'www.mongodb.com',datadog:'careers.datadoghq.com',hellofresh:'careers.hellofresh.com',flix:'flix.careers'};
  if(u.hostname===firstParty[b.slug]&&(u.searchParams.get('gh_jid')===id||path.split('/').includes(id)))return u.href;
 }else if(b.provider==='ashby'&&u.hostname==='jobs.ashbyhq.com'&&path.toLowerCase()===`/${b.slug}/${id}`.toLowerCase())return u.origin+path;
 else if(b.provider==='personio'&&u.hostname===`${b.slug}.jobs.personio.${b.tld}`&&path===`/job/${id}`)return u.origin+path;
 else if(b.provider==='smartrecruiters'&&u.hostname==='jobs.smartrecruiters.com'&&path.toLowerCase().startsWith(`/${b.slug}/${id}`.toLowerCase())&&new RegExp(`^/${b.slug}/${id}(?:-|$)`,'i').test(path))return u.origin+path;
 else if(b.provider==='arbeitnow'&&u.hostname==='www.arbeitnow.com'&&/^\/jobs\//.test(path))return u.origin+path;
 else if(b.provider==='lever'&&u.hostname==='jobs.lever.co'&&path.toLowerCase()===`/${b.slug}/${id}`.toLowerCase())return u.origin+path;
 return '';
}
function posting(r,b,scope,stamp){
 if(!r||typeof r!=='object'||r.active===false||r.isListed===false||r.is_active===false||/^(?:closed|unlisted|withdrawn|expired|inactive|draft)$/i.test(flat(r.status))||time(r.close_at||r.application_deadline||r.expiryDate)&&time(r.close_at||r.application_deadline||r.expiryDate)<=Date.parse(stamp))return null;
 let vals;
 if(b.provider==='greenhouse')vals={id:String(r.id||''),title:r.title,url:r.absolute_url,location:r.location?.name,description:decode(r.content),posted:time(r.first_published),modified:time(r.updated_at)};
 if(b.provider==='lever'){const cat=r.categories||{};vals={id:r.id,title:r.text,url:r.hostedUrl,location:Array.from(new Set([cat.location,...(Array.isArray(cat.allLocations)?cat.allLocations:[])].filter(Boolean))).join('; '),description:[r.descriptionPlain||decode(r.description),...(Array.isArray(r.lists)?r.lists.map(x=>`${x.text||''}\n${decode(x.content)}`):[]),r.additionalPlain||decode(r.additional)].filter(Boolean).join('\n'),posted:time(r.createdAt),modified:time(r.updatedAt),workplaceType:r.workplaceType,remote:r.workplaceType==='remote',nativeCountry:r.country};}
 if(b.provider==='ashby'){let secondary=Array.isArray(r.secondaryLocations)?r.secondaryLocations.map(x=>x.location):[];vals={id:r.id||/\/([\da-f-]{36})(?:[/?#]|$)/i.exec(String(r.jobUrl||''))?.[1],title:r.title,url:r.jobUrl,location:[r.location,...secondary].filter(Boolean).join('; '),description:r.descriptionPlain||decode(r.descriptionHtml),posted:time(r.publishedAt),modified:time(r.updatedAt),workplaceType:r.workplaceType,remote:String(r.workplaceType).toLowerCase()==='remote'||!r.workplaceType&&r.isRemote===true};}
 if(b.provider==='personio')vals={id:r.id,title:r.title,url:r.url,location:r.location,description:r.description,employer:r.employer,posted:time(r.createdAt),modified:0};
 if(b.provider==='arbeitnow')vals={id:(String(r.slug||'').match(/(\d{1,18})$/)||[])[1]||String(r.slug||''),title:r.title,url:r.url,location:r.location,description:decode(r.description),employer:r.company_name,posted:time((r.created_at||0)*1000),modified:0,remote:r.remote===true};
 if(b.provider==='smartrecruiters'){const loc=r.location||{}, ad=r.jobAd?.sections||{}; if(r.active!==true||String(r.visibility||'').toLowerCase()==='internal')return null;vals={id:String(r.id||''),title:r.name,url:r.postingUrl,location:[loc.city,loc.region,loc.country==='us'?'United States':loc.country==='de'?'Germany':loc.country].filter(Boolean).join(', '),description:Object.values(ad).map(s=>s?.title+'\n'+decode(s?.text)).join('\n'),posted:time(r.releasedDate),modified:0,nativeCountry:loc.country,workplaceType:loc.hybrid===true?'Hybrid':loc.remote===true?'Remote':undefined,remote:loc.remote===true&&loc.hybrid!==true};}
 if(!vals||!(/^[0-9]{1,18}$|^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(vals.id||''))||!vals.title||flat(vals.title).length>180||!vals.description||vals.nativeCountry&&String(vals.nativeCountry).toUpperCase()!==scope.country)return null;
 const url=employerLink(vals.url,b,vals.id);if(!url)return null;
 if(/\b(?:talent (?:pool|community)|open application|general application|initiativbewerbung|general interest)\b/i.test(vals.title))return null;
 const loc=flat(vals.location).slice(0,1000), job={id:`${b.provider}:${b.slug.toLowerCase()}:${vals.id}`,atsKey:`${b.provider}:${b.slug.toLowerCase()}:${vals.id}`,title:flat(vals.title),company:flat(vals.employer||b.label).slice(0,100),source:b.provider[0].toUpperCase()+b.provider.slice(1),location:loc,native_location:loc,url,description:String(vals.description).slice(0,26000),posted:vals.posted||0,modified:vals.modified||0,remote:!!vals.remote,workplaceType:vals.workplaceType,employmentType:flat(r.employmentType||r.typeOfEmployment?.label||r.employment||r.categories?.commitment).slice(0,75),positions:[],openCheck:'verified',checkedAt:stamp};
 return compatiblePlace(job,scope)?job:null;
}
async function fetchJson(url,now,fetcher,xml=false){
 const origin=new URL(url).origin;
 if((blockedUntil.get(origin)||0)>now)throw Error('rate-limited');
 const r=await fetcher(url,{method:'GET',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',cache:'no-cache',headers:{Accept:xml?'text/xml, application/xml':'application/json'},signal:AbortSignal.timeout(8000)});
 if(r.status===429){const wait=r.headers.get('retry-after');const delay=/^\d+$/.test(wait||'')?Number(wait)*1000:Date.parse(wait||'')-now;blockedUntil.set(origin,now+Math.min(3_600_000,Math.max(60_000,delay||0)));throw Error('rate-limited');}
 if(!r.ok)throw Error(r.status===403?'access-denied':r.status===404||r.status===410?'source-not-found':'source-unavailable');
 if(!(xml?/(?:text|application)\/xml/i:/application\/json/i).test(r.headers.get('content-type')||''))throw Error('unexpected-response');
 const len=Number(r.headers.get('content-length')||0);if(len>jsonMax)throw Error('response-too-large');
 const reader=r.body?.getReader();if(!reader)throw Error('missing-response');
 const d=new TextDecoder('utf-8',{fatal:true});let total=0,value='';
 try{for(;;){const {done,value:chunk}=await reader.read();if(done)break;if((total+=chunk.byteLength)>jsonMax)throw Error('response-too-large');value+=d.decode(chunk,{stream:true});}value+=d.decode();return xml?positionsFromXml(value):JSON.parse(value);}finally{await reader.cancel().catch(()=>{});}
}
function positionsFromXml(value){
 if(/<!doctype|<!entity/i.test(value))throw Error('unexpected-response');
 const tree=new DOMParser().parseFromString(value,'text/xml');
 if(tree.querySelector('parsererror')||tree.documentElement.localName!=='workzag-jobs')throw Error('unexpected-response');
 const nodes=[...tree.documentElement.children].filter(x=>x.localName==='position');
 return nodes.map(n=>{const pick=k=>[...n.children].find(x=>x.localName===k)?.textContent.trim()||'';const desc=[...n.querySelectorAll('jobDescriptions > jobDescription')].map(x=>(x.querySelector('name')?.textContent||'')+'\n'+decode(x.querySelector('value')?.textContent));return {id:pick('id'),title:pick('name'),url:pick('applyUrl'),location:[pick('office'),...[...n.querySelectorAll('additionalOffices > office')].map(x=>x.textContent.trim())].filter(Boolean).join('; '),employer:pick('subcompany'),description:desc.join('\n')||decode(pick('jobDescriptionCombined')),createdAt:pick('createdAt'),employment:pick('employmentType')||pick('employment')};});
}
function rowsFrom(j,b){const x=b.provider==='arbeitnow'?j?.data:b.provider==='lever'||b.provider==='personio'?j:b.provider==='smartrecruiters'?j?.content:j?.jobs;if(!Array.isArray(x)||x.length>1200)throw Error('unexpected-response');return x;}
async function one(b,scope,{force=false,fetcher=fetch,now=Date.now()}={}){
 const sourceUrl=urlFor(b,{scope}), key=sourceUrl+(b.withList?'|'+scope.id:''), cache=memo.get(key);
 if(!force&&cache&&now-cache.time<cutoff)return shape(cache,b,scope,'cached-recent');
 if(force&&cache&&now-cache.time<25_000)return shape(cache,b,scope,'cached-recent');
 if(!pending.has(key))pending.set(key,(async()=>{
  const urls=[sourceUrl], data=await fetchJson(sourceUrl,now,fetcher,b.provider==='personio'),r=rowsFrom(data,b);let rows=r,truncated=false;
  if(b.provider==='smartrecruiters'){
   const role=/\b(?:planning|material|inventory|supply chain|data|cloud|analytics|junior|trainee|graduate|werkstud\w*|working.student|student worker|projektmanagement|terminplanung|lean construction)\b/i;const senior=/\b(?:senior|principal|architect|director|staff|head)\b/i;
   const local=r.filter(j=>/^\d{8,18}$/.test(String(j?.id))&&role.test(j.name)&&!senior.test(j.name)); const studentRelated=/\b(?:werkstud\w*|working.student|student worker|praktik\w*)\b/i, topical=/\b(?:terminplan\w*|lean|prozess\w*|ingenieur\w*|technik|project manage\w*|projektmanagement|engineering)\b/i;
   const selected=local.slice().sort((a,b)=>Number(studentRelated.test(b.name)&&topical.test(b.name))-Number(studentRelated.test(a.name)&&topical.test(a.name))||time(b.releasedDate)-time(a.releasedDate)).slice(0,5);rows=[];truncated=(data.totalFound||0)>r.length||r.length>selected.length;
   for(let i=0;i<selected.length;i+=2){const found=await Promise.allSettled(selected.slice(i,i+2).map(async j=>{const href=`https://api.smartrecruiters.com/v1/companies/${b.slug}/postings/${j.id}`;const e=await fetchJson(href,now,fetcher);if(String(e?.id)!==String(j.id)||e.active!==true||!e.jobAd?.sections)throw Error('identity');return e;}));for(const x of found)x.status==='fulfilled'?rows.push(x.value):truncated=true;}
  }
  if(b.provider==='greenhouse'&&b.withList){
   const local=r.filter(x=>/^[0-9]{1,18}$/.test(String(x?.id||''))&&compatiblePlace({location:x.location?.name},scope));
   const relevant=/\b(?:marketing|front.end|back.end|engineer\w*|analyst|data|controll\w*|account\w*|finance|supply|planning|product design\w*|customer success|projekt|werkstudent|cloud|junior|trainee|graduate|inventory|operations)\b/i;
   const senior=/\b(?:director|chief|vp|staff|principal|senior|head of)\b/i;
   const chosen=local.slice().sort((x,y)=>Number(relevant.test(y.title)&&!senior.test(y.title))-Number(relevant.test(x.title)&&!senior.test(x.title))||time(y.updated_at)-time(x.updated_at)).slice(0,5);
   rows=[];truncated=local.length>chosen.length;
   for(let i=0;i<chosen.length;i+=2){const got=await Promise.allSettled(chosen.slice(i,i+2).map(async j=>{const link=`https://boards-api.greenhouse.io/v1/boards/${b.slug}/jobs/${j.id}`;const details=await fetchJson(link,now,fetcher);if(String(details?.id)!==String(j.id)||!details.content||flat(details?.title)!==flat(j.title))throw Error('detail-mismatch');return {...j,...details};}));for(const x of got)x.status==='fulfilled'?rows.push(x.value):truncated=true;}
   if(chosen.length&&!rows.length)throw Error('source-unavailable');
  }
  if(b.provider==='lever'&&r.length===100){const second=urlFor(b,{skip:100});try{const tail=rowsFrom(await fetchJson(second,now,fetcher),b);rows=[...r,...tail];urls.push(second);truncated=tail.length===100;}catch{truncated=true;}}
  const c={rows,urls,time:now,checkedAt:new Date(now).toISOString(),truncated};memo.set(key,c);return c;
 })());
 try{const c=await pending.get(key);return shape(c,b,scope,'fresh');}
 catch(e){const allowed=['rate-limited','access-denied','source-not-found','source-unavailable','unexpected-response','response-too-large','missing-response'];const why=allowed.includes(e?.message)?e.message:e?.name==='TimeoutError'?'timed-out':'network-or-cors';return {label:b.label,provider:b.provider,state:cache&&now-cache.time<fallback?'stale-cached':'not-read',why,checkedAt:cache?.checkedAt||'',attemptedAt:new Date(now).toISOString(),url:sourceUrl,rows:[],priorLocalCount:cache?shape(cache,b,scope,'').rows.length:0};}
 finally{pending.delete(key);}
}
function shape(c,b,scope,mode){const rows=c.rows.map(r=>posting(r,b,scope,c.checkedAt)).filter(Boolean);return {label:b.label,provider:b.provider,state:c.truncated?mode+'-partial':mode,checkedAt:c.checkedAt,url:c.urls[0],available:c.rows.length,rows};}
async function readMarketLive(id,{force=false,fetcher=fetch,now=Date.now()}={}){
 const scope=markets[id];if(!scope)return {jobs:[],selectionRequired:true,asOf:'',searchPlace:'',sourceReceipts:[],marketLabel:''};
 const attempts=[];for(let i=0;i<scope.boards.length;i+=3)attempts.push(...await Promise.all(scope.boards.slice(i,i+3).map(b=>one(b,scope,{force,fetcher,now}))));
 const sources=attempts.map(({rows,...rest})=>({...rest,count:rows.length}));
 const jobs=[...new Map(attempts.flatMap(x=>x.rows).map(x=>[x.atsKey,x])).values()];
 const partial=attempts.some(x=>x.state==='not-read'||x.state==='stale-cached'||x.state.endsWith('-partial'));const healthy=attempts.length>0&&attempts.some(x=>x.state.startsWith('fresh')||x.state==='cached-recent'||x.state==='cached-recent-partial');
 return {jobs,scope,asOf:healthy?new Date(now).toISOString():'',partial,sourceReceipts:sources,searchPlace:scope.city||scope.label,marketLabel:(scope.city||scope.label)+', '+scope.country,emptyCause:healthy?'':'unavailable'};
}

// First view comes from the published scan; the live read runs behind it and
// replaces it on the next look, so the time shown is the time the data was read.
const SNAP_TTL=6*3600*1000;
const snapPending=new Map();
let liveRead=null,liveReadAt=0;
function snapshotFor(id){
  if(!id)return Promise.resolve(null);
  if(!snapPending.has(id))snapPending.set(id,(async()=>{
    try{
      const r=await fetch(`${globalThis.__jobdoorSnapBase||'https://raw.githubusercontent.com/SuryaThakur999/JobDoor/snapshots'}/${id}.json`,{cache:'no-cache'});
      if(!r.ok)return null;
      const s=await r.json();
      if(!s||!s.at||Date.now()-Date.parse(s.at)>SNAP_TTL)return null;
      return s;
    }catch{return null}
  })());
  return snapPending.get(id);
}
function revalidate(id,opts){
  if(liveRead)return liveRead;
  liveRead=readMarketLive(id,{...opts,force:true}).then(r=>{liveReadAt=Date.now();return r}).catch(()=>null).finally(()=>{liveRead=null});
  return liveRead;
}
export async function readMarket(id,{force=false,fetcher=fetch,now=Date.now()}={}){
  if(force||liveReadAt)return readMarketLive(id,{force,fetcher,now});
  const snap=await snapshotFor(id);
  if(!snap)return readMarketLive(id,{force,fetcher,now});
  revalidate(id,{fetcher,now});
  return {...snap.result,asOf:snap.at};
}
