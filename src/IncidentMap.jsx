import React,{useEffect,useMemo,useState} from 'react';
import {ExternalLink,MapPin,Search,Layers3} from 'lucide-react';
import MapCanvas from './MapCanvas.jsx';
import {locatedReports} from './intelligence-data.mjs';
import {googleMapsUrl} from './map-utils.mjs';

export default function IncidentMap({reports,selectedId,onSelect,onOpen,tx}) {
  const [mode,setMode]=useState('offline'),[available,setAvailable]=useState(false);
  const [query,setQuery]=useState(''),[status,setStatus]=useState('All statuses');
  const [focus,setFocus]=useState(null),[embed,setEmbed]=useState(''),[embedError,setEmbedError]=useState('');
  const all=useMemo(()=>locatedReports(reports),[reports]);
  const points=useMemo(()=>all.filter(r=>(status==='All statuses'||r.status===status)
    && ((r.location.name||'')+' '+(r.claim||'')).toLowerCase().includes(query.toLowerCase().trim())),[all,status,query]);
  const selected=all.find(r=>r.id===selectedId);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/map-settings',{signal:controller.signal}).then(r=>r.ok?r.json():null)
      .then(data=>{if(data) setAvailable(data.googleMapsEmbedAvailable===true);}).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    setEmbed('');setEmbedError('');
    if(mode!=='google'||!selected) return;
    const controller=new AbortController();
    const params=new URLSearchParams({lat:String(selected.location.lat),lon:String(selected.location.lon)});
    fetch('/api/map-embed?'+params,{signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error('Google Maps preview is unavailable.');
      const data=await r.json();
      const url=new URL(data.url);
      if(url.origin!=='https://www.google.com'||!url.pathname.startsWith('/maps/embed/v1/')) throw Error('Invalid map response.');
      return url.href;
    }).then(setEmbed).catch(e=>{if(e.name!=='AbortError') setEmbedError(e.message);});
    return ()=>controller.abort();
  },[mode,selected?.id,selected?.location.lat,selected?.location.lon]);
  function selectReport(r) {
    onSelect(r.id);
    setFocus({lat:r.location.lat,lon:r.location.lon,request:Date.now()});
  }
  return <section className="panel intelligence-panel map-explorer">
    <div className="map-heading">
      <div className="map-heading-icon"><Layers3 size={21}/></div>
      <div><h3>{tx('Interactive incident map')}</h3><p>{tx('User-supplied locations · unverified')}</p></div>
      <span className="map-count">{points.length} {tx('mapped reports')}</span>
    </div>
    <div className="map-layout">
      <div className="map-main">
        <div className="map-modes" aria-label={tx('Map view')}>
          {[['offline','Overview map'],['street','Street map'],['google','Google Maps preview']].filter(([id])=>id!=='google'||available).map(([id,label])=>
            <button type="button" key={id} className={mode===id?'chosen':''} disabled={id==='google'&&!selected}
              aria-pressed={mode===id} onClick={()=>setMode(id)}>{tx(label)}</button>)}
        </div>
        <MapCanvas reports={points} selectedId={selectedId} onSelect={onSelect} street={mode==='street'} visible={mode!=='google'} focus={focus} label={tx('Interactive incident map')}/>
        {mode==='google'&&<div className="google-map-frame">
          {embed?<iframe title={tx('Google Maps preview')} src={embed} allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>:
            <p role="status">{tx(embedError||'Loading Google Maps…')}</p>}
        </div>}
        <p className="map-privacy">{tx(mode==='street'?'Street tiles share the viewed area with OpenStreetMap.':
          mode==='google'?'Google Maps receives the selected coordinates when preview is opened.':'Overview boundaries are bundled with the application. Street map and Google Maps previews contact external providers.')}</p>
        {selected&&<div className="map-selection">
          <div className="map-selection-title"><MapPin size={18}/><b>{selected.location.name||selected.id}</b></div>
          <p>{selected.claim}</p><small>{tx(selected.status)} · {new Date(selected.createdAt).toLocaleString()}</small>
          <div className="camera-actions">
            <button type="button" className="secondary-btn" onClick={()=>onOpen(selected)}>{tx('Open report')}</button>
            <a className="secondary-btn" href={googleMapsUrl(selected.location.lat,selected.location.lon)} target="_blank" rel="noreferrer">
              {tx('Open in Google Maps')} <ExternalLink size={14}/>
            </a>
          </div>
        </div>}
      </div>
      <aside className="map-results">
        <h4>{tx('Mapped reports')}</h4>
        <label className="map-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tx('Search locations or claims')}/></label>
        <select value={status} onChange={e=>setStatus(e.target.value)} aria-label={tx('Filter by status')}>
          {['All statuses','Supported','Contradicted','Mixed','Unverified'].map(s=><option key={s} value={s}>{tx(s)}</option>)}
        </select>
        {points.length?<div className="map-report-list">{points.map(r=><button type="button" key={r.id} className={r.id===selectedId?'chosen':''} onClick={()=>selectReport(r)}>
          <MapPin size={17}/><span><b>{r.location.name||r.id}</b><small>{tx(r.status)} · {new Date(r.createdAt).toLocaleDateString()}</small></span>
        </button>)}</div>:<p className="view-note">{tx('No matching mapped reports. Add valid coordinates to a non-demo report to see it here.')}</p>}
      </aside>
    </div>
  </section>;
}
