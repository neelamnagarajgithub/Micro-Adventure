export interface Milestone {
  id: string;
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  estimatedDuration: number; // minutes
  order: number;
  completed: boolean;
  manuallySelectedStart?: boolean;
}

export interface RouteSegment {
  from: Milestone;
  to: Milestone;
  distanceMeters: number;
  durationMinutes: number; // travel + stay (approx travel only if needed)
}

export interface OptimizedRoute {
  milestones: Milestone[];
  totalDistance: number;
  estimatedTotalTime: number;
  startingPoint: Milestone;
  routeSegments: RouteSegment[];
  lastOptimizedAt: number;
}