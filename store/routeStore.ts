import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export interface Milestone {
  id: string;
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  estimatedDuration: number;
  order: number;
  completed: boolean;
  manuallySelectedStart?: boolean;
}

export interface RouteSegment {
  from: Milestone;
  to: Milestone;
  distanceMeters: number;
  durationMinutes: number;
}

export interface OptimizedRoute {
  milestones: Milestone[];
  totalDistance: number;
  estimatedTotalTime: number;
  startingPoint: Milestone;
  routeSegments: RouteSegment[];
  lastOptimizedAt: number;
}

export interface SavedRoute {
  id: string;
  name: string;
  createdAt: number;
  completedAt?: number;
  snapshot: OptimizedRoute;
}

export interface AlternativeRoute {
  id: string;
  label: string;
  optimized: OptimizedRoute;
}

const STORAGE_KEY = 'routeStore:v1';

interface RouteState {
  milestones: Milestone[];
  optimized?: OptimizedRoute;
  loadingOptimization: boolean;
  tracking: boolean;
  currentMilestoneId?: string;
  savedRoutes: SavedRoute[];
  alternativeRoutes: AlternativeRoute[];
  setMilestones(ms: Milestone[]): void;
  addMilestone(m: Omit<Milestone, 'order' | 'completed'>): void;
  removeMilestone(id: string): void;
  reorder(sourceIndex: number, destIndex: number): void;
  setEstimatedDuration(id: string, minutes: number): void;
  setManualStart(id?: string): void;
  markCompleted(id: string): void;
  optimize(currentLocation?: { latitude: number; longitude: number }): Promise<void>;
  setTracking(v: boolean): void;
  setCurrentMilestone(id?: string): void;
  load(): Promise<void>;
  reset(): void;
  saveCurrent(name?: string): void;
  markRouteCompleted(id: string): void;
  deleteSaved(id: string): void;
  reuseSaved(id: string): void;
  generateAlternatives(count?: number): void;
  exportRoute(): string | undefined;
  importRoute(code: string): boolean;
  saveAsTemplate(name: string): void;
  templates: SavedRoute[];
}

function haversine(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const R = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function pathDistance(ms: Milestone[]) {
  let d = 0;
  for (let i = 0; i < ms.length - 1; i++) d += haversine(ms[i].coordinates, ms[i + 1].coordinates);
  return d;
}

function optimizeRoute(
  milestones: Milestone[],
  currentLocation?: { latitude: number; longitude: number }
): OptimizedRoute {
  let list = milestones.map((m) => ({ ...m }));
  let start =
    list.find((m) => m.manuallySelectedStart) ||
    (currentLocation
      ? list.reduce((acc, m) => {
          const d = haversine(currentLocation, m.coordinates);
          if (!acc) return m;
          return d < haversine(currentLocation, acc.coordinates) ? m : acc;
        }, list[0])
      : list[0]);
  const remaining = list.filter((m) => m.id !== start.id);
  const route: Milestone[] = [start];
  let current = start;
  while (remaining.length) {
    let idx = 0;
    let best = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversine(current.coordinates, remaining[i].coordinates);
      if (d < best) {
        best = d;
        idx = i;
      }
    }
    current = remaining.splice(idx, 1)[0];
    route.push(current);
  }
  // simple 2-opt
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 1; i < route.length - 2; i++) {
      for (let k = i + 1; k < route.length - 1; k++) {
        const A = route[i - 1];
        const B = route[i];
        const C = route[k];
        const D = route[k + 1];
        const delta =
          haversine(A.coordinates, C.coordinates) +
          haversine(B.coordinates, D.coordinates) -
          haversine(A.coordinates, B.coordinates) -
          haversine(C.coordinates, D.coordinates);
        if (delta < -5) {
          // reverse segment
            let l = i, r = k;
          while (l < r) {
            [route[l], route[r]] = [route[r], route[l]];
            l++; r--;
          }
          improved = true;
        }
      }
    }
  }
  const ordered = route.map((m, i) => ({ ...m, order: i }));
  const totalDistance = pathDistance(ordered);
  const routeSegments: RouteSegment[] = [];
  for (let i = 0; i < ordered.length - 1; i++) {
    const from = ordered[i];
    const to = ordered[i + 1];
    const d = haversine(from.coordinates, to.coordinates);
    routeSegments.push({
      from,
      to,
      distanceMeters: d,
      durationMinutes: d / 1.4 / 60,
    });
  }
  const estimatedTotalTime =
    routeSegments.reduce((a, s) => a + s.durationMinutes, 0) +
    ordered.reduce((a, m) => a + (m.estimatedDuration || 0), 0);
  return {
    milestones: ordered,
    totalDistance,
    estimatedTotalTime,
    startingPoint: ordered[0],
    routeSegments,
    lastOptimizedAt: Date.now(),
  };
}

