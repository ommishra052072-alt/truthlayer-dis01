import React, {useEffect,useMemo,useState,useContext} from 'react';
import './workspace.css';
import {translate} from './translations.js';
import CameraCapture from './CameraCapture.jsx';
import LocationPicker from './LocationPicker.jsx';
import { evidenceCoverage } from './evidence-coverage.mjs';
const LanguageContext=React.createContext('English');
const useTranslation=()=>{const language=useContext(LanguageContext);return text=>translate(language,text);};
import {Activity,ArrowRight,BookOpen,Clock3,CircleHelp,FileText,Globe2,Home,Info,Layers3,Link2,MapPin,Menu,Moon,Search,Sun,Shield,ShieldCheck,Sparkles,Upload,X} from 'lucide-react';

const labels={
  English:{overview:'Overview',verify:'Verify a report',incidents:'Incident intelligence',history:'Report history',guide:'Awareness centre',claim:'Claim or message',analyse:'Analyse report'},
  Hindi:{overview:'अवलोकन',verify:'रिपोर्ट जाँचें',incidents:'घटना जानकारी',history:'रिपोर्ट इतिहास',guide:'जागरूकता केंद्र',claim:'दावा या संदेश',analyse:'रिपोर्ट का विश्लेषण करें'},
  Marathi:{overview:'आढावा',verify:'अहवाल तपासा',incidents:'घटनांची माहिती',history:'अहवाल इतिहास',guide:'जागरूकता केंद्र',claim:'दावा किंवा संदेश',analyse:'अहवालाचे विश्लेषण करा'}
};
const pages=['overview','verify','incidents','history','guide'];
const icons=[Home,ShieldCheck,Activity,Clock3,BookOpen];
async function api(path,body) {
  const response=await fetch(path,{...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(75000)});
  const data=await response.json();
  if(!response.ok) throw Error(data.error||'Request failed.');
  return data;
}
function fileData(file) {
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('Cannot read image.'));reader.readAsDataURL(file);});
}
function Pill({children}) {
  const tx=useTranslation();
  const tone=children==="Supported"?"green":children==="Contradicted"?"red":children==="Unverified"||children==="Mixed"?"amber":"blue";
  return <span className={"pill "+tone}>{tx(children)}</span>;
}
function Heading({eyebrow,title,children}) {const tx=useTranslation();return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h2>{tx(title)}</h2>{children&&<p>{tx(children)}</p>}</div></div>;}
function Report({report}) {
  const tx=useTranslation();
  const coverage=evidenceCoverage(report.sources||[]);
  return <div className="panel result-panel">
    <div className="result-heading"><div><Pill>{report.status}</Pill><h3>{tx('Verification report')}</h3><p>{report.id} · {new Date(report.createdAt).toLocaleString()}</p></div></div>
    <div className="coverage-card">
      <div className="coverage-heading"><b>{tx('Evidence coverage')}</b><strong>{coverage.percent}%</strong></div>
      <div className="coverage-track" role="progressbar" aria-label={tx('Evidence coverage')} aria-valuenow={coverage.percent} aria-valuemin={0} aria-valuemax={100}><span style={{width:coverage.percent+'%'}}/></div>
      <small>{coverage.count}/{coverage.required} {tx('distinct readable source hosts')}</small>
      <small>{tx('This measures source availability, not the probability that a claim is true.')}</small>
    </div>
    <div className="result-summary"><Info size={18}/><p>{tx(report.summary)}</p></div>
    <h4>{tx('Claim')}</h4><p className="report-claim">{report.claim}</p>
    {report.aiUsed&&<><h4>{tx('AI evidence assessment')}</h4><ul className="reason-list">{(report.evidence||[]).map((e,i)=><li key={i}>{e.id} · {e.relation} · {e.reason}</li>)}</ul></>}
    <h4>{tx('Uncertainty and review notes')}</h4><ul className="reason-list">{report.reasons?.map((r,i)=><li key={i}>{tx(r)}</li>)}</ul>
    <h4>{tx('Source timeline')}</h4><div className="source-list">{report.sources?.length?[...report.sources].sort((a,b)=>(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0)).map(s=><div className="source-row" key={s.id||s.url}><Globe2 size={17}/><div><b><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></b><small>{s.id} · {s.publisher} · {s.kind==='Article'?'Indexed':'Published'} {s.publishedAt||'date unavailable'} · {s.readable?'Text retrieved':'Headline only'}</small></div></div>):<p>{tx('No sources retrieved.')}</p>}</div>
    <div className="result-disclaimer">{tx('AI assessments require human review. Follow official emergency guidance.')}</div>
  </div>;
}
function Verify({language,t,onSaved,onLanguage,demo}) {
  const tx=useTranslation();
  const [type,setType]=useState('Text'),[content,setContent]=useState(demo?'A social post claims a road near the river is closed after heavy rain. Check the date and location before sharing.':''),[url,setUrl]=useState('');
  const [file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[report,setReport]=useState(null);
  const [place,setPlace]=useState(''),[lat,setLat]=useState(''),[lon,setLon]=useState(''),[consent,setConsent]=useState(false);
  const choose=f=>{if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>5000000){setError('Choose a PNG, JPEG or WEBP image under 5 MB.');return;}setFile(f);setError('');};
  async function extract() {
    if(!file)return;setBusy(true);setError('');
    try {const data=await api('/api/ocr',{image:await fileData(file),language});setContent(data.text);setType('Text');}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  async function submit(e) {
    e.preventDefault();setError('');setReport(null);
    if(!consent){setError('Confirm the search and local storage notice first.');return;}
    if((lat||lon)&&(!place.trim()||!lat||!lon||!Number.isFinite(+lat)||!Number.isFinite(+lon)||Math.abs(+lat)>90||Math.abs(+lon)>180)){setError('Provide a location name and valid latitude and longitude.');return;}
    setBusy(true);
    try {const r=await api('/api/verify',{inputType:type.toLowerCase(),content:type==='Text'?content:url,language,demo,location:place?{name:place,lat,lon}:null});setReport(r);onSaved();}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <section><Heading eyebrow="SUBMIT INFORMATION" title={t.verify}>Review claims using retrieved articles and optional AI analysis.</Heading>
    <div className="verify-layout"><form className="panel verify-panel" onSubmit={submit}>
      <div className="panel-head"><div><b>{tx('New verification')}</b><small>{tx('Choose an input format')}</small></div><Pill>INPUT</Pill></div>
      <div className="tabs">{['Text','URL','Image'].map(v=><button type="button" key={v} className={type===v?'selected':''} onClick={()=>{setType(v);setError('');setReport(null);}}>{tx(v)}</button>)}</div>
      {type==='Text'&&<label className="field-label">{t.claim}<textarea required maxLength={4000} rows={6} value={content} onChange={e=>setContent(e.target.value)} placeholder="Paste a disaster-related claim"/></label>}
      {type==='URL'&&<label className="field-label">{tx('Article URL')}<input required type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com/article"/><span className="field-hint">{tx('Public HTTPS pages only. Some publishers block extraction.')}</span></label>}
      {type==='Image'&&<><label className="upload-zone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(e.dataTransfer.files[0]);}}><Upload size={24}/><b>{file?.name||tx('Choose or drop a screenshot')}</b><span>PNG, JPEG, WEBP · up to 5 MB</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>choose(e.target.files[0])}/></label><CameraCapture onCapture={choose} tx={tx}/><button type="button" className="secondary-btn" disabled={!file||busy} onClick={extract}>{tx('Extract text for review')}</button><p className="field-hint">{tx('OCR runs locally. Review extracted text before submitting. OCR cannot authenticate images.')}</p></>}
      <label className="field-label extra-field">{tx('Report language')}<select value={language} onChange={e=>onLanguage(e.target.value)}>{Object.keys(labels).map(l=><option key={l}>{l}</option>)}</select></label>
      <details className="extra-field"><summary>{tx('Optional incident location')}</summary><LocationPicker tx={tx} hasCoordinates={!!(lat||lon)} onLocation={c=>{setLat(c.lat);setLon(c.lon);}} onClear={()=>{setLat('');setLon('');}}/><label className="field-label">{tx('Location name')}<input value={place} onChange={e=>setPlace(e.target.value)} placeholder="User-provided location"/></label><div className="form-row"><label className="field-label">{tx('Latitude')}<input value={lat} onChange={e=>setLat(e.target.value)} placeholder="Optional"/></label><label className="field-label">{tx('Longitude')}<input value={lon} onChange={e=>setLon(e.target.value)} placeholder="Optional"/></label></div></details>
      <label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> {tx('I agree to send the claim to search providers and, if configured, Google Gemini. The report is saved in this local database.')}</label>
      {error&&<p role="alert">{error}</p>}
      <button className="primary-btn full" disabled={busy||type==='Image'||!consent}>{busy?tx('Processing…'):t.analyse} <ArrowRight size={16}/></button>
    </form><div className="panel pipeline-panel"><div className="panel-head"><div><b>{tx('Verification pipeline')}</b><small>{tx('Evidence and uncertainty')}</small></div></div>
      {['Validate input','Retrieve related articles','Compare readable sources with optional AI','Save review report'].map((s,i)=><div className="pipeline-step" key={s}><div className="step-icon">{i+1}</div><div><b>{tx(s)}</b></div></div>)}
      <div className="pipeline-foot"><Info size={16}/> Without sufficient independent evidence or an API key, results remain Unverified.</div></div></div>
    {report&&<Report report={report}/>}</section>;
}
function groupLocal(reports,groups) {
  const byId=new Map(reports.map(r=>[r.id,r]));
  return groups.map(g=>g.map(id=>byId.get(id)).filter(Boolean)).filter(g=>g.length);
}
function LocationMap({location}) {
  const tx=useTranslation();
  const [show,setShow]=useState(false);
  const {lat,lon,name}=location;
  const bbox=[Math.max(-180,lon-.05),Math.max(-85,lat-.035),Math.min(180,lon+.05),Math.min(85,lat+.035)].join(',');
  return <div className="map-entry"><p><MapPin size={14}/> {name} · {lat}, {lon} · user supplied</p>
    <button className="secondary-btn" onClick={()=>setShow(!show)}>{tx(show?'Hide map':'Show OpenStreetMap (shares coordinates)')}</button>
    {show&&<><iframe title={'Map of '+name} loading="lazy" src={'https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik&marker='+encodeURIComponent(lat+','+lon)}/><small>Map data © OpenStreetMap contributors</small></>}
  </div>;
}
function Dashboard({page,t,reports,groups,navigate,select}) {
  const tx=useTranslation();
  const [filter,setFilter]=useState('All statuses'),[query,setQuery]=useState('');
  const visible=reports.filter(r=>(filter==='All statuses'||r.status===filter)&&((r.claim+' '+(r.location?.name||'')).toLowerCase().includes(query.toLowerCase())));
  const grouped=useMemo(()=>groupLocal(reports,groups),[reports,groups]);
  const real=reports.filter(r=>!r.demo);
  const stats=[['Reports',real.length],['Possible duplicate groups',grouped.filter(g=>g.filter(r=>!r.demo).length>1).length],['Unverified',real.filter(r=>r.status==='Unverified').length],['Locations supplied',real.filter(r=>r.location?.name).length]];
  return <section>{page==='overview'&&<div className="welcome-row"><div><div className="eyebrow"><span className="live-pulse"/> DISASTER INFORMATION MONITORING</div><h1>{tx("Clarity when information")}<br/><em>{tx("matters most.")}</em></h1><p>{tx('Review disaster claims and the evidence available to support them.')}</p><div className="welcome-actions"><button className="primary-btn" onClick={()=>navigate('verify')}><ShieldCheck size={17}/> {t.verify} <ArrowRight size={16}/></button><button className="secondary-btn" onClick={()=>navigate('verify',true)}>{tx('Demo scenario')}</button></div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-globe"><Globe2 size={82}/></div><div className="float-tag tag-top" aria-hidden="true"><ShieldCheck size={13}/> {tx('Source review')}</div><div className="float-tag tag-bottom" aria-hidden="true"><Search size={13}/> {tx('Evidence trail')}</div></div></div>}
    <Heading eyebrow="SITUATIONAL AWARENESS" title={page==='overview'?'Workspace activity':t[page]} >Reports are stored locally. Locations and duplicate groups require review.</Heading>
    <div className="stats-grid">{stats.map(([label,value],i)=>{const StatIcon=[FileText,Layers3,CircleHelp,MapPin][i];return <div className="stat-card" key={label}><div className="stat-icon"><StatIcon size={20}/></div><div className="stat-copy"><span>{tx(label)}</span><strong>{value}</strong><small>{tx('Local workspace')}</small></div></div>;})}</div>
    <div className="panel table-panel"><div className="table-toolbar"><div className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tx("Search reports...")}/></div><select className="incident-filter" value={filter} onChange={e=>setFilter(e.target.value)}>{['All statuses','Supported','Contradicted','Mixed','Unverified'].map(s=><option key={s} value={s}>{tx(s)}</option>)}</select></div>
      {!visible.length&&<div className="empty-state"><FileText size={24}/><b>{tx('No matching reports')}</b><button className="secondary-btn" onClick={()=>navigate('verify')}>{t.verify}</button></div>}
      {visible.map(r=><button className="stream-row" key={r.id} onClick={()=>select(r)}><FileText size={17}/><div className="stream-title"><b>{r.claim}</b><small>{r.demo?'Demo scenario':r.location?.name||'Location not supplied'} · {new Date(r.createdAt).toLocaleString()}</small></div><Pill>{r.demo?'Demo':r.status}</Pill><ArrowRight size={16}/></button>)}
    </div>
    {page==='incidents'&&<div className="panel result-panel"><h3>{tx('Possible duplicate groups')}</h3>{grouped.filter(g=>g.filter(r=>!r.demo).length>1).map(g=><p key={g[0].id}>{g.filter(r=>!r.demo).length} related reports · {g[0].claim.slice(0,100)}</p>)}{!grouped.some(g=>g.filter(r=>!r.demo).length>1)&&<p>{tx('No similar reports grouped yet.')}</p>}<h4>{tx('Location maps')}</h4><p>{tx('Coordinates are supplied by users and are unverified.')}</p>{reports.filter(r=>!r.demo&&Number.isFinite(r.location?.lat)&&Number.isFinite(r.location?.lon)).map(r=><LocationMap key={r.id} location={r.location}/>)}</div>}
  </section>;
}
function Guide({t}) {const tx=useTranslation();return <section><Heading eyebrow="PUBLIC INFORMATION LITERACY" title={t.guide}>Check original sources, dates and locations before sharing.</Heading><div className="tips-grid">{['Check the original source','Check the date and location','Look for independent confirmation','Treat urgent wording with caution','Protect personal information','Follow official emergency instructions'].map((s,i)=><div className="panel tip-card" key={s}><div className="tip-number">0{i+1}</div><h3>{tx(s)}</h3><p>Review original publications and official guidance. A repeated claim alone does not establish truth.</p></div>)}</div></section>;}
export default function App() {
  const [page,setPage]=useState('overview'),[menu,setMenu]=useState(false),[language,setLanguage]=useState('English'),[demo,setDemo]=useState(false);
  const [reports,setReports]=useState([]),[groups,setGroups]=useState([]),[selected,setSelected]=useState(null),[error,setError]=useState('');
  const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('truthlayer-theme')==='dark'?'dark':'light';}catch{return 'light';}});
  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    try{localStorage.setItem('truthlayer-theme',theme);}catch{}
  },[theme]);
  const t=labels[language];
  const tx=text=>translate(language,text);
  async function refresh(){try{const data=await api('/api/reports');setReports(data.reports);setGroups(data.groups);setError('');}catch(e){setError(e.message);}}
  useEffect(()=>{refresh();},[]);
  function navigate(p,isDemo=false){setDemo(isDemo);setPage(p);setMenu(false);setSelected(null);refresh();}
  return <LanguageContext.Provider value={language}><div className="app-shell"><aside className={'sidebar '+(menu?'open':'')}><div className="brand"><div className="brand-mark"><Shield size={21}/></div><div><b>truthlayer<span>.</span></b><small>DISASTER INTELLIGENCE</small></div><button className="close-mobile" onClick={()=>setMenu(false)}><X size={18}/></button></div>
    <div className="workspace-label">WORKSPACE</div><nav>{pages.map((p,i)=>{const Icon=icons[i];return <button key={p} className={'nav-item '+(page===p?'active':'')} onClick={()=>navigate(p)}><Icon size={17}/>{t[p]}</button>;})}</nav>
    <div className="sidebar-divider"/><label className="field-label">LANGUAGE<select className="language-select" value={language} onChange={e=>setLanguage(e.target.value)}>{Object.keys(labels).map(l=><option key={l}>{l}</option>)}</select></label>
    <div className="sidebar-bottom"><div className="status-box"><span className="status-dot"/><div><b>{tx('Local workspace')}</b><small>Human review required</small></div></div></div></aside>
    {menu&&<div className="scrim" onClick={()=>setMenu(false)}/>}
    <main className="main-area"><header className="topbar"><button className="mobile-menu" aria-label="Open menu" onClick={()=>setMenu(true)}><Menu/></button><div className="breadcrumb">Workspace / <b>{t[page]}</b></div><div className="top-actions"><button className="theme-toggle" type="button" onClick={()=>setTheme(theme==='light'?'dark':'light')} aria-label={tx(theme==='light'?'Switch to night mode':'Switch to day mode')} title={tx(theme==='light'?'Switch to night mode':'Switch to day mode')}>{theme==='light'?<Moon size={18}/>:<Sun size={18}/>}<span>{tx(theme==='light'?'Night mode':'Day mode')}</span></button><div className="system-status">LOCAL WORKSPACE</div></div></header>
    <div className="page-wrap">{error&&<p role="alert">{error}</p>}{selected?<><button className="secondary-btn" onClick={()=>setSelected(null)}>{tx('Back to reports')}</button><Report report={selected}/></>:page==='verify'?<Verify language={language} t={t} onSaved={refresh} onLanguage={setLanguage} demo={demo}/>:page==='guide'?<Guide t={t}/>:<Dashboard page={page} t={t} reports={reports} groups={groups} navigate={navigate} select={setSelected}/>}</div>
    <footer className="footer"><span>© TruthLayer Intelligence</span><span>{tx('Human review required · Not an emergency alert service')}</span></footer></main></div></LanguageContext.Provider>;
}
