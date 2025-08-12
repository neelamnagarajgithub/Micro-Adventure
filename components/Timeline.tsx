import { ScrollView, TouchableOpacity, View } from 'react-native';
import { useRouteStore } from '@/store/routeStore';
import { ThemedText } from '@/components/ThemedText';
import { computeETAs } from '@/utils/time';
import { useMemo } from 'react';

export function Timeline({ onFocus }: { onFocus?(id: string): void }) {
  const { milestones, currentMilestoneId, optimized } = useRouteStore();
  const etas = useMemo(() => (optimized ? computeETAs(optimized) : []), [optimized]);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ paddingVertical: 8 }}
      contentContainerStyle={{ gap: 12, paddingHorizontal: 8 }}>
      {milestones.map((m) => {
        const isCurrent = currentMilestoneId === m.id;
        const eta = etas.find((e) => e.id === m.id);
        return (
          <TouchableOpacity
            key={m.id}
            onPress={() => onFocus?.(m.id)}
            style={{
              minWidth: 110,
              padding: 8,
              borderRadius: 10,
              backgroundColor: m.completed ? '#2e8b57' : isCurrent ? '#0a7ea4' : '#222',
            }}>
            <ThemedText style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>
              {m.order + 1}. {m.name}
            </ThemedText>
            {eta && (
              <ThemedText style={{ color: 'white', fontSize: 10 }}>
                Arr: {minutesStr(eta.arrivalMinutesFromStart)} | Stay {m.estimatedDuration}m
              </ThemedText>
            )}
            {!m.completed && !isCurrent && (
              <View style={{ height: 3, backgroundColor: '#fff4', marginTop: 4, borderRadius: 2 }} />
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function minutesStr(m: number) {
  const h = Math.floor(m / 60);
  const mm = Math.round(m % 60);
  if (h) return `${h}h${mm}m`;
  return `${mm}m`;
}