import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { useEffect } from 'react';
import { useRouteStore } from '@/store/routeStore';
import { haversine } from '@/utils/distance';
import { notifyArrival, notifyNext, notifyCompletion } from '@/utils/notifications';

const TASK = 'ROUTE_BG_TRACK';
const RADIUS = 90;

TaskManager.defineTask(TASK, ({ data, error }) => {
  // Non-hook context
  // NOTE: Minimal logic inline; deeper store access via getState
  if (error || !data) return;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { useRouteStore } = require('@/store/routeStore');
  const { locations } = data as any;
  const loc = locations?.[0];
  if (!loc) return;
  const state = useRouteStore.getState();
  const pos = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
  const current = state.milestones.find(m => m.id === state.currentMilestoneId && !m.completed);
  if (current) {
    const d = haversine(pos, current.coordinates);
    if (d <= RADIUS) {
      state.markCompleted(current.id);
      notifyArrival(current);
      const remaining = state.milestones.filter(m => !m.completed);
      if (remaining.length) {
        state.setCurrentMilestone(remaining[0].id);
        notifyNext(remaining[0], haversine(pos, remaining[0].coordinates));
      } else {
        state.setCurrentMilestone(undefined);
        notifyCompletion(state.milestones.length);
      }
    }
  }
});

export function useBackgroundTracking(enabled: boolean) {
  useEffect(() => {
    (async () => {
      if (enabled) {
        const fg = await Location.requestForegroundPermissionsAsync();
        const bg = await Location.requestBackgroundPermissionsAsync();
        if (fg.status !== 'granted' || bg.status !== 'granted') return;
        const started = await Location.hasStartedLocationUpdatesAsync(TASK);
        if (!started) {
          await Location.startLocationUpdatesAsync(TASK, {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: 25,
            timeInterval: 15000,
            pausesUpdatesAutomatically: true,
            foregroundService: {
              notificationTitle: 'Adventure Tracking',
              notificationBody: 'Tracking your route progress.',
            },
          });
        }
      } else {
        const started = await Location.hasStartedLocationUpdatesAsync(TASK);
        if (started) await Location.stopLocationUpdatesAsync(TASK);
      }
    })();
  }, [enabled]);
}