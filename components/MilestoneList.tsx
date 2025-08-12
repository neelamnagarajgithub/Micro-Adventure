import { ThemedText } from '@/components/ThemedText';
import { useRouteStore } from '@/store/routeStore';
import { TouchableOpacity, View } from 'react-native';

const durationOptions = [15, 30, 60, 120];

export function MilestoneList() {
  const {
    milestones,
    removeMilestone,
    setEstimatedDuration,
    setManualStart,
    optimized,
    currentMilestoneId,
  } = useRouteStore();

  return (
    <View style={{ gap: 8 }}>
      {milestones
        .sort((a, b) => a.order - b.order)
        .map((item) => {
          const isStart =
            optimized?.startingPoint.id === item.id || item.manuallySelectedStart === true;
          const isCurrent = currentMilestoneId === item.id;
          return (
            <View
              key={item.id}
              style={{
                padding: 10,
                borderWidth: 1,
                borderColor: '#ccc',
                borderRadius: 8,
                backgroundColor: item.completed ? '#d1f5d3' : isCurrent ? '#e6f1ff' : 'white',
                gap: 4,
              }}>
              <ThemedText type="defaultSemiBold">
                {item.order + 1}. {item.name} {isStart ? ' (Start)' : ''}
              </ThemedText>
              <ThemedText numberOfLines={2}>{item.address}</ThemedText>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {durationOptions.map((d) => (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setEstimatedDuration(item.id, d)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                      backgroundColor: item.estimatedDuration === d ? '#0a7ea4' : '#eee',
                    }}>
                    <ThemedText
                      style={{ color: item.estimatedDuration === d ? 'white' : 'black' }}>
                      {d >= 60 ? `${d / 60}h` : `${d}m`}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => setManualStart(item.id)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 6,
                    backgroundColor: isStart ? '#333' : '#eee',
                  }}>
                  <ThemedText style={{ color: isStart ? 'white' : 'black' }}>Start</ThemedText>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeMilestone(item.id)}
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 6,
                    backgroundColor: '#ffdddd',
                  }}>
                  <ThemedText style={{ color: '#900' }}>Remove</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
    </View>
  );
}