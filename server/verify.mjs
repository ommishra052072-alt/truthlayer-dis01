import { randomUUID } from 'node:crypto';
import {mapsEmbedKey,mapsEmbedUrl} from './maps.mjs';
import { fetchArticle } from './article.mjs';
import { analyse } from './analysis.mjs';
import { extractImage } from './ocr.mjs';
import { openStore, groupReports } from './store.mjs';
import { searchSources, keywords, relevant } from './search.mjs';
import { createLimiter } from './limits.mjs';
const acquire=createLimiter();
let store;
const getStore=()=>store ||= openStore();

const decode = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e) => {
  const names = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
  if (e[0] !== '#') return names[e.toLowerCase()] || '';
  const n = e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2),16) : Number(e.slice(1));
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
}).trim();
const tag = (xml, name) => decode(xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'))?.[1] || '');
export function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,8).map(([, item]) => ({
    name: tag(item,'title'), url: tag(item,'link'), publisher: tag(item,'source'), publishedAt: tag(item,'pubDate'), kind:'Related headline'
  })).filter(s => { try { return new URL(s.url).protocol === 'https:' && s.name; } catch { return false; } });
}
export function validateInput(body) {
  if (!body || !['text','url','image'].includes(body.inputType) || typeof body.content !== 'string' || !body.content.trim() || body.content.length > 4000) return 'Provide a claim, URL or image name of up to 4000 characters.';
  if (body.inputType === 'url') {
    try { const url=new URL(body.content); if(url.protocol!=='https:' || url.username || url.password || url.port) throw Error(); } catch { return 'Enter a public HTTPS URL without credentials or a custom port.'; }
  }
  return null;
}
export async function verify(body, fetcher = fetch, articleFetcher = fetchArticle) {
  const error = validateInput(body);
  if (error) throw Object.assign(new Error(error), {status:400});
  const content = body.content.trim();
  const language=['English','Hindi','Marathi'].includes(body.language)?body.language:'English';
  const reasons = ['Source dates, independence and context require human review.'];
  let sources = [];
  let retrieval = 'No article evidence was retrieved.';
  let claim=content;
  if(body.inputType==='image') throw Object.assign(Error('Extract and review image text before submitting it.'),{status:400});
  if(body.inputType==='url') {
    try { const article=await articleFetcher(content); claim=((article.title||'')+' '+article.text).trim().slice(0,4000); }
    catch { reasons.push('The submitted article could not be retrieved safely.'); }
  }
  if (body.inputType === 'text' || claim!==content) {
    try {
      sources=await searchSources(claim,fetcher);
      if(sources.length) retrieval='Article search returned related articles for review.';
    } catch { /* Try the headline feed below. */ }
  }
  if ((body.inputType === 'text' || claim!==content) && !sources.length) {
    try {
      const url = new URL('https://news.google.com/rss/search');
      url.searchParams.set('q', keywords(claim).slice(0,6).join(' ') || claim.slice(0,100));
      url.searchParams.set('hl','en-IN'); url.searchParams.set('gl','IN'); url.searchParams.set('ceid','IN:en');
      const res = await fetcher(url, {signal:AbortSignal.timeout(8000)});
      if (!res.ok) throw Error(`HTTP ${res.status}`);
      const reader = res.body.getReader(); let size=0; const chunks=[];
      while (true) { const {done,value}=await reader.read(); if(done) break; size+=value.length; if(size>1000000) { await reader.cancel(); throw Error('Feed too large'); } chunks.push(Buffer.from(value)); }
      sources = parseFeed(Buffer.concat(chunks).toString('utf8')).filter(s=>relevant(s.name,claim));
      retrieval = sources.length ? 'Retrieved related Google News RSS headlines. Their articles have not been independently checked.' : 'The news feed returned no related headlines.';
    } catch { retrieval = 'News search is unavailable. No evidence could be retrieved.'; }
  }
  sources=await Promise.all(sources.slice(0,4).map(async (s,i)=>{
    const source={...s,id:'S'+(i+1)};
    try { if(new URL(s.url).hostname==='news.google.com') return source;
      const article=await articleFetcher(s.url); return {...source,url:article.url,text:article.text.slice(0,5000)}; }
    catch { return source; }
  }));
  let review=null;
  if(sources.filter(s=>s.text).length>=2) {
    try { review=await analyse(claim,sources,language,fetcher); }
    catch { reasons.push('AI analysis was unavailable.'); }
  }
  if(process.env.TRUTHLAYER_ENABLE_AI!=='true' || !process.env.GEMINI_API_KEY) reasons.push('AI analysis is not enabled or configured.');
  if(sources.filter(s=>s.text).length<2) reasons.push('Fewer than two readable source articles were retrieved.');
  const evidence=review?.evidence||[];
  const publicSources=sources.map(({text,...s})=>({...s,readable:!!text}));
  const location=body.location && typeof body.location.name==='string' && body.location.name.trim()
    ? {name:body.location.name.trim().slice(0,100),lat:Number(body.location.lat),lon:Number(body.location.lon)} : null;
  if(location && (body.location.lat==null || body.location.lon==null || String(body.location.lat).trim()==='' || String(body.location.lon).trim()==='' || !Number.isFinite(location.lat) || !Number.isFinite(location.lon) || Math.abs(location.lat)>90 || Math.abs(location.lon)>180)) { delete location.lat; delete location.lon; }
  return {id:`RPT-${randomUUID()}`, claim:(review?.claim||claim).slice(0,4000), status:review?.status||'Unverified',
    summary:review?.summary||retrieval, reasons:[...reasons,...(review?.uncertainty||[])], sources:publicSources, evidence,
    aiUsed:!!review, language, location, demo:body.demo===true, createdAt:new Date().toISOString()};
}
export async function apiMiddleware(req,res,next) {
  const path=req.url?.split('?')[0];
  if (!['/api/verify','/api/ocr','/api/reports','/api/map-settings','/api/map-embed'].includes(path)) return next();
  const send = (status,data) => { res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(data)); };
  if(req.headers.origin) {
    try { if(new URL(req.headers.origin).host!==req.headers.host) return send(403,{error:'Cross-origin requests are blocked.'}); }
    catch {return send(403,{error:'Invalid origin.'});}
  }
  if(path==='/api/map-settings') {
    return req.method==='GET'?send(200,{googleMapsEmbedAvailable:!!mapsEmbedKey()}):send(405,{error:'Use GET.'});
  }
  if(path==='/api/map-embed') {
    if(req.method!=='GET') return send(405,{error:'Use GET.'});
    if(!mapsEmbedKey()) return send(503,{error:'Google Maps preview is not configured.'});
    const params=new URL(req.url,'http://localhost').searchParams;
    const url=mapsEmbedUrl(params.get('lat'),params.get('lon'));
    return url?send(200,{url}):send(400,{error:'Invalid coordinates.'});
  }
  if(path==='/api/reports' && req.method==='GET') {
    try {const reports=getStore().list(); return send(200,{reports,groups:groupReports(reports).map(g=>g.map(r=>r.id))});}
    catch {return send(500,{error:'Report storage unavailable.'});}
  }
  if(path==='/api/reports') return send(405,{error:'Use GET.'});
  if (req.method !== 'POST') return send(405,{error:'Use POST.'});
  if(!req.headers['content-type']?.toLowerCase().startsWith('application/json')) return send(415,{error:'Use application/json.'});
  const release=acquire(req.socket.remoteAddress||'local');
  if(!release) return send(429,{error:'Too many requests. Try again shortly.'});
  try {
    const chunks=[]; let size=0; const limit=path==='/api/ocr'?7001000:16000;
    for await (const chunk of req) { size+=chunk.length; if(size>limit) return send(413,{error:'Request too large.'}); chunks.push(chunk); }
    const raw=Buffer.concat(chunks).toString('utf8');
    let body; try { body=JSON.parse(raw); } catch { return send(400,{error:'Invalid JSON.'}); }
    if(path==='/api/ocr') {
      try { return send(200,{text:await extractImage(body.image,body.language)}); }
      catch(e) { return send(422,{error:e.message}); }
    }
    if(path!=='/api/verify') return send(405,{error:'Use GET.'});
    const report=await verify(body);
    getStore().save(report);
    send(200,report);
  } catch (error) { if(!res.destroyed) send(error.status || 500,{error:error.status ? error.message : 'Verification or storage failed.'}); }
  finally {release();}
}
