const stop=new Set('the and for with from that this near was are has have a an in of to is on a social post claims claim check before sharing after heavy report reports says said please'.split(' '));
export function keywords(claim) {
  return [...new Set((claim.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(w=>w.length>2&&!stop.has(w)))].slice(0,8);
}
export function relevant(title,claim) {
  const keys=keywords(claim);
  const words=new Set(keywords(title).map(w=>w.replace(/s$/,'')));
  return keys.length>0 && keys.filter(w=>words.has(w.replace(/s$/,''))).length>=Math.min(2,keys.length);
}
const xmlDecode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'");
export function parseBingFeed(xml,claim) {
  const tag=(item,name)=>xmlDecode(item.match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>','i'))?.[1]||'').trim();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0,8).flatMap(([,item])=>{
    try {
      const name=tag(item,'title'), wrapper=new URL(tag(item,'link'));
      const target=wrapper.hostname.endsWith('.bing.com') && wrapper.pathname==='/news/apiclick.aspx' ? wrapper.searchParams.get('url') : wrapper.href;
      const url=new URL(target);
      if(url.protocol!=='https:' || !relevant(name,claim)) return [];
      return [{name,url:url.href,publisher:url.hostname.replace(/^www\./,''),publishedAt:tag(item,'pubDate'),kind:'Article'}];
    } catch {return [];}
  });
}
export async function searchSources(claim, fetcher=fetch) {
  const words=keywords(claim).slice(0,6);
  if(!words.length) return [];
  try {
    const bing=new URL('https://www.bing.com/news/search');
    bing.searchParams.set('q',words.join(' '));bing.searchParams.set('format','rss');bing.searchParams.set('mkt','en-IN');
    const res=await fetcher(bing,{signal:AbortSignal.timeout(8000)});
    if(res.ok) {
      const xml=await res.text();
      if(xml.length<1000000) {
        const articles=parseBingFeed(xml,claim);
        if(articles.length) return articles;
      }
    }
  } catch { /* Try GDELT. */ }
  const url=new URL('https://api.gdeltproject.org/api/v2/doc/doc');
  url.searchParams.set('query',words.join(' '));
  url.searchParams.set('mode','artlist');
  url.searchParams.set('format','json');
  url.searchParams.set('maxrecords','8');
  const res=await fetcher(url,{signal:AbortSignal.timeout(8000)});
  if(!res.ok) throw Error('Article search unavailable.');
  const data=await res.json();
  return (data.articles||[]).filter(a=>{try{return new URL(a.url).protocol==='https:' && typeof a.title==='string' && relevant(a.title,claim);}catch{return false;}})
    .map(a=>({name:a.title,url:a.url,publisher:a.domain||new URL(a.url).hostname,
      publishedAt:(a.seendate||'').replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/,'$1-$2-$3T$4:$5:$6Z'),kind:'Article'}));
}
