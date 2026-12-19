import React, {useEffect,useRef,useState} from 'react';
import {Camera} from 'lucide-react';
import {cameraDimensions,cameraErrorMessage} from './camera-utils.mjs';

export default function CameraCapture({onCapture,tx}) {
  const video=useRef(null), active=useRef(null), request=useRef(0);
  const [stream,setStream]=useState(null),[pending,setPending]=useState(false),[error,setError]=useState('');
  function stop() {
    request.current++;
    active.current?.getTracks().forEach(track=>track.stop());
    active.current=null;
    setStream(null);setPending(false);
  }
  useEffect(()=>{
    const onVisibility=()=>{if(document.hidden) stop();};
    document.addEventListener('visibilitychange',onVisibility);
    return ()=>{
      document.removeEventListener('visibilitychange',onVisibility);
      request.current++;
      active.current?.getTracks().forEach(track=>track.stop());
      active.current=null;
    };
  },[]);
  useEffect(()=>{
    if(stream && video.current) {
      video.current.srcObject=stream;
      video.current.play().catch(()=>setError('Camera preview could not start.'));
    }
  },[stream]);
  async function start() {
    setError('');
    if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera access requires HTTPS or localhost and a supported browser.');return;
    }
    const id=++request.current;
    setPending(true);
    try {
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if(id!==request.current) {media.getTracks().forEach(track=>track.stop());return;}
      media.getVideoTracks().forEach(track=>{track.onended=()=>{stop();setError('Camera could not be opened. Try uploading an image instead.');};});
      active.current=media;setStream(media);
    } catch(e) {if(id===request.current) setError(cameraErrorMessage(e));}
    finally {if(id===request.current) setPending(false);}
  }
  function capture() {
    const source=video.current;
    if(!source?.videoWidth || !source.videoHeight) {setError('Camera preview is not ready yet.');return;}
    const canvas=document.createElement('canvas');
    const size=cameraDimensions(source.videoWidth,source.videoHeight);
    canvas.width=size.width;canvas.height=size.height;
    const context=canvas.getContext('2d');
    if(!context) {setError('Camera capture failed.');return;}
    context.drawImage(source,0,0,size.width,size.height);
    const id=request.current;
    canvas.toBlob(blob=>{
      if(id!==request.current) return;
      if(!blob) {setError('Camera capture failed.');return;}
      onCapture(new File([blob],'camera-capture.jpg',{type:'image/jpeg'}));
      stop();setError('');
    },'image/jpeg',0.85);
  }
  return <div className="camera-capture">
    {!stream && !pending && <button type="button" className="secondary-btn" onClick={start}><Camera size={16}/> {tx('Open camera')}</button>}
    {pending && <><p role="status">{tx('Waiting for camera permission…')}</p><button type="button" className="secondary-btn" onClick={stop}>{tx('Cancel')}</button></>}
    {stream && <><video ref={video} autoPlay playsInline muted aria-label={tx('Camera preview')}/>
      <div className="camera-actions"><button type="button" className="secondary-btn" onClick={capture}>{tx('Capture photo')}</button>
      <button type="button" className="secondary-btn" onClick={stop}>{tx('Stop camera')}</button></div></>}
    {error && <p role="alert">{tx(error)}</p>}
    <p className="field-hint">{tx('Camera stays on only during preview. Capture a photo, then extract its text for review.')}</p>
  </div>;
}
