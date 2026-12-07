export const DISTRICTS = {
  Pune: [18.5204, 73.8567],
  Baramati: [18.1507, 74.5768],
  Satara: [17.6805, 74.0183],
  Nashik: [19.9975, 73.7898],
  Kolhapur: [16.7050, 74.2433],
  Sangli: [16.8524, 74.5815],
  Solapur: [17.6599, 75.9064],
  Ahmednagar: [19.0948, 74.7480],
};

export const DISTRICT_LIST = Object.keys(DISTRICTS);
export const CATEGORIES = ['Tractor', 'Rotavator', 'Harvester', 'Seed Drill', 'Sprayer', 'Drone', 'Power Tiller'];

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
