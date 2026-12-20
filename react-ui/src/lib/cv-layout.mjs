const titles=/^(?:summary|profile|professional summary|personal profile|objective|profil|kurzprofil|zusammenfassung|career objective|experience|work experience|professional experience|employment|employment history|relevant experience|berufserfahrung|beruflicher werdegang|praxiserfahrung|education|ausbildung|studium|academic background|academic experience|bildungsweg|skills|technical skills|core competencies|kompetenzen|kenntnisse|fachkenntnisse|languages|sprachkenntnisse|sprachen|certifications|courses|certifications\s*(?:&|and)\s*courses|kurse|zertifikate|qualifikationen|tools|werkzeuge|projekte|projects|selected projects|volunteering|ehrenamt|publications|publikationen|awards|auszeichnungen|interessen|interests|additional information|weitere angaben|references|referenzen)\s*:?$/iu;
const date=/^(?:(?:[\p{L}]{2,12}\.?\s+)?(?:19|20)\d{2}|(?:0?[1-9]|1[012])\/(?:19|20)\d{2})(?:\s*(?:[-–—·]|to|bis)\s*(?:(?:[\p{L}]{2,12}\.?\s+)?(?:19|20)\d{2}|(?:0?[1-9]|1[012])\/(?:19|20)\d{2}|present|heute|aktuell|current|ongoing))?$/iu;
const marker=/^\s*([-*•▪‣◦●])\s+/u;
const contact=/(?:\S+@\S+|https?:\/\/|www\.|linkedin\.com|\+\d[\d ()\-]{7,})/iu;
export function isHeading(s){return titles.test(s.trim());}
export function isDate(s){return date.test(s.trim());}
export function cvBlocks(lines){
 let section='',needOrg=false,nameReady=false,started=false;
 return lines.map(x=>{const s=x.value.trim();const item={...x,value:s,kind:'text'};
  if(!s)return {...item,kind:'space'};
  if(isHeading(s)){section=s;needOrg=false;started=true;return {...item,kind:'section'};}
  if(!nameReady&&!started){nameReady=true;const name=/^[\p{L}\p{Mark}][\p{L}\p{Mark}\p{Zs}.’'\-]{2,65}$/u.test(s)&&!/^curriculum vitae$|^résumé$|^resume$|^lebenslauf$/iu.test(s);if(name)return {...item,kind:'name'};}
  if(!started&&contact.test(s))return {...item,kind:'contact'};
  const pair=s.match(/^(.*?)\s{2,}(\S.*)$/u);
  if(pair&&isDate(pair[1])){started=true;needOrg=true;return {...item,kind:'entry',date:pair[1],role:pair[2]};}
  if(isDate(s)){started=true;needOrg=true;return {...item,kind:'date'};}
  if(marker.test(s)){needOrg=false;return {...item,kind:'bullet'};}
  if(needOrg){needOrg=false;return {...item,kind:'org'};}
  if(!started&&nameReady&&s.length<=120)return {...item,kind:'contact'};
  return {...item,kind:section?'text':'text'};
 });
}
export function layoutCvPage(items){
 const parts=items.filter(x=>typeof x.str==='string'&&x.str.trim()&&Number.isFinite(x.transform?.[4])&&Number.isFinite(x.transform?.[5])).map(x=>({s:x.str.replace(/[\u0000\u00ad\u200b\ufeff]/gu,'').trim(),x:x.transform[4],y:x.transform[5],w:x.width||0,h:x.height||9})).filter(p=>p.s).sort((a,b)=>b.y-a.y||a.x-b.x);
 const rows=[];
 for(const p of parts){let row=rows.at(-1);if(!row||Math.abs(row.y-p.y)>Math.max(2,Math.min(p.h,row.h)*.28)){row={y:p.y,h:p.h,p:[]};rows.push(row);}row.p.push(p);}
 const out=[];let previous;let flowSection=false;
 for(const row of rows){const p=row.p.sort((a,b)=>a.x-b.x),first=p[0],last=p.at(-1),full=p.map((v,i)=>{if(!i)return v.s;const prev=p[i-1],gap=v.x-prev.x-prev.w;return (gap>35&&isDate(prev.s)?'  ':gap<0.8&&v.s!=='•'&&!prev.s.endsWith('•')?'':' ')+v.s;}).join('');
  const bullet=marker.test(full),heading=isHeading(full),entry=p.length>1&&isDate(first.s),bodyX=bullet&&p.length>1&&/^[•▪‣◦●]$/.test(first.s)?p[1].x:first.x;
  const delta=previous?previous.y-row.y:0;
  const continuation=Boolean(previous?.bullet&&!bullet&&!heading&&!entry&&delta<Math.max(17,row.h*1.9)&&Math.abs(first.x-previous.bodyX)<5);
  if(heading)flowSection=/^(summary|professional summary|profile|personal profile|objective|profil|kurzprofil|zusammenfassung|skills|technical skills|tools|werkzeuge|kenntnisse|kompetenzen)\s*:?$/iu.test(full);
  const flow=Boolean(flowSection&&previous&&!previous.heading&&!entry&&!heading&&!bullet&&delta<Math.max(18,row.h*2)&&Math.abs(first.x-previous.x)<4&&previous.lastX-previous.x>260);
  if(continuation||flow){out[out.length-1]+=' '+full;previous={...previous,y:row.y,lastX:last.x+last.w};continue;}
  if(previous&&(heading||entry||delta>Math.max(28,row.h*2.8)))out.push('');
  out.push(full);previous={y:row.y,x:first.x,bullet,bodyX,heading,lastX:last.x+last.w};
 }
 return out.join('\n');
}
