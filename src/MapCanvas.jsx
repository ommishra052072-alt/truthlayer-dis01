import React,{useEffect,useRef} from 'react';
import L from 'leaflet';
import {feature} from 'topojson-client';
import atlas from 'world-atlas/countries-110m.json';
import detailedAtlasUrl from 'world-atlas/countries-50m.json?url';
import 'leaflet/dist/leaflet.css';
import {locationGroups} from './intelligence-data.mjs';
import {validCoordinates} from './map-utils.mjs';

function countriesFrom(data) {
  const countries=feature(data,data.objects.countries);
  countries.features=countries.features.filter(c=>c.id!=='010');
  return countries;
}
const emptyReports=[];
export default function MapCanvas({reports=emptyReports,selectedId,onSelect,onPick,point,focus,street=false,visible=true,label}) {
  const host=useRef(null),map=useRef(null),markers=useRef(null),land=useRef(null),tiles=useRef(null),handlers=useRef({});
  const initial=useRef(validCoordinates(point?.lat,point?.lon));
  useEffect(()=>{handlers.current={onSelect,onPick};},[onSelect,onPick]);
  useEffect(()=>{
    const instance=L.map(host.current,{minZoom:1,maxZoom:8,worldCopyJump:false});
    map.current=instance;
    const p=initial.current;
    instance.setView(p?[p.lat,p.lon]:[20,0],p?7:2);
    const style={color:'#7896a0',weight:0.7,fillColor:'#b8d7ca',fillOpacity:1};
    land.current=L.geoJSON(countriesFrom(atlas),{style,interactive:false}).addTo(instance);
    let alive=true;
    const controller=new AbortController();
    fetch(detailedAtlasUrl,{signal:controller.signal}).then(response=>{if(!response.ok) throw Error('Map boundaries unavailable.');return response.json();}).then(data=>{
      if(!alive) return;
      land.current?.remove();
      land.current=L.geoJSON(countriesFrom(data),{style,interactive:false}).addTo(instance);
      land.current.bringToBack();
    }).catch(()=>{});
    markers.current=L.layerGroup().addTo(instance);
    instance.on('click',e=>handlers.current.onPick?.({lat:e.latlng.lat.toFixed(6),lon:e.latlng.lng.toFixed(6)}));
    const resize=new ResizeObserver(()=>instance.invalidateSize());
    resize.observe(host.current);
    return ()=>{alive=false;controller.abort();resize.disconnect();instance.remove();map.current=null;markers.current=null;land.current=null;tiles.current=null;};
  },[]);
  useEffect(()=>{
    const instance=map.current;
    if(!instance) return;
    instance.setMaxZoom(street?19:8);
    if(street) {
      tiles.current=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        referrerPolicy:'strict-origin-when-cross-origin',maxZoom:19
      }).addTo(instance);
    }
    return ()=>{if(tiles.current){tiles.current.remove();tiles.current=null;}};
  },[street]);
  useEffect(()=>{
    const layer=markers.current;
    if(!layer) return;
    layer.clearLayers();
    for(const group of locationGroups(reports)) {
      const r=group[0],active=group.some(item=>item.id===selectedId);
      const icon=L.divIcon({className:'incident-pin'+(active?' is-selected':''),html:group.length>1?'<b>'+group.length+'</b>':'<span></span>',iconSize:[24,24],iconAnchor:[12,12]});
      L.marker([r.location.lat,r.location.lon],{icon,title:r.location.name||r.id,keyboard:true})
        .on('click',()=>handlers.current.onSelect?.(r.id)).addTo(layer);
    }
    const p=validCoordinates(point?.lat,point?.lon);
    if(p) L.marker([p.lat,p.lon],{icon:L.divIcon({className:'incident-pin is-selected',html:'<span></span>',iconSize:[24,24],iconAnchor:[12,12]}),title:'Selected coordinates'}).addTo(layer);
  },[reports,selectedId,point?.lat,point?.lon]);
  useEffect(()=>{
    const instance=map.current;
    if(!instance||!reports.length) return;
    const coords=reports.filter(r=>validCoordinates(r.location?.lat,r.location?.lon)).map(r=>[r.location.lat,r.location.lon]);
    if(coords.length) instance.fitBounds(L.latLngBounds(coords),{padding:[30,30],maxZoom:8});
  },[reports]);
  useEffect(()=>{
    if(visible) map.current?.invalidateSize();
  },[visible]);
  useEffect(()=>{
    const p=validCoordinates(focus?.lat,focus?.lon);
    if(p && map.current) map.current.setView([p.lat,p.lon],Math.max(map.current.getZoom(),7));
  },[focus]);
  return <div ref={host} className="incident-map" aria-label={label} style={visible?undefined:{display:'none'}}/>;
}
