import { Image } from 'expo-image';
import { useEffect, useState, useMemo, useRef } from 'react';
import {
  ScrollView,
  Button,
  TextInput,
  useWindowDimensions,
  View,
  StyleSheet,
  Pressable,
  Animated,
} from 'react-native';
import { MilestoneSearch } from '@/components/MilestoneSearch';
import { MilestoneList } from '@/components/MilestoneList';
import { Timeline } from '@/components/Timeline';
import { RouteMap } from '@/components/RouteMap';
import { ThemedText } from '@/components/ThemedText';
import { useRouteStore } from '@/store/routeStore';
import * as Location from 'expo-location';
import { ensureNotificationPermission } from '@/utils/notifications';

export default function HomeScreen() {
  const {
    milestones,
    optimize,
    optimized,
    loadingOptimization,
    tracking,
    setTracking,
    saveCurrent,
  } = useRouteStore();
  const [currentLoc, setCurrentLoc] = useState<{ latitude: number; longitude: number }>();
  const [routeName, setRouteName] = useState('');
  const { height } = useWindowDimensions();
  const mapHeight = height; 
  const [showPanel, setShowPanel] = useState(true);
  const panelMaxHeight = Math.max(380, height * 0.55);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setCurrentLoc({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      }
    })();
  }, []);

  const canOptimize = milestones.length >= 3;

  const summary = useMemo(() => {
    if (!optimized) return null;
    return {
      distance: (optimized.totalDistance / 1000).toFixed(2),
      time: optimized.estimatedTotalTime.toFixed(1),
      start: optimized.startingPoint.name,
    };
  }, [optimized]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: mapHeight }}>
        <RouteMap />
        <View style={styles.timelineOverlay}>
          <Timeline onFocus={(id) => {
            }} />
        </View>
        <Image
          source={require('@/assets/images/Logo_nobg.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        {!showPanel && (
          <Pressable
            accessibilityLabel="Open planner"
            onPress={() => setShowPanel(true)}
            style={styles.fab}>
            <ThemedText style={styles.fabText}>Plan</ThemedText>
          </Pressable>
        )}
      </View>
      {showPanel && (
        <View
          style={[
            styles.overlayPanel,
            { maxHeight: panelMaxHeight },
          ]}>
          <View style={styles.panelHandleRow}>
            <Pressable
              accessibilityLabel="Hide planner"
              onPress={() => setShowPanel(false)}
              style={styles.handleButton}>
              <ThemedText style={{ fontSize: 12, fontWeight: '600' }}>Hide</ThemedText>
            </Pressable>
            <View style={styles.dragIndicator} />
          </View>
          <ScrollView
            style={styles.panelScroll}
            contentContainerStyle={{ paddingBottom: 160, gap: 18 }}
            showsVerticalScrollIndicator={false}>
            <ThemedText type="title">Plan Adventure</ThemedText>
            <MilestoneSearch />
            <ThemedText type="subtitle">
              Milestones ({milestones.length}/10)
            </ThemedText>
            <MilestoneList />
            <Button
              title={loadingOptimization ? 'Optimizing...' : 'Optimize Route'}
              disabled={!canOptimize || loadingOptimization}
              onPress={() => optimize(currentLoc)}
            />
            {summary && (
              <View style={styles.summaryBox}>
                <ThemedText>Distance: {summary.distance} km</ThemedText>
                <ThemedText>Est Time: {summary.time} min</ThemedText>
                <ThemedText>Start: {summary.start}</ThemedText>
              </View>
            )}
            {optimized && (
              <View style={{ gap: 8 }}>
                <Button title="Generate Alternatives" onPress={() => useRouteStore.getState().generateAlternatives()} />
                <Button title="Share Route Code" onPress={() => {
                  const code = useRouteStore.getState().exportRoute();
                  if (code) console.log('Share code:', code);
                }} />
              </View>
            )}
            <View style={{ gap: 8 }}>
              <TextInput
                placeholder="Save as route name"
                value={routeName}
                onChangeText={setRouteName}
                style={styles.input}
              />
              <Button
                title="Save Route"
                onPress={() => {
                  saveCurrent(routeName.trim() || undefined);
                  setRouteName('');
                }}
              />
            </View>
            <Button
              title={
                tracking
                  ? 'Stop Tracking (use Adventure tab)'
                  : 'Start Tracking (Adventure)'
              }
              disabled={!optimized}
              onPress={async () => {
                if (!tracking) await ensureNotificationPermission();
              }}
            />
            <ThemedText style={{ opacity: 0.6, fontSize: 12 }}>
              Live tracking & timeline are on the Adventure tab.
            </ThemedText>
            <Pressable
              style={styles.closeLarge}
              onPress={() => setShowPanel(false)}
              accessibilityLabel="Hide planner content">
              <ThemedText style={styles.closeLargeText}>Done</ThemedText>
            </Pressable>
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panelScroll: { paddingHorizontal: 18, paddingTop: 8 },
  timelineOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  summaryBox: {
    backgroundColor: '#0a7ea410',
    padding: 12,
    borderRadius: 10,
    gap: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'white',
  },
  logo: {
    position: 'absolute',
    width: 110,
    height: 60,
    bottom: 8,
    right: 8,
    opacity: 0.85,
  },
  overlayPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 16,
  },
  panelHandleRow: {
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragIndicator: {
    width: 50,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#ccc',
    marginTop: 4,
  },
  handleButton: {
    position: 'absolute',
    right: 14,
    top: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#eee',
    borderRadius: 14,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  fabText: { color: 'white', fontWeight: '600', letterSpacing: 0.5 },
  closeLarge: {
    marginTop: 8,
    alignSelf: 'center',
    backgroundColor: '#0a7ea4',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 30,
  },
  closeLargeText: { color: 'white', fontWeight: '600' },
});
