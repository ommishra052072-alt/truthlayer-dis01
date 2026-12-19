export function locationGroups(reports=[]) {
  const groups=new Map();
  for(const r of locatedReports(reports)) {
    const key=r.location.lat+','+r.location.lon;
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(r);
  }
  return [...groups.values()];
}
export function locatedReports(reports=[]) {
  return reports.filter(r=>!r.demo && Number.isFinite(r.location?.lat) && Number.isFinite(r.location?.lon)
    && Math.abs(r.location.lat)<=90 && Math.abs(r.location.lon)<=180);
}
export function comparisonRows(report) {
  const evidence=Array.isArray(report.evidence)?report.evidence:[];
  return (Array.isArray(report.sources)?report.sources:[]).map(source=>{
    const matches=evidence.filter(e=>e?.id===source.id && ['supports','contradicts','context'].includes(e.relation));
    return {source,assessments:matches};
  });
}
export function timelineEvents(reports=[], {includeDemo=false}={}) {
  const events=[],seen=new Set();
  const add=(key,date,type,details)=>{
    const time=Date.parse(date);
    if(!Number.isFinite(time)||seen.has(key)) return;
    seen.add(key); events.push({key,time,type,...details});
  };
  for(const r of reports) {
    if(r.demo && !includeDemo) continue;
    add('report:'+r.id,r.createdAt,'report',{report:r});
    for(const s of (Array.isArray(r.sources)?r.sources:[])) {
      if(!s.url) continue;
      add('source:'+s.url+':'+s.publishedAt,s.publishedAt,s.kind==='Article'?'indexed':'published',{source:s});
    }
  }
  return events.sort((a,b)=>b.time-a.time || a.key.localeCompare(b.key));
}
