import React,{useState} from 'react';
import MapCanvas from './MapCanvas.jsx';
import {validCoordinates,googleMapsUrl,googlePlaceSearch} from './map-utils.mjs';
import {ExternalLink,MapPin} from 'lucide-react';
export default function MapPointPicker({coordinates,place,onLocation,tx}) {
  const [open,setOpen]=useState(false),[street,setStreet]=useState(false),[point,setPoint]=useState(null);
  const search=googlePlaceSearch(place);
  function toggle() {
    if(!open) setPoint(validCoordinates(coordinates?.lat,coordinates?.lon));
    setOpen(!open);
  }
  return <div className="point-picker">
    <div className="camera-actions">
      <button type="button" className="secondary-btn" onClick={toggle} aria-expanded={open}><MapPin size={16}/> {tx(open?'Close map picker':'Pick on map')}</button>
      {search&&<a className="secondary-btn" href={search} target="_blank" rel="noreferrer">{tx('Find place in Google Maps')} <ExternalLink size={14}/></a>}
    </div>
    {open&&<div className="point-picker-map">
      <p>{tx('Click the map to choose coordinates. Add a location name before submitting.')}</p>
      <button type="button" className="secondary-btn" aria-pressed={street} onClick={()=>setStreet(!street)}>{tx(street?'Use overview map':'Enable street map')}</button>
      <small>{tx('Street tiles share the viewed area with OpenStreetMap.')}</small>
      <MapCanvas point={point} onPick={setPoint} street={street} label={tx('Choose coordinates on map')}/>
      <div className="camera-actions">
        <button type="button" className="primary-btn" disabled={!point} onClick={()=>{
          const p=validCoordinates(point?.lat,point?.lon);
          if(p) {onLocation({lat:p.lat.toFixed(6),lon:p.lon.toFixed(6)});setOpen(false);}
        }}>{tx('Use selected coordinates')}</button>
        {point&&<a href={googleMapsUrl(point.lat,point.lon)} target="_blank" rel="noreferrer">{tx('Open in Google Maps')} <ExternalLink size={14}/></a>}
      </div>
      {point&&<small>{point.lat}, {point.lon}</small>}
    </div>}
  </div>;
}
