const bullet=/^\s*[-*•▪‣◦●]\s+/u;
const fold=x=>x.normalize('NFKC').toLocaleLowerCase('en').replace(/\s+/gu,' ').trim();
const bare=x=>fold(x.replace(bullet,''));
export const linesOf=x=>String(x??'').replace(/\r\n?/gu,'\n').replace(/\t/gu,'  ').split('\n');
export function tailorCv(input,matches){
 const text=linesOf(input);const quotes=[...new Set(matches.map(x=>bare(String(x.cv??''))).filter(x=>x.length>=12))];
 const lines=text.map((value,i)=>{const normalized=bare(value);const score=i>0&&normalized.length>=12?quotes.reduce((n,q)=>n+Number(normalized===q||(` ${normalized} `).includes(` ${q} `)),0):0;return {value,score,i};});
 for(let i=1;i<lines.length;){
   if(!bullet.test(lines[i].value)){i++;continue;}
   let j=i+1;while(j<lines.length&&bullet.test(lines[j].value))j++;
   // Only reorder complete lists bounded by whitespace/end. Keep uncertain line wraps in place.
   if(j-i>1&&(j===lines.length||!lines[j].value.trim()))lines.splice(i,j-i,...lines.slice(i,j).sort((a,b)=>Number(b.score>0)-Number(a.score>0)||a.i-b.i));
   i=j;
 }
 return {lines,highlighted:lines.filter(x=>x.score>0).length,reordered:lines.some((x,i)=>x.i!==i)};
}
export function intakeListing(input){try{const u=new URL(input);if(u.protocol!=='https:'||u.username||u.password||u.port||!['arbeitnow.com','www.arbeitnow.com'].includes(u.hostname)||!/^\/jobs\/[\w%/-]+$/u.test(u.pathname))return '';return `${u.origin}${u.pathname}`;}catch{return '';}}
export function kitFilename(job,part,ext){const slug=String(job).normalize('NFKD').replace(/\p{Mark}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,72);return `${part}${slug?'-'+slug:''}.${ext}`;}
