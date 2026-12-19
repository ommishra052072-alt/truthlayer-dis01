import { createHash, timingSafeEqual } from 'node:crypto';

const digest=value=>createHash('sha256').update(value).digest();
export function createAccessControl(env=process.env) {
  const user=env.TRUTHLAYER_USERNAME||'reviewer';
  const password=env.TRUTHLAYER_PASSWORD||'';
  const required=env.TRUTHLAYER_REQUIRE_AUTH==='true';
  if((required||password) && (password.length<16 || user.includes(':'))) {
    throw Error('Set a valid TRUTHLAYER_USERNAME and a TRUTHLAYER_PASSWORD of at least 16 characters.');
  }
  const enabled=required||!!password;
  const expected=digest(user+':'+password);
  const failures=new Map();
  return (req,res,next)=>{
    if(!enabled) return next();
    const auth=req.headers.authorization||'';
    let supplied='';
    if(/^Basic [A-Za-z0-9+/]+=*$/i.test(auth) && auth.length<2048) supplied=Buffer.from(auth.slice(6),'base64').toString('utf8');
    if(supplied && timingSafeEqual(digest(supplied),expected)) return next();
    const key=req.socket.remoteAddress||'unknown', now=Date.now();
    let entry=failures.get(key);
    if(!entry || now-entry.start>60000) entry={start:now,count:0};
    entry.count++;
    if(failures.size>=1000 && !failures.has(key)) failures.clear();
    failures.set(key,entry);
    res.setHeader('Cache-Control','no-store');
    if(entry.count>30) {res.writeHead(429,{'Retry-After':'60'});return res.end('Too many attempts.');}
    res.writeHead(401,{'WWW-Authenticate':'Basic realm="TruthLayer", charset="UTF-8"'});
    res.end('Authentication required.');
  };
}
