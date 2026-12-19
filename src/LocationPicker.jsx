import React,{useEffect,useRef,useState} from 'react';
import {LocateFixed} from 'lucide-react';
import MapPointPicker from './MapPointPicker.jsx';
import {locationCoordinates,locationErrorMessage} from './location-utils.mjs';

export default function LocationPicker({onLocation,onClear,hasCoordinates,coordinates,place,tx}) {
  const request=useRef(0);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[accuracy,setAccuracy]=useState(null);
  useEffect(()=>()=>{request.current++;},[]);
  function locate() {
    setError('');
    if(!window.isSecureContext || !navigator.geolocation) {
      setError('Location requires HTTPS or localhost and a supported browser.');return;
    }
    const id=++request.current;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(position=>{
      if(id!==request.current) return;
      try {
        onLocation(locationCoordinates(position.coords));
        setAccuracy(Number.isFinite(position.coords.accuracy)?Math.round(position.coords.accuracy):null);
      } catch {setError('Could not get your location. Enter coordinates manually.');}
      setBusy(false);
    },e=>{
      if(id!==request.current) return;
      setError(locationErrorMessage(e));setBusy(false);
    },{enableHighAccuracy:false,timeout:15000,maximumAge:60000});
  }
  function clear() {
    request.current++;setBusy(false);setAccuracy(null);setError('');onClear();
  }
  return <div className="location-picker">
    <MapPointPicker coordinates={coordinates} place={place} onLocation={onLocation} tx={tx}/>
    <div className="camera-actions">
      <button type="button" className="secondary-btn" onClick={locate} disabled={busy}><LocateFixed size={16}/> {tx(busy?'Getting location…':'Use my location')}</button>
      {(hasCoordinates||busy)&&<button type="button" className="secondary-btn" onClick={clear}>{tx('Clear coordinates')}</button>}
    </div>
    <p className="field-hint">{tx('Coordinates are saved with the report if you submit it. Enter a location name to include them.')}</p>
    {accuracy!==null&&hasCoordinates&&<p className="field-hint">{tx('Estimated accuracy')}: {accuracy} m</p>}
    {error&&<p role="alert">{tx(error)}</p>}
  </div>;
}
