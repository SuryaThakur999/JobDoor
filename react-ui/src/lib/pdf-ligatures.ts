import {PDFArray,PDFDocument,PDFRawStream,decodePDFRawStream} from 'pdf-lib';
// Only substitute the PDF author's explicit ligature expansion. Never guess spelling.
export async function recoverMarkedLigatures(file:File,pageNumber:number,items:unknown[]):Promise<unknown[]>{
 const buffer=new Uint8Array(await file.arrayBuffer());
 try{
  const pdf=await PDFDocument.load(buffer,{updateMetadata:false,throwOnInvalidObject:true});
  const content=pdf.getPage(pageNumber-1).node.Contents();
  const streams=content instanceof PDFArray?content.asArray().map(x=>pdf.context.lookup(x)):[content];
  const actions:string[]=[];let examined=0;
  for(const stream of streams){
   if(!(stream instanceof PDFRawStream))throw Error('unreadable_text');
   const raw=decodePDFRawStream(stream).decode();examined+=raw.byteLength;if(examined>5_000_000)throw Error('unreadable_text');
   const text=new TextDecoder('latin1').decode(raw);
   const markers=[...text.matchAll(/\/ActualText\s*\((ff|fi|fl|ffi|ffl|ft|st)\)\s*>>\s*BDC\b(?:(?!\b(?:BDC|BMC|EMC)\b)[\s\S]){0,160}?\bTj\s*EMC\b/gu)];
   if((text.match(/\/ActualText\b/gu)||[]).length!==markers.length)throw Error('unreadable_text');
   actions.push(...markers.map(x=>x[1]));
  }
  const sub=items.flatMap((obj,i)=>{
   const x=obj as {str?:string};if(!x.str?.includes('\0'))return [];
   const prev=items[i-1] as {type?:string;tag?:string}|undefined,next=items[i+1] as {type?:string}|undefined;
   if(x.str!=='\0'||prev?.type!=='beginMarkedContentProps'||prev.tag!=='Span'||next?.type!=='endMarkedContent')throw Error('unreadable_text');return [i];
  });
  if(!sub.length||sub.length!==actions.length)throw Error('unreadable_text');
  const fixes=new Map(sub.map((pos,i)=>[pos,actions[i]]));
  return items.map((item,i)=>fixes.has(i)?{...(item as object),str:fixes.get(i)}:item);
 }finally{buffer.fill(0);}
}
