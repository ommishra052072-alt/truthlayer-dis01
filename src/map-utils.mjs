export function validCoordinates(lat,lon) {
  if(lat===null||lon===null||lat===undefined||lon===undefined||String(lat).trim()===''||String(lon).trim()==='') return null;
  const a=Number(lat),b=Number(lon);
  return Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180?{lat:a,lon:b}:null;
}
export function googleMapsUrl(lat,lon) {
  const point=validCoordinates(lat,lon);
  if(!point) return null;
  const url=new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api','1');
  url.searchParams.set('query',point.lat+','+point.lon);
  return url.href;
}
export function googlePlaceSearch(name) {
  if(typeof name!=='string'||!name.trim()) return null;
  const url=new URL('https://www.google.com/maps/search/');
  url.searchParams.set('api','1');
  url.searchParams.set('query',name.trim().slice(0,100));
  return url.href;
}
