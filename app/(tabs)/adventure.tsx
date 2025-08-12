import { View, StyleSheet, Button, useWindowDimensions } from 'react-native';
import { RouteMap } from '@/components/RouteMap';
import { Timeline } from '@/components/Timeline';
import { ThemedText } from '@/components/ThemedText';
import { useRouteStore } from '@/store/routeStore';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useBackgroundTracking } from '@/hooks/useBackgroundTracking';
import { ensureNotificationPermission } from '@/utils/notifications';

export default function AdventureScreen() {
  const { optimized, tracking, setTracking, milestones, currentMilestoneId, markRouteCompleted, savedRoutes } =
    useRouteStore();
  useLocationTracking();
  useBackgroundTracking(tracking);
  const remaining = milestones.filter(m => !m.completed).length;
  const active = milestones.find(m => m.id === currentMilestoneId);
  const { height } = useWindowDimensions();
  const mapHeight = Math.max(400, height * 0.6);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: mapHeight }}>
        <RouteMap />
        <View style={styles.timelineOverlay}>
          <Timeline />
        </View>
      </View>
      <View style={styles.panel}>
        <ThemedText type="title">Adventure</ThemedText>
        {!optimized && <ThemedText>No active optimized route. Plan first.</ThemedText>}
        {optimized && (
          <View style={styles.infoBox}>
            <ThemedText>
              Active: {active ? `${active.order + 1}. ${active.name}` : 'All Done'}
            </ThemedText>
            <ThemedText>Remaining: {remaining}</ThemedText>
            <ThemedText>
              Progress: {milestones.filter(m => m.completed).length}/{milestones.length}
            </ThemedText>
          </View>
        )}
        <Button
          title={tracking ? 'Stop Tracking' : 'Start Tracking'}
            disabled={!optimized}
          onPress={async () => {
            if (!tracking) await ensureNotificationPermission();
            setTracking(!tracking);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  timelineOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  panel: { flex: 1, padding: 18, gap: 16 },
  infoBox: {
    backgroundColor: '#0a7ea410',
    padding: 12,
    borderRadius: 10,
    gap: 4,
  },
});