import { Milestone } from '@/types/route';
import * as Notifications from 'expo-notifications';

export async function ensureNotificationPermission() {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function notifyArrival(m: Milestone) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `You've reached ${m.name}`,
      body: 'Enjoy exploring.',
    },
    trigger: null,
  });
}

export async function notifyNext(m: Milestone, distanceMeters: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `Next: ${m.name}`,
      body: `${(distanceMeters / 1000).toFixed(1)} km ahead`,
    },
    trigger: null,
  });
}

export async function notifyCompletion(count: number) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Adventure Complete!',
      body: `You visited all ${count} milestones.`,
    },
    trigger: null,
  });
}