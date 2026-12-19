import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

export function publicIPv4(ip) {
  if (isIP(ip)!==4) return false;
  const [a,b,c]=ip.split('.').map(Number);
  return !(a===0 || a===10 || a===127 || a>=224 || (a===169&&b===254) ||
    (a===172&&b>=16&&b<=31) || (a===192&&(b===168||b===0||b===2)) ||
    (a===100&&b>=64&&b<=127) || (a===198&&(b===18||b===19||b===51)) ||
    (a===203&&b===0&&c===113));
}
export async function resolvePublic(raw, resolver=lookup) {
  const url=new URL(raw);
  if(url.protocol!=='https:' || url.username || url.password || (url.port && url.port!=='443') || isIP(url.hostname.replace(/^\[|\]$/g,''))) throw Error('Use a public HTTPS article URL without credentials or a custom port.');
  const addresses=await resolver(url.hostname,{all:true,family:4});
  if(!addresses.length || addresses.some(a=>!publicIPv4(a.address))) throw Error('Private or reserved network addresses are blocked.');
  return {url,address:addresses[0].address};
}
export function extractText(html) {
  const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
  return html.replace(/<(script|style|nav|footer|header|noscript|head)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<[^>]+>/g,' ').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(_,e)=>{
      if(e[0]!=='#') return entities[e.toLowerCase()]||' ';
      const n=e[1]?.toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1));
      return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';
    }).replace(/\s+/g,' ').trim().slice(0,8000);
}
export async function fetchArticle(raw, redirects=0) {
  if(redirects>3) throw Error('Too many redirects.');
  const {url,address}=await resolvePublic(raw);
  const response=await new Promise((resolve,reject)=>{
    const req=https.get(url,{lookup:(_host,opts,cb)=>opts?.all?cb(null,[{address,family:4}]):cb(null,address,4),
      headers:{'User-Agent':'TruthLayer/1.0 (article review)','Accept':'text/html,text/plain'}},res=>{
      if([301,302,303,307,308].includes(res.statusCode)) { res.resume(); return resolve({redirect:res.headers.location}); }
      if(res.statusCode!==200 || !/text\/(html|plain)/i.test(res.headers['content-type']||'')) {res.resume(); return reject(Error('Article is unavailable or is not HTML.'));}
      let size=0; const chunks=[];
      res.on('data',c=>{size+=c.length; if(size>1000000) {req.destroy(Error('Article is too large.'));} else chunks.push(c);});
      res.on('end',()=>resolve({body:Buffer.concat(chunks).toString('utf8')}));
      res.on('error',reject);
    });
    req.setTimeout(6000,()=>req.destroy(Error('Article request timed out.')));
    req.on('error',reject);
  });
  if(response.redirect) return fetchArticle(new URL(response.redirect,url).href,redirects+1);
  const html=response.body||'';
  const title=extractText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
  const main=html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || html;
  const text=extractText(main);
  if(text.length<80) throw Error('Insufficient readable article text.');
  return {url:url.href,title,text};
}
