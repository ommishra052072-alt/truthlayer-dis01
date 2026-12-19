import React,{useEffect,useMemo,useRef,useState} from 'react';
import L from 'leaflet';
import {feature} from 'topojson-client';
import atlas from 'world-atlas/countries-110m.json';
import 'leaflet/dist/leaflet.css';
import {MapPin,ExternalLink,Clock3} from 'lucide-react';
import {locatedReports,locationGroups,comparisonRows,timelineEvents} from './intelligence-data.mjs';

const countries=feature(atlas,atlas.objects.countries);
countries.features=countries.features.filter(c=>c.id!=='010');
function safeUrl(value) {
  try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;} catch {return null;}
}
function SourceLink({source}) {
  const href=safeUrl(source?.url);
  return href?<a href={href} target="_blank" rel="noreferrer">{source.name||href} <ExternalLink size={13}/></a>:<span>{source?.name||'Source'}</span>;
}
export function IncidentMap({reports,selectedId,onSelect,onOpen,tx}) {
  const container=useRef(null),map=useRef(null),markers=useRef(null),tiles=useRef(null);
  const points=useMemo(()=>locatedReports(reports),[reports]);
  const [street,setStreet]=useState(false);
  const choose=useRef(onSelect);
  useEffect(()=>{choose.current=onSelect;},[onSelect]);
  useEffect(()=>{
    const instance=L.map(container.current,{minZoom:1,maxZoom:18,worldCopyJump:false}).setView([20,0],2);
    map.current=instance;
    L.geoJSON(countries,{style:{color:'#74959e',weight:0.7,fillColor:'#b4d4c9',fillOpacity:1},interactive:false}).addTo(instance);
    markers.current=L.layerGroup().addTo(instance);
    const observer=new ResizeObserver(()=>instance.invalidateSize());
    observer.observe(container.current);
    return ()=>{observer.disconnect();instance.remove();map.current=null;markers.current=null;tiles.current=null;};
  },[]);
  useEffect(()=>{
    const instance=map.current;
    if(!instance) return;
    instance.setMaxZoom(street?18:8);
    if(street) {
      tiles.current=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19
      }).addTo(instance);
    } else if(tiles.current) {tiles.current.remove();tiles.current=null;}
    return ()=>{if(tiles.current){tiles.current.remove();tiles.current=null;}};
  },[street]);
  useEffect(()=>{
    const instance=map.current,layer=markers.current;
    if(!instance||!layer) return;
    layer.clearLayers();
    for(const group of locationGroups(points)) {
      const r=group[0], active=group.some(item=>item.id===selectedId);
      const icon=L.divIcon({className:'incident-pin'+(active?' is-selected':''),html:group.length>1?'<b>'+group.length+'</b>':'<span></span>',iconSize:[22,22],iconAnchor:[11,11]});
      L.marker([r.location.lat,r.location.lon],{icon,title:r.location.name||r.claim||'Report',keyboard:true})
        .on('click',()=>choose.current(r.id)).addTo(layer);
    }
  },[points,selectedId]);
  useEffect(()=>{
    const instance=map.current;
    if(!instance) return;
    if(points.length) instance.fitBounds(L.latLngBounds(points.map(r=>[r.location.lat,r.location.lon])),{padding:[28,28],maxZoom:8});
    else instance.setView([20,0],2);
  },[points]);
  const selected=points.find(r=>r.id===selectedId);
  function focus(r) {
    onSelect(r.id);
    map.current?.setView([r.location.lat,r.location.lon],Math.max(map.current.getZoom(),7));
  }
  return <section className="panel intelligence-panel">
    <div className="panel-head"><div><b>{tx('Interactive incident map')}</b><small>{tx('User-supplied locations · unverified')}</small></div><MapPin size={19}/></div>
    <div ref={container} className="incident-map" aria-label={tx('Interactive incident map')}/>
    <div className="map-controls">
      <button type="button" className="secondary-btn" onClick={()=>setStreet(!street)} aria-pressed={street}>{tx(street?'Hide street tiles':'Load street tiles')}</button>
      <small>{tx('Street tiles share the viewed area with OpenStreetMap.')}</small>
    </div>
    {!points.length?<p className="view-note">{tx('No reports have valid coordinates yet. Add a location when submitting a report to show it here.')}</p>:
      <div className="map-report-list">{points.map(r=><button type="button" key={r.id} className={r.id===selectedId?'chosen':''} onClick={()=>focus(r)}><MapPin size={15}/> {r.location.name||r.id} · {new Date(r.createdAt).toLocaleDateString()}</button>)}</div>}
    {selected&&<div className="map-selection"><b>{selected.location.name}</b><p>{selected.claim}</p><button type="button" className="secondary-btn" onClick={()=>onOpen(selected)}>{tx('Open report')}</button></div>}
  </section>;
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
