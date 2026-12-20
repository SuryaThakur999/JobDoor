import {layoutCvPage} from '@/lib/cv-layout.mjs';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export async function readCv(file:File):Promise<string>{
 if(!file.size||file.size>10_000_000)throw new Error('size');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(!file.name.toLowerCase().endsWith('.pdf')){
  try{if(!file.name.toLowerCase().endsWith('.txt'))throw new Error('format');const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();if(text.length<25)throw new Error('no_text');if(text.length>60_000)throw new Error('size');return text;}finally{bytes.fill(0);}
 }
 if(!new TextDecoder().decode(bytes.subarray(0,8)).startsWith('%PDF-')){bytes.fill(0);throw new Error('format');}
 const {GlobalWorkerOptions,getDocument}=await import('pdfjs-dist');GlobalWorkerOptions.workerSrc=workerSrc;
 const task=getDocument({data:bytes,disableFontFace:true,useSystemFonts:true,useWasm:false,enableXfa:false,disableAutoFetch:true,disableStream:true,stopAtErrors:true,verbosity:0});
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
   const text=await Promise.race([ (async()=>{
    const doc=await task.promise;if(doc.numPages>10)throw new Error('pages');const pages:string[]=[];
    for(let n=1;n<=doc.numPages;n++){
     const page=await doc.getPage(n),content=await page.getTextContent({includeMarkedContent:true});let items:unknown[]=content.items;if(content.items.some(x=>'str' in x&&x.str.includes('\0'))){const {recoverMarkedLigatures}=await import('./pdf-ligatures');items=await recoverMarkedLigatures(file,n,items);}pages.push(layoutCvPage(items));page.cleanup();
    }
    const text=pages.join('\n').trim();if(text.length>60_000)throw new Error('size');return text;
   })(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),18000);})]);
   if(text.length<25)throw new Error('no_text');return text;
 }finally{if(timer!==undefined)clearTimeout(timer);await task.destroy().catch(()=>{});if(bytes.byteLength)bytes.fill(0);}
}
