// Coverage of the minimum two readable source hosts, not a truth probability.
export function evidenceCoverage(sources=[]) {
  const hosts=new Set();
  for(const source of sources) {
    if(!source?.readable) continue;
    try {
      const url=new URL(source.url);
      if(url.protocol==='https:'||url.protocol==='http:') hosts.add(url.hostname.toLowerCase().replace(/^www\./,''));
    } catch {}
  }
  const count=Math.min(hosts.size,2);
  return {percent:count*50,count,required:2};
}