export const useRouteStore = create<RouteState>((set, get) => ({
  milestones: [],
  loadingOptimization: false,
  tracking: false,
  savedRoutes: [],
  alternativeRoutes: [],
  templates: [],
  setMilestones: (ms) => {
    set({ milestones: ms.map((m, i) => ({ ...m, order: i })) });
    persist();
  },
  addMilestone: (m) => {
    const list = get().milestones;
    if (list.length >= 10) return;
    if (list.some((x) => x.id === m.id)) return;
    const newItem: Milestone = { ...m, order: list.length, completed: false };
    set({ milestones: [...list, newItem], optimized: undefined });
    persist();
  },
  removeMilestone: (id) => {
    const filtered = get().milestones.filter((m) => m.id !== id).map((m, i) => ({ ...m, order: i }));
    set({ milestones: filtered, optimized: undefined });
    persist();
  },
  reorder: (from, to) => {
    const list = [...get().milestones];
    const [item] = list.splice(from, 1);
    list.splice(to, 0, item);
    set({ milestones: list.map((m, i) => ({ ...m, order: i })), optimized: undefined });
    persist();
  },
  setEstimatedDuration: (id, minutes) => {
    set({ milestones: get().milestones.map((m) => (m.id === id ? { ...m, estimatedDuration: minutes } : m)) });
    persist();
  },
  setManualStart: (id) => {
    set({
      milestones: get().milestones.map((m) => ({
        ...m,
        manuallySelectedStart: id ? m.id === id : false,
      })),
      optimized: undefined,
    });
    persist();
  },
  markCompleted: (id) => {
    set({
      milestones: get().milestones.map((m) => (m.id === id ? { ...m, completed: true } : m)),
      optimized: get().optimized
        ? {
            ...get().optimized!,
            milestones: get().optimized!.milestones.map((m) =>
              m.id === id ? { ...m, completed: true } : m
            ),
          }
        : undefined,
    });
    persist();
  },
  optimize: async (currentLocation) => {
    if (get().milestones.length < 3) return;
    set({ loadingOptimization: true });
    try {
      const optimized = optimizeRoute(get().milestones, currentLocation);
      set({
        optimized,
        milestones: optimized.milestones,
        currentMilestoneId: optimized.startingPoint.id,
      });
      persist();
    } finally {
      set({ loadingOptimization: false });
    }
  },
  setTracking: (v) => set({ tracking: v }),
  setCurrentMilestone: (id) => set({ currentMilestoneId: id }),
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        set({
          milestones: data.milestones || [],
          optimized: data.optimized,
        });
      }
    } catch {}
  },
  reset: () =>
    set({
      milestones: [],
      optimized: undefined,
      tracking: false,
      currentMilestoneId: undefined,
    }),
  saveCurrent: (name) => {
    const opt = get().optimized;
    if (!opt) return;
    const entry: SavedRoute = {
      id: `${Date.now()}`,
      name: name || `Route ${new Date().toLocaleString()}`,
      createdAt: Date.now(),
      snapshot: opt
    };
    set({ savedRoutes: [entry, ...get().savedRoutes] });
    persist();
  },
  markRouteCompleted: (id) => {
    set({
      savedRoutes: get().savedRoutes.map(r =>
        r.id === id && !r.completedAt ? { ...r, completedAt: Date.now() } : r
      )
    });
    persist();
  },
  deleteSaved: (id) => {
    set({ savedRoutes: get().savedRoutes.filter(r => r.id !== id) });
    persist();
  },
  reuseSaved: (id) => {
    const found = get().savedRoutes.find(r => r.id === id);
    if (!found) return;
    // Load snapshot milestones back
    set({
      milestones: found.snapshot.milestones.map(m => ({ ...m, completed: false })),
      optimized: found.snapshot,
      currentMilestoneId: found.snapshot.startingPoint.id,
    });
    persist();
  },
  generateAlternatives: (count = 2) => {
    const { milestones } = get();
    if (milestones.length < 3) return;
    const variants: AlternativeRoute[] = [];
    for (let i = 0; i < count; i++) {
      // shuffle clone lightly
      const clone = [...milestones];
      for (let j = 1; j < clone.length; j++) {
        if (Math.random() < 0.3) {
          const k = 1 + Math.floor(Math.random() * (clone.length - 1));
          [clone[j], clone[k]] = [clone[k], clone[j]];
        }
      }
      const alt = optimizeRoute(clone);
      variants.push({ id: `${Date.now()}-${i}`, label: `Alt ${i + 1}`, optimized: alt });
    }
    set({ alternativeRoutes: variants });
  },
  exportRoute: () => {
    const opt = get().optimized;
    if (!opt) return;
    const payload = {
      v: 1,
      ms: opt.milestones.map(m => ({
        id: m.id,
        n: m.name,
        a: m.address,
        c: m.coordinates,
        d: m.estimatedDuration,
        s: !!m.manuallySelectedStart
      })),
    };
    return Buffer.from(JSON.stringify(payload)).toString('base64');
  },
  importRoute: (code) => {
    try {
      const json = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
      if (!json.ms) return false;
      const ms: Milestone[] = json.ms.map((m: any, i: number) => ({
        id: m.id || `${Date.now()}-${i}`,
        name: m.n,
        address: m.a,
        coordinates: m.c,
        estimatedDuration: m.d,
        manuallySelectedStart: m.s,
        completed: false,
        order: i,
      }));
      set({ milestones: ms, optimized: undefined, alternativeRoutes: [] });
      persist();
      return true;
    } catch {
      return false;
    }
  },
  saveAsTemplate: (name) => {
    const opt = get().optimized;
    if (!opt) return;
    const entry: SavedRoute = {
      id: `tpl-${Date.now()}`,
      name: name || `Template ${new Date().toLocaleString()}`,
      createdAt: Date.now(),
      snapshot: opt,
    };
    set({ templates: [entry, ...get().templates] });
    persist();
  },
}));

async function persist() {
  try {
    const { milestones, optimized, savedRoutes, templates } = useRouteStore.getState();
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ milestones, optimized, savedRoutes, templates }));
  } catch {}
}