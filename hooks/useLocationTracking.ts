import { useRouteStore } from '@/store/routeStore';
import { haversine } from '@/utils/distance';
import { notifyArrival, notifyCompletion, notifyNext } from '@/utils/notifications';
import * as Location from 'expo-location';
import { useEffect, useRef } from 'react';

const PROXIMITY_RADIUS_M = 80;

export function useLocationTracking() {
  const {
    tracking,
    optimized,
    markCompleted,
    milestones,
    currentMilestoneId,
    setCurrentMilestone,
  } = useRouteStore();
  const watchId = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    if (!tracking) {
      watchId.current?.remove();
      watchId.current = null;
      return;
    }
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      watchId.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (loc) => {
          const pos = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
            // Find current milestone
          const current = milestones.find((m) => m.id === currentMilestoneId && !m.completed);
          if (current) {
            const d = haversine(pos, current.coordinates);
            if (d <= PROXIMITY_RADIUS_M) {
              markCompleted(current.id);
              notifyArrival(current);
              // Advance
              const remaining = milestones.filter((m) => !m.completed);
              if (remaining.length) {
                setCurrentMilestone(remaining[0].id);
                notifyNext(remaining[0], haversine(pos, remaining[0].coordinates));
              } else {
                setCurrentMilestone(undefined);
                notifyCompletion(milestones.length);
              }
            }
          }
        }
      );
    })();
    return () => {
      watchId.current?.remove();
      watchId.current = null;
    };
  }, [tracking, currentMilestoneId, milestones, optimized]);
}