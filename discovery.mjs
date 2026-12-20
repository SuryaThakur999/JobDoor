export const PUBLIC_FEED='https://www.arbeitnow.com/api/job-board-api';
export const PUBLIC_DOCS='https://www.arbeitnow.com/blog/job-board-api';
const MAX_BYTES=12_000_000;
const ent=s=>s.replace(/&(nbsp|amp|lt|gt|quot|apos|#\d{1,6}|#x[\da-f]{1,6});/gi,(_,code)=>{const n=code.toLowerCase();if(n.startsWith('#')){const cp=n.startsWith('#x')?Number.parseInt(n.slice(2),16):Number.parseInt(n.slice(1),10);return cp>0&&cp<=0x10ffff&&(cp<0xd800||cp>0xdfff)?String.fromCodePoint(cp):'';}return {nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[n];});
export function listingText(html){return ent(ent(ent(String(html||'').slice(0,60000))).replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'').replace(/<\/?(?:p|li|ul|ol|h[1-6]|div|br|section)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'')).replace(/[ \t\r]+/g,' ').split('\n').map(x=>x.trim()).filter(Boolean).join('\n').slice(0,15000);}
function safePosting(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='arbeitnow.com'||u.hostname==='www.arbeitnow.com')?u.href:'';}catch{return '';}}
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
export function parseFeed(payload){
 if(!payload||!Array.isArray(payload.data))throw Error('source_invalid');
 const out=new Map();
 for(const raw of payload.data.slice(0,100)){
   if(!raw||typeof raw!=='object')continue;
   const company=clean(raw.company_name,140), title=clean(raw.title,140), location=clean(raw.location,120), url=safePosting(raw.url); if(!company||!title||!url)continue;
   const description=listingText(raw.description);if(!description)continue;
   const posted=Number.isSafeInteger(raw.created_at)&&raw.created_at>0&&raw.created_at<4102444800?new Date(raw.created_at*1000).toISOString():null;
   if(!out.has(url))out.set(url,{company,title,location,url,description,posted,remote:raw.remote===true});
 }
 return [...out.values()].slice(0,50);
}
export function makeDiscovery({fetcher=fetch,now=Date.now,ttl=300000}={}){
 let cached=null, inFlight=null, retryAt=0;
 async function fetchFresh(){
  const response=await fetcher(PUBLIC_FEED,{method:'GET',redirect:'error',headers:{Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(response.status===429){const raw=response.headers.get('retry-after');const seconds=Number(raw);retryAt=now()+(Number.isFinite(seconds)&&seconds>0?Math.min(seconds,1800)*1000:ttl);throw Error('source_rate_limit');}
  if(!response.ok)throw Error('source_unavailable');
  const reader=response.body?.getReader();if(!reader)throw Error('source_invalid');
  const chunks=[];let len=0;for(;;){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>MAX_BYTES){await reader.cancel();throw Error('source_too_big');}chunks.push(Buffer.from(value));}
  const jobs=parseFeed(JSON.parse(Buffer.concat(chunks).toString('utf8')));
  const at=now();cached={at,jobs};return {source:'Arbeitnow',retrieved:new Date(at).toISOString(),cached:false,jobs};
 }
 return async()=>{if(cached&&now()-cached.at<ttl)return {source:'Arbeitnow',retrieved:new Date(cached.at).toISOString(),cached:true,jobs:cached.jobs};if(now()<retryAt)throw Error('source_rate_limit');if(!inFlight)inFlight=fetchFresh().finally(()=>{inFlight=null;});return inFlight;};
}
