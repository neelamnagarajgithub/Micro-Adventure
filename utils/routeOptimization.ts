import { Milestone, OptimizedRoute, RouteSegment } from '@/types/route';
import { haversine, pathDistance } from '@/utils/distance';

export function optimizeRoute(
  milestones: Milestone[],
  currentLocation?: { latitude: number; longitude: number },
  use2Opt = true
): OptimizedRoute {
  // Clone
  let list = milestones.map((m) => ({ ...m }));
  // Determine start
  let start: Milestone | undefined = list.find((m) => m.manuallySelectedStart);
  if (!start && currentLocation) {
    start = list.reduce((acc, m) => {
      const d = haversine(currentLocation, m.coordinates);
      if (!acc) return { ...m, _d: d } as any;
      return d < (acc as any)._d ? { ...m, _d: d } : acc;
    }, undefined as any) as Milestone;
  }
  if (!start) start = list[0];
  // Nearest neighbor
  const route: Milestone[] = [];
  let current = start;
  const remaining = list.filter((m) => m.id !== start!.id);
  route.push(current);
  while (remaining.length) {
    let nearestIdx = 0;
    let nearestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversine(current.coordinates, remaining[i].coordinates);
      if (d < nearestDist) {
        nearestDist = d;
        nearestIdx = i;
      }
    }
    current = remaining.splice(nearestIdx, 1)[0];
    route.push(current);
  }
  // Optional 2-opt
  if (use2Opt) {
    twoOpt(route);
  }
  // Reassign order
  const ordered = route.map((m, i) => ({ ...m, order: i }));
  const totalDistance = pathDistance(ordered);
  const routeSegments: RouteSegment[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const from = ordered[i];
    const to = ordered[i + 1];
    const d = haversine(from.coordinates, to.coordinates);
    // Simple walking speed 1.4 m/s
    const travelMinutes = d / 1.4 / 60;
    routeSegments.push({
      from,
      to,
      distanceMeters: d,
      durationMinutes: travelMinutes,
    });
  }
  const estimatedTotalTime =
    routeSegments.reduce((acc, s) => acc + s.durationMinutes, 0) +
    ordered.reduce((acc, m) => acc + (m.estimatedDuration || 0), 0);
  return {
    milestones: ordered,
    totalDistance,
    estimatedTotalTime,
    startingPoint: ordered[0],
    routeSegments,
    lastOptimizedAt: Date.now(),
  };
}

function twoOpt(route: Milestone[]) {
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < route.length - 2; i++) {
      for (let k = i + 1; k < route.length - 1; k++) {
        const delta = deltaDistance(route, i, k);
        if (delta < -5) {
          reverse(route, i, k);
          improved = true;
        }
      }
    }
  }
}

function deltaDistance(route: Milestone[], i: number, k: number) {
  const A = route[i - 1];
  const B = route[i];
  const C = route[k];
  const D = route[k + 1];
  return (
    haversine(A.coordinates, C.coordinates) +
    haversine(B.coordinates, D.coordinates) -
    haversine(A.coordinates, B.coordinates) -
    haversine(C.coordinates, D.coordinates)
  );
}

function reverse(route: Milestone[], i: number, k: number) {
  while (i < k) {
    [route[i], route[k]] = [route[k], route[i]];
    i++;
    k--;
  }
}