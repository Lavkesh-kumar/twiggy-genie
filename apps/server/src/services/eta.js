const EARTH_RADIUS_KM = 6371;
const AVG_SPEED_KMH = 20;

function toRad(deg) { return (deg * Math.PI) / 180; }

function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2)**2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

function calcEta(prepMinutes, restLat, restLng, userLat, userLng) {
  const dist = haversineKm(restLat, restLng, userLat, userLng);
  const travel = Math.round((dist / AVG_SPEED_KMH) * 60);
  return prepMinutes + travel;
}

const CITY_DEFAULTS = {
  Bengaluru:  { lat: 12.9716, lng: 77.5946 },
  Mumbai:     { lat: 19.0760, lng: 72.8777 },
  Delhi:      { lat: 28.6139, lng: 77.2090 },
  Hyderabad:  { lat: 17.3850, lng: 78.4867 },
  Chennai:    { lat: 13.0827, lng: 80.2707 },
  Pune:       { lat: 18.5204, lng: 73.8567 },
};

module.exports = { calcEta, CITY_DEFAULTS };
