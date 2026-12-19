import React from 'react';
import {ArrowRight,FileText,Link2,Image,Globe2,ShieldCheck,Search} from 'lucide-react';
export default function OverviewIntro({navigate,tx,t}) {
  const inputs=[
    ['Text',FileText,'Paste a claim, headline or forwarded message.'],
    ['URL',Link2,'Review an article from its public HTTPS link.'],
    ['Image',Image,'Extract and review text from a screenshot or camera photo.']
  ];
  return <>
    <div className="welcome-row reference-hero">
      <div>
        <div className="hero-badge"><ShieldCheck size={15}/> {tx('Disaster information review')}</div>
        <h1>{tx('Clarity when information')}<br/><em>{tx('matters most.')}</em></h1>
        <p>{tx('Review disaster claims and the evidence available to support them.')}</p>
        <div className="welcome-actions">
          <button className="primary-btn" onClick={()=>navigate('verify')}><ShieldCheck size={17}/> {t.verify} <ArrowRight size={16}/></button>
          <button className="secondary-btn" onClick={()=>navigate('verify',true)}>{tx('Demo scenario')}</button>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/>
        <div className="hero-globe"><Globe2 size={82}/></div>
        <div className="float-tag tag-top"><ShieldCheck size={13}/> {tx('Source review')}</div>
        <div className="float-tag tag-bottom"><Search size={13}/> {tx('Evidence trail')}</div>
      </div>
    </div>
    <section className="input-options">
      <h2>{tx('Choose an input')}</h2>
      <div className="input-card-grid">{inputs.map(([type,Icon,description])=><button type="button" className="panel input-card" key={type} onClick={()=>navigate('verify',false,type)}>
        <span className="input-card-icon"><Icon size={21}/></span><b>{tx(type)}</b><span>{tx(description)}</span><span className="input-card-action">{tx('Start review')} <ArrowRight size={15}/></span>
      </button>)}</div>
    </section>
    <section className="review-steps panel">
      <div><h2>{tx('How review works')}</h2><p>{tx('Every result includes evidence and uncertainty notes.')}</p></div>
      <ol>{['Read the input','Retrieve related articles','Compare available evidence','Review the report'].map((step,i)=><li key={step}><span>0{i+1}</span>{tx(step)}</li>)}</ol>
    </section>
  </>;
}
