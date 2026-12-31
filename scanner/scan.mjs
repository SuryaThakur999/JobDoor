import { readBoard, plain } from './providers.mjs';
import { pool } from './blood.mjs';
import { markets, national } from './boards.mjs';

const USER_AGENT='JobDoorScan/0.1 (+local, one request per page)';

// Respect robots.txt for rendered pages before touching them.
async function allowedByRobots(url,fetcher=fetch){
  const u=new URL(url);
  try{
    const r=await fetcher(`${u.origin}/robots.txt`,{signal:AbortSignal.timeout(6000),headers:{Accept:'text/plain'}});
    if(!r.ok)return true;
    const txt=(await r.text()).slice(0,200_000);
    const groups=[...txt.matchAll(/user-agent:\s*(\S+)([\s\S]*?)(?=user-agent:|$)/gi)];
    const mine=groups.filter(g=>g[1]==='*'||/jobdoorscan/i.test(g[1])).map(g=>g[2]).join('\n');
    const disallow=[...mine.matchAll(/disallow:\s*(\S*)/gi)].map(m=>m[1]).filter(Boolean);
    return !disallow.some(p=>p!=='/'&&u.pathname.startsWith(p.replace(/\*$/,'')));
  }catch{return true;}
}

const countryWords={DE:['germany','deutschland'],US:['united states','usa','u.s.'],NL:['netherlands','nederland'],FR:['france','frankreich']};
function inMarket(job,marketIds){
  const loc=String(job.location||'').toLowerCase();
  if(!loc)return true;                                  // rendered sources carry no location yet
  const places=marketIds.flatMap(id=>markets[id]?.places||[]);
  const countries=marketIds.map(id=>markets[id]?.country).filter(Boolean).flatMap(c=>countryWords[c]||[]);
  if(marketIds.includes('de')&&/\b(germany|deutschland)\b/.test(loc))return true;
  return places.some(p=>loc.includes(p))||countries.some(c=>loc.includes(c));
}
// One employer should not fill the first screen.
function interleave(jobs){
  const by=new Map();
  for(const j of jobs){const k=j.company.toLowerCase();if(!by.has(k))by.set(k,[]);by.get(k).push(j);}
  const queues=[...by.values()].sort((a,b)=>b.length-a.length);
  const out=[];let added=true;
  while(added){added=false;for(const q of queues){const next=q.shift();if(next){out.push(next);added=true;}}}
  return out;
}
export async function scanMarkets({marketIds=['leipzig','berlin','frankfurt'],includeNational=true,details=true,detailLimit=12,boardConcurrency=6,renderConcurrency=8,blood,fetcher=fetch,cache=new Map(),log=()=>{}}={}){
  const t0=Date.now();
  const boards=[];
  for(const id of marketIds){const m=markets[id];if(!m)throw new Error(`unknown_market:${id}`);boards.push(...m.boards.map(b=>({...b,market:id})));}
  if(includeNational)boards.push(...national.map(b=>({...b,market:'de'})));
  const seen=new Set();const unique=boards.filter(b=>{const k=`${b.provider}|${b.slug||b.url}`;if(seen.has(k))return false;seen.add(k);return true;});

  const perBoard=await pool(unique,boardConcurrency,async b=>{
    const started=Date.now();
    if(b.mode==='render'&&!(await allowedByRobots(b.url,fetcher)))return {board:b,skipped:'robots',jobs:[],ms:0};
    const jobs=await readBoard(b,{blood,fetcher});
    log(`${b.provider}:${b.slug||b.url} ${jobs.length} listings in ${Date.now()-started}ms`);
    return {board:b,jobs,ms:Date.now()-started};
  });

  const byId=new Map();let renders=0;const failures=[];
  for(const res of perBoard){
    if(!res||res.error){failures.push(res?.error);continue;}
    if(res.skipped)continue;
    for(const j of res.jobs){
      if(!j.title||!j.url)continue;
      const id=`${res.board.provider}:${(res.board.slug||new URL(res.board.url).hostname).toLowerCase()}:${j.id}`;
      if(byId.has(id))continue;
      byId.set(id,{id,title:j.title,company:j.company||res.board.label,source:res.board.provider,
        market:res.board.market,location:j.location||'',url:j.url,description:j.description||'',
        posted:j.posted||0,detail:'link-only'});
    }
  }
  let jobs=[...byId.values()];

  let cacheHits=0;
  jobs=jobs.map(j=>{
    const hit=cache.get(j.id);
    if(!hit)return j;
    cacheHits++;
    return {...j,description:hit,detail:'cached'};
  });
  if(details){
    const needs=jobs.filter(j=>!j.description);
    needs.sort((a,b)=>Number(b.source.includes('-html')||b.source==='zalando')-Number(a.source.includes('-html')||a.source==='zalando'));
    const wanted=needs.slice(0,detailLimit*3);
    const rendered=await pool(wanted,renderConcurrency,async j=>{
      const {content=''}=await blood.text(j.url);
      renders++;
      const text=plain(content);
      return {id:j.id,text:text.slice(0,20000)};
    });
    const got=new Map(rendered.filter(r=>r&&!r.error).map(r=>[r.id,r.text]));
    jobs=jobs.map(j=>{
      if(!got.has(j.id)||got.get(j.id).length<=200)return j;
      const text=got.get(j.id);
      cache.set(j.id,text);
      return {...j,description:text,detail:'rendered'};
    });
  }

  jobs=interleave(jobs.filter(j=>inMarket(j,marketIds)));

  const stats={
    boards:unique.length,boardsOk:perBoard.filter(r=>r&&!r.error&&!r.skipped).length,
    boardsFailed:perBoard.filter(r=>r?.error).length,robotsSkipped:perBoard.filter(r=>r?.skipped).length,
    listings:jobs.length,withAdText:jobs.filter(j=>j.description.length>200).length,
    rendered:jobs.filter(j=>j.detail==='rendered').length,cacheHits,
    renders,ms:Date.now()-t0,failures:failures.slice(0,8),
  };
  return {stats,jobs,cache};
}
