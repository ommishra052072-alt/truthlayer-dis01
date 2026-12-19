export function cameraDimensions(width,height,maxSide=1600) {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1) throw Error('Invalid camera dimensions.');
  const scale=Math.min(1,maxSide/Math.max(width,height));
  return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
export function cameraErrorMessage(error) {
  switch(error?.name) {
    case 'NotAllowedError': case 'PermissionDeniedError': return 'Camera permission was denied. Allow camera access in your browser settings or upload an image.';
    case 'NotFoundError': case 'DevicesNotFoundError': return 'No camera was found. Upload an image instead.';
    case 'NotReadableError': case 'TrackStartError': return 'The camera is in use or unavailable. Close other camera apps and try again.';
    default: return 'Camera could not be opened. Try uploading an image instead.';
  }
}
