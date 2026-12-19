import React,{useMemo,useState} from 'react';
import {ExternalLink,Clock3} from 'lucide-react';
import {locatedReports,comparisonRows,timelineEvents} from './intelligence-data.mjs';
import IncidentMap from './IncidentMap.jsx';

function safeUrl(value) {
  try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;} catch {return null;}
}
function SourceLink({source}) {
  const href=safeUrl(source?.url);
  return href?<a href={href} target="_blank" rel="noreferrer">{source.name||href} <ExternalLink size={13}/></a>:<span>{source?.name||'Source'}</span>;
}
export function EvidenceComparison({report,tx}) {
  const rows=comparisonRows(report);
  const columns=[['supports','Supports'],['contradicts','Contradicts'],['context','Context'],['unassessed','Not assessed']];
  return <section className="evidence-comparison">
    <h4>{tx('Evidence comparison')}</h4>
    <p className="view-note">{tx('Relations reflect the recorded AI assessment and require human review.')}</p>
    {!rows.length?<p className="view-note">{tx('No sources retrieved.')}</p>:<div className="comparison-grid">{columns.map(([relation,label])=>{
      const entries=rows.flatMap(row=>relation==='unassessed'?(row.assessments.length?[]:[{source:row.source}]):row.assessments.filter(e=>e.relation===relation).map(e=>({source:row.source,reason:e.reason})));
      return <div className={'comparison-column '+relation} key={relation}><b>{tx(label)} · {entries.length}</b>
        {entries.length?entries.map((entry,i)=><article key={i}><SourceLink source={entry.source}/><small>{entry.source.id} · {entry.source.readable?tx('Text retrieved'):tx('Headline only')}</small>{entry.reason&&<p>{entry.reason}</p>}</article>):<small>{tx('No sources in this category.')}</small>}
      </div>;
    })}</div>}
  </section>;
}
export function IncidentTimeline({reports,tx,includeDemo=false}) {
  const events=useMemo(()=>timelineEvents(reports,{includeDemo}),[reports,includeDemo]);
  const labels={report:'Report submitted',published:'Source published',indexed:'Article indexed'};
  return <section className="panel intelligence-panel timeline-panel">
    <div className="panel-head"><div><b>{tx('Incident timeline')}</b><small>{tx('Recorded report and source dates')}</small></div><Clock3 size={19}/></div>
    {events.length?<ol className="incident-timeline">{events.map(e=><li key={e.key}>
      <time dateTime={new Date(e.time).toISOString()}>{new Date(e.time).toLocaleString()}</time>
      <b>{tx(e.type=== 'report' && e.report.demo ? 'Demo report saved' : labels[e.type])}</b>
      {e.type==='report'?<p>{e.report.claim}</p>:<SourceLink source={e.source}/>}
    </li>)}</ol>:<p className="view-note">{tx('No dated events available.')}</p>}
    <p className="view-note">{tx('Dates describe records and sources. They may differ from the time of the incident.')}</p>
  </section>;
}
export function IncidentWorkspace({reports,groups,onOpen,tx}) {
  const real=useMemo(()=>reports.filter(r=>!r.demo),[reports]);
  const [activeId,setActiveId]=useState('');
  const active=real.find(r=>r.id===activeId)||locatedReports(real)[0]||real[0];
  const related=useMemo(()=>{
    if(!active) return [];
    const ids=groups.find(g=>g.includes(active.id))||[active.id];
    return real.filter(r=>ids.includes(r.id));
  },[active,groups,real]);
  return <div className="incident-workspace">
    <IncidentMap reports={real} selectedId={active?.id} onSelect={setActiveId} onOpen={onOpen} tx={tx}/>
    <section className="panel intelligence-panel">
      <div className="panel-head"><div><b>{tx('Incident review')}</b><small>{tx('Select a report to review related records.')}</small></div></div>
      <div className="view-note">
        {real.length?<><label>{tx('Report')}<select value={active?.id||''} onChange={e=>setActiveId(e.target.value)}>{real.map(r=><option key={r.id} value={r.id}>{r.location?.name||r.id} · {r.claim.slice(0,65)}</option>)}</select></label>
          <p>{tx('Similar reports are grouped automatically and need human review.')}</p>
          <button type="button" className="secondary-btn" onClick={()=>onOpen(active)}>{tx('Open report')}</button></>:<p>{tx('No reports available yet.')}</p>}
      </div>
    </section>
    <IncidentTimeline reports={related} tx={tx}/>
  </div>;
}
