import { Milestone } from '@/types/route';

export function haversine(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
) {
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return R * c;
}

function toRad(v: number) {
  return (v * Math.PI) / 180;
}

export function pathDistance(ms: Milestone[]) {
  let d = 0;
  for (let i = 0; i < ms.length - 1; i++) {
    d += haversine(ms[i].coordinates, ms[i + 1].coordinates);
  }
  return d;
}