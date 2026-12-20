import {PDFDocument,rgb,type PDFFont,type RGB} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import sans from '@/assets/DejaVuSans.ttf?inline';
import sansBold from '@/assets/DejaVuSans-Bold.ttf?inline';
import serif from '@/assets/DejaVuSerif.ttf?inline';
import serifBold from '@/assets/DejaVuSerif-Bold.ttf?inline';
import {cvBlocks} from '@/lib/cv-layout.mjs';
export type KitLine={value:string;score?:number};
export type CvTheme='continental'|'classic'|'modern';
const paper:[number,number]=[595.28,841.89];
const layouts={continental:{margin:40,body:9.65,lead:12.3,name:24,head:10.1,family:'serif',accent:rgb(.20,.25,.32)},classic:{margin:48,body:10.2,lead:14.5,name:24,head:10.5,family:'serif',accent:rgb(.13,.15,.17)},modern:{margin:45,body:10,lead:14.5,name:28,head:10.6,family:'sans',accent:rgb(.12,.30,.40)}} as const;
const ink=rgb(.10,.11,.13),muted=rgb(.31,.34,.38),hair=rgb(.66,.69,.73);
const bytes=new Map<string,Uint8Array>();
function decode(data:string){let cached=bytes.get(data);if(!cached){const at=data.indexOf(',');cached=Uint8Array.from(atob(data.slice(at+1)),c=>c.charCodeAt(0));bytes.set(data,cached);}return cached;}
function wrap(txt:string,font:PDFFont,size:number,width:number){
 if(!txt.trim())return [''];
 const words=txt.trim().split(/\s+/u),lines:string[]=[];let current='';
 for(const word of words){
   if(font.widthOfTextAtSize(word,size)>width){if(current)lines.push(current);current='';for(const ch of word){if(current&&font.widthOfTextAtSize(current+ch,size)>width){lines.push(current);current='';}current+=ch;}continue;}
   const next=current?`${current} ${word}`:word;
   if(current&&font.widthOfTextAtSize(next,size)>width){lines.push(current);current=word;}else current=next;
 }
 if(current)lines.push(current);return lines;
}
export async function makeApplicationPdf(title:string,body:KitLine[],cv=false,theme:CvTheme='continental'):Promise<ArrayBuffer>{
 const style=cv?layouts[theme]:layouts.modern;const doc=await PDFDocument.create();doc.setTitle(title);doc.setCreator('JobDoor');doc.setLanguage(/^Lebenslauf/.test(title)?'de':'en');doc.registerFontkit(fontkit);
 const serifFace=style.family==='serif';const regular=await doc.embedFont(decode(serifFace?serif:sans),{subset:true}),bold=await doc.embedFont(decode(serifFace?serifBold:sansBold),{subset:true});
 const all=new Map([[regular,new Set(regular.getCharacterSet())],[bold,new Set(bold.getCharacterSet())]]);
 const safe=(value:string,font:PDFFont)=>{const s=value.replace(/[\u0000\u00ad\u200b\ufeff]/gu,'').normalize('NFC');if(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Devanagari}\p{Mark}]/u.test(s)||[...s].some(c=>!all.get(font)!.has(c.codePointAt(0)!)))throw Error('glyphs');return s;};
 const m=style.margin,w=paper[0]-2*m;let page=doc.addPage(paper),y=paper[1]-m-15;
 const next=()=>{page=doc.addPage(paper);y=paper[1]-m-13;};
 const reserve=(n:number)=>{if(y-n<m&&y<paper[1]-m-25)next();};
 const rule=(x:number,to:number,at:number,color=hair,thickness=.55)=>{if(to>x)page.drawLine({start:{x,y:at},end:{x:to,y:at},thickness,color});};
 const set=(t:string,x:number,at:number,font:PDFFont,size:number,color=ink)=>page.drawText(t,{x,y:at,font,size,color});
 const text=(raw:string,{offset=0,font=regular,size=style.body,lead=style.lead,color=ink,center=false}: {offset?:number;font?:PDFFont;size?:number;lead?:number;color?:RGB;center?:boolean}={})=>{
  const ls=wrap(safe(raw,font),font,size,w-offset);if(ls.length<=3)reserve(ls.length*lead);for(const l of ls){if(y<m)next();const x=center?m+(w-font.widthOfTextAtSize(l,size))/2:m+offset;set(l,x,y,font,size,color);y-=lead;}
 };
 if(!cv){for(const row of body){if(row.value.trim())text(row.value);else y-=7;}}
 else{
  const blocks: (KitLine&{kind:string;date?:string;role?:string})[]=cvBlocks(body);let prevKind='',inEntry=false,offsetEntry=0;
  const rail=Math.min(125,Math.max(103,...blocks.filter(r=>r.kind==='entry').map(r=>regular.widthOfTextAtSize(safe(r.date!,regular),9.1)+10)));
  for(let index=0;index<blocks.length;index++){const row=blocks[index];const v=row.value,kind=row.kind;
   if(kind==='space'){if(prevKind!=='space'&&y<paper[1]-m-22)y-=4;prevKind=kind;continue;}
   if(kind==='name'){text(v,{font:bold,size:style.name,lead:style.name+7,color:style.accent,center:theme==='classic'});y-=2;}
   else if(kind==='contact'){text(v,{size:9.5,lead:13,color:muted,center:theme==='classic'});}
   else if(kind==='section'){
    reserve(50);y-=prevKind==='space'?5:9;const heading=safe(v,bold);
    if(theme==='continental'){const at=y+style.head*.38,span=bold.widthOfTextAtSize(heading,style.head);rule(m,m+7,at,style.accent,.65);rule(m+24+span,m+w,at,style.accent,.65);set(heading,m+12,y,bold,style.head,style.accent);y-=18;}
    if(theme==='classic'){set(heading,m,y,bold,style.head);rule(m,m+w,y-5,style.accent,.66);y-=21;}
    if(theme==='modern'){page.drawRectangle({x:m,y:y-3,width:3,height:14,color:style.accent});set(heading,m+10,y,bold,style.head,style.accent);y-=21;}
    inEntry=false;offsetEntry=0;
   }else if(kind==='entry'){
    const dt=safe(row.date!,regular),role=safe(row.role!,bold);
    offsetEntry=theme==='continental'&&regular.widthOfTextAtSize(dt,9.1)<rail-6?rail:0;
    let group=30;for(const child of blocks.slice(index+1)){if(['entry','date','section'].includes(child.kind))break;if(child.kind==='space'){group+=4;continue;}const b=child.kind==='bullet';const f=child.score||child.kind==='org'?bold:regular;group+=wrap(safe(child.value,f),f,style.body,w-offsetEntry-(b?18:0)).length*style.lead;}
    reserve(group<210?Math.max(43,group-8):43);if(!['section','space'].includes(prevKind))y-=5;
    if(offsetEntry){set(dt,m,y,regular,9.1,muted);text(role,{offset:offsetEntry,font:bold,size:10.3});}
    else{text(dt,{size:9.1,lead:12,color:muted});text(role,{font:bold,size:10.3});}inEntry=true;
   }else if(kind==='date'){reserve(42);text(v,{size:9.1,lead:12,color:muted});inEntry=true;offsetEntry=0;}
   else if(kind==='org'){text(v,{offset:offsetEntry,font:bold,size:9.6,color:muted});}
   else if(kind==='bullet'){
    const raw=v.replace(/^([-*•▪‣◦●])\s+/u,'');const bullet=v[0],offset=theme==='continental'&&inEntry&&offsetEntry?offsetEntry+1:2;
    const f=row.score?bold:regular,lines=wrap(safe(raw,f),f,style.body,w-offset-13);if(lines.length<4)reserve(lines.length*style.lead);if(y<m)next();set(safe(bullet,regular),m+offset,y,regular,style.body);
    for(const l of lines){if(y<m)next();set(l,m+offset+13,y,f,style.body);y-=style.lead;}
   }else{text(v,{font:row.score?bold:regular});}
   prevKind=kind;
  }
 }
 const result=await doc.save();return Uint8Array.from(result).buffer;
}
