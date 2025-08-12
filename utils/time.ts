import { OptimizedRoute, Milestone } from '@/store/routeStore';

export interface MilestoneETA {
  id: string;
  arrivalMinutesFromStart: number;
  departureMinutesFromStart: number;
}

export function computeETAs(opt: OptimizedRoute): MilestoneETA[] {
  let t = 0;
  const list: MilestoneETA[] = [];
  for (let i = 0; i < opt.milestones.length; i++) {
    if (i > 0) {
      const seg = opt.routeSegments[i - 1];
      t += seg.durationMinutes;
    }
    const m = opt.milestones[i];
    const arrival = t;
    t += m.estimatedDuration || 0;
    list.push({
      id: m.id,
      arrivalMinutesFromStart: arrival,
      departureMinutesFromStart: t,
    });
  }
  return list;
}

export function remainingTime(opt: OptimizedRoute, milestones: Milestone[]): number {
  const remainMs = opt.milestones.filter(m => !milestones.find(x => x.id === m.id)?.completed);
  if (!remainMs.length) return 0;
  // Approx: recompute from current index
  let total = 0;
  for (let i = 0; i < opt.routeSegments.length; i++) {
    const seg = opt.routeSegments[i];
    if (remainMs.find(r => r.id === seg.to.id) || seg.from.id === remainMs[0].id) {
      total += seg.durationMinutes + seg.to.estimatedDuration;
    }
  }
  return total;
}