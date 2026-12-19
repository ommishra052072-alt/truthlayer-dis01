import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { apiMiddleware } from './verify.mjs';
import { createAccessControl } from './auth.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const env=fileURLToPath(new URL('../.env',import.meta.url));
if(existsSync(env)) process.loadEnvFile(env);
if(!existsSync(resolve(root,'index.html'))) throw Error('Run npm run build first.');
const types={'.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const access=createAccessControl({...process.env,TRUTHLAYER_REQUIRE_AUTH:process.env.RENDER_EXTERNAL_HOSTNAME?'true':process.env.TRUTHLAYER_REQUIRE_AUTH});
const allowedHosts=new Set(['localhost','127.0.0.1','[::1]',...(process.env.RENDER_EXTERNAL_HOSTNAME?[process.env.RENDER_EXTERNAL_HOSTNAME.toLowerCase()]:[]),...(process.env.TRUTHLAYER_ALLOWED_HOSTS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean)]);
http.createServer((req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  try {
    if(!allowedHosts.has(new URL('http://'+req.headers.host).hostname.toLowerCase())) {res.writeHead(403);return res.end();}
  } catch {res.writeHead(400);return res.end();}
  if(req.url==='/healthz' && req.method==='GET') {res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok');}
  access(req,res,()=>apiMiddleware(req,res,async()=>{
    try {
      if(!['GET','HEAD'].includes(req.method)) {res.writeHead(405);return res.end();}
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      let path=resolve(root,'.'+pathname);
      if(path!==resolve(root) && !path.startsWith(resolve(root)+sep)) {res.writeHead(403);return res.end();}
      let info; try {info=await stat(path);} catch {}
      if(!info?.isFile()) { if(extname(pathname)) {res.writeHead(404);return res.end();} path=resolve(root,'index.html'); }
      res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');
      if(req.method==='HEAD') return res.end();
      createReadStream(path).on('error',()=>res.destroy()).pipe(res);
    } catch {res.writeHead(400);res.end();}
  }));
}).listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>console.log('TruthLayer production server listening.'));
