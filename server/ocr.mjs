import { createWorker } from 'tesseract.js';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
export function imageBytes(base64) {
  if(typeof base64!=='string' || base64.length>7000000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw Error('Invalid image data.');
  const b=Buffer.from(base64,'base64');
  const png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const webp=b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
  if(!png&&!jpg&&!webp) throw Error('Use a PNG, JPEG or WEBP image.');
  return b;
}
export async function extractImage(base64,language='English') {
  const bytes=imageBytes(base64);
  const lang={English:'eng',Hindi:'hin',Marathi:'mar'}[language]||'eng';
  const langPath=require('@tesseract.js-data/'+lang).langPath;
  const worker=await createWorker(lang,1,{langPath,cacheMethod:'none',gzip:true});
  let timer;
  try {
    const result=await Promise.race([worker.recognize(bytes),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('OCR timed out.')),30000);})]);
    if(!result.data.text.trim()) throw Error('No readable text found.');
    return result.data.text.trim().slice(0,4000);
  } finally {clearTimeout(timer);await worker.terminate();}
}
