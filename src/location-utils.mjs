export function locationErrorMessage(error) {
  switch(error?.code) {
    case 1: return 'Location permission was denied. Allow location in browser settings or enter coordinates manually.';
    case 2: return 'Location is unavailable. Enter coordinates manually.';
    case 3: return 'Location request timed out. Try again or enter coordinates manually.';
    default: return 'Could not get your location. Enter coordinates manually.';
  }
}
export function locationCoordinates(coords) {
  const {latitude,longitude}=coords||{};
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180) throw Error('Invalid coordinates.');
  return {lat:latitude.toFixed(6),lon:longitude.toFixed(6)};
}
