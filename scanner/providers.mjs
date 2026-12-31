// Reads listings from one board. API providers go straight to the documented feed;
// render providers go through the blood-browser page service.
const MAX=4_200_000;
const flat=x=>String(x??'').replace(/\s+/g,' ').trim();
const decodeEntities=x=>String(x??'').replace(/&(amp|lt|gt|quot|nbsp|apos|#\d+);/gi,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"',nbsp:' ',apos:"'"}[k]??' '));
// Ad text arrives as HTML, as escaped HTML, or as a JSON posting object; all three end up plain.
export const plain=x=>{
  let t=String(x??'').trim();
  if(t.startsWith('{')){try{const j=JSON.parse(t);const sections=j.jobAd?.sections||{};const parts=[j.name,...Object.values(sections).map(v=>`${v?.title||''} ${v?.text||''}`),j.description,j.jobDescription];t=parts.filter(Boolean).join('\n');}catch{}}
  return decodeEntities(decodeEntities(t).replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<[^>]+>/g,' '))
    .replace(/[ \t\r]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();
};
const strip=x=>plain(x).replace(/\s+/g,' ');
const num=x=>{const n=typeof x==='number'?x:Date.parse(x||'');return Number.isFinite(n)&&n>0?n:0;};
const idOk=x=>/^[0-9]{1,18}$|^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(x||''));

async function get(url,{accept='application/json',fetcher=fetch}={}){
  const r=await fetcher(url,{headers:{Accept:accept},redirect:'error',signal:AbortSignal.timeout(15_000)});
  if(!r.ok)throw Object.assign(new Error(`http_${r.status}`),{status:r.status});
  const text=await r.text();
  if(text.length>MAX)throw new Error('response_too_large');
  return text;
}
function personioXml(xml){
  const positions=[...xml.matchAll(/<position>([\s\S]*?)<\/position>/g)].map(m=>m[1]);
  const pick=(b,tag)=>(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(b)||[])[1]||'';
  return positions.map(b=>({
    id:pick(b,'id'),title:pick(b,'name'),url:pick(b,'applyUrl'),
    location:[...new Set([pick(b,'office'),...[...b.matchAll(/<office>([\s\S]*?)<\/office>/g)].map(m=>m[1].trim())].filter(Boolean))].join('; '),
    employer:pick(b,'subcompany'),
    description:strip([...b.matchAll(/<jobDescription>([\s\S]*?)<\/jobDescription>/g)].map(m=>pick(m[1],'value')).join(' '))||strip(pick(b,'jobDescriptionCombined')),
    posted:num(pick(b,'createdAt')),
  }));
}

export const apiProviders={
  async greenhouse(b,{fetcher=fetch}={}){
    const data=JSON.parse(await get(`https://boards-api.greenhouse.io/v1/boards/${b.slug}/jobs?content=${b.withList?'false':'true'}`,{fetcher}));
    return (data.jobs||[]).map(j=>({id:String(j.id),title:j.title,url:j.absolute_url,
      location:j.location?.name,description:strip(j.content),posted:num(j.first_published),company:b.label}));
  },
  async lever(b,{fetcher=fetch}={}){
    const q=new URLSearchParams({mode:'json',limit:'100',...(b.location?{location:b.location}:{})});
    const data=JSON.parse(await get(`https://api.lever.co/v0/postings/${b.slug}?${q}`,{fetcher}));
    return (Array.isArray(data)?data:[]).map(j=>({id:String(j.id),title:j.text,url:j.hostedUrl,
      location:[...new Set([j.categories?.location,...(j.categories?.allLocations||[])].filter(Boolean))].join('; '),
      description:flat(j.descriptionPlain||strip(j.description)),posted:num(j.createdAt),company:b.label}));
  },
  async ashby(b,{fetcher=fetch}={}){
    const data=JSON.parse(await get(`https://api.ashbyhq.com/posting-api/job-board/${b.slug}`,{fetcher}));
    return (data.jobs||[]).map(j=>({id:String(j.id||j.jobUrl?.split('/').pop()),title:j.title,url:j.jobUrl,
      location:[j.location,...(j.secondaryLocations||[]).map(x=>x.location)].filter(Boolean).join('; '),
      description:flat(j.descriptionPlain||strip(j.descriptionHtml)),posted:num(j.publishedAt),company:b.label}));
  },
  async personio(b,{fetcher=fetch}={}){
    const xml=await get(`https://${b.slug}.jobs.personio.${b.tld}/xml`,{accept:'text/xml, application/xml',fetcher});
    if(/<!doctype|<!entity/i.test(xml))throw new Error('unexpected_response');
    return personioXml(xml).map(j=>({...j,company:j.employer||b.label}));
  },
  async smartrecruiters(b,{fetcher=fetch}={}){
    const q=new URLSearchParams({limit:'60',destination:'PUBLIC',...(b.location?{city:b.location}:{})});
    const data=JSON.parse(await get(`https://api.smartrecruiters.com/v1/companies/${b.slug}/postings?${q}`,{fetcher}));
    return (data.content||[]).filter(j=>j.active!==false).map(j=>({id:String(j.id),title:j.name,url:j.ref||j.postingUrl||`https://jobs.smartrecruiters.com/${b.slug}/${j.id}`,
      location:[j.location?.city,j.location?.region,j.location?.country].filter(Boolean).join(', '),
      description:'',posted:num(j.releasedDate),company:b.label}));
  },
};

// Rendered boards: the page is JS-built, so it is read through blood-browser.
const postingLink={
  sap:/^https:\/\/jobs\.sap\.com\/[a-z]{2}\/jobs\/\d+/i,
  zalando:/^https:\/\/jobs\.zalando\.com\/[a-z]{2}\/jobs\/\d+/i,
  'personio-html':/^https:\/\/[a-z0-9-]+\.jobs\.personio\.[a-z]+\/job\/\d+/i,
};
export const renderProviders={
  async 'personio-html'(b,{blood}){
    const {data=[]}=await blood.links(b.url);
    return data.filter(x=>postingLink['personio-html'].test(x.url))
      .map(x=>({id:x.url.split('/job/')[1],title:cleanTitle(x.text),url:x.url,location:'',description:'',posted:0,company:b.label}));
  },
  async sap(b,{blood}){
    const {data=[]}=await blood.links(b.url);
    return data.filter(x=>postingLink.sap.test(x.url)).map(x=>({id:x.url.split('/jobs/')[1].split('/')[0],
      title:cleanTitle(x.text),url:x.url,location:'',description:'',posted:0,company:b.label}));
  },
  async zalando(b,{blood}){
    const {data=[]}=await blood.links(b.url);
    return data.filter(x=>postingLink.zalando.test(x.url)).map(x=>({id:x.url.split('/jobs/')[1].split('-')[0],
      title:cleanTitle(x.text),url:x.url,location:'',description:'',posted:0,company:b.label}));
  },
};
function cleanTitle(t){return flat(String(t||'').replace(/\s*\|.*$/,'')).slice(0,160);}

export function readBoard(board,{blood,fetcher=fetch}={}){
  if(board.mode==='render'){
    const fn=renderProviders[board.provider];
    if(!fn)throw new Error('unsupported_provider');
    return fn(board,{blood});
  }
  const fn=apiProviders[board.provider];
  if(!fn)throw new Error('unsupported_provider');
  return fn(board,{fetcher});
}
