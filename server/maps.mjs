// Only a dedicated, browser-restricted Maps Embed key may be used here.
export function mapsEmbedKey(env=process.env) {
  const key=env.GOOGLE_MAPS_EMBED_API_KEY?.trim();
  if(!key || !/^AIza[0-9A-Za-z_-]{30,100}$/.test(key)) return null;
  if([env.GEMINI_API_KEY,env.GEMINI_BACKUP_API_KEY,env.TRUTHLAYER_PASSWORD].includes(key)) return null;
  return key;
}
export function mapsEmbedUrl(lat,lon,env=process.env) {
  const key=mapsEmbedKey(env);
  if(!key || lat===null || lon===null || String(lat).trim()==='' || String(lon).trim()==='') return null;
  const a=Number(lat),b=Number(lon);
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180) return null;
  const url=new URL('https://www.google.com/maps/embed/v1/place');
  url.searchParams.set('key',key);
  url.searchParams.set('q',a+','+b);
  url.searchParams.set('zoom','10');
  return url.href;
}
