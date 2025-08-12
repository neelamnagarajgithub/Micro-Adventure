import { useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert, TextInput, Button } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useRouteStore } from '@/store/routeStore';

export default function RoutesScreen() {
  const { savedRoutes, reuseSaved, deleteSaved, importRoute } = useRouteStore();
  const [filter, setFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [code, setCode] = useState('');

  const data = savedRoutes.filter(r => {
    if (filter === 'all') return true;
    if (filter === 'completed') return !!r.completedAt;
    return !r.completedAt;
  });

  return (
    <View style={styles.container}>
      <ThemedText type="title">Routes</ThemedText>
      <View style={styles.filterRow}>
        {(['all','active','completed'] as const).map(f => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}>
            <ThemedText style={{ color: filter === f ? 'white' : '#222' }}>{f}</ThemedText>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.importRow}>
        <TextInput
          placeholder="Paste route code"
          value={code}
          onChangeText={setCode}
          style={styles.input}
        />
        <Button title="Import" onPress={() => {
          if (importRoute(code.trim())) {
            setCode('');
          }
        }} />
      </View>
      <FlatList
        data={data}
        keyExtractor={i => i.id}
        ListEmptyComponent={<ThemedText>No saved routes.</ThemedText>}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => reuseSaved(item.id)}
            onLongPress={() =>
              Alert.alert('Delete Route', 'Remove this saved route?', [
                { text: 'Cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => deleteSaved(item.id) },
              ])
            }
            style={styles.card}>
            <ThemedText type="defaultSemiBold">
              {item.name}
            </ThemedText>
            <ThemedText style={styles.meta}>
              {new Date(item.createdAt).toLocaleString()}
              {item.completedAt ? ' • Completed' : ''}
            </ThemedText>
            <ThemedText style={styles.metaSmall}>
              {item.snapshot.milestones.length} milestones • {(item.snapshot.totalDistance/1000).toFixed(2)} km
            </ThemedText>
          </TouchableOpacity>
        )}
        contentContainerStyle={{ gap: 12, paddingTop: 8 }}
      />
      <ThemedText style={styles.hint}>
        Tap to reuse. Long press to delete.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, gap: 14 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#e1e1e1',
  },
  filterBtnActive: { backgroundColor: '#0a7ea4' },
  card: {
    backgroundColor: '#0a7ea410',
    padding: 14,
    borderRadius: 12,
    gap: 4,
  },
  meta: { fontSize: 12, opacity: 0.7 },
  metaSmall: { fontSize: 11, opacity: 0.6 },
  hint: { textAlign: 'center', opacity: 0.5, marginTop: 8, fontSize: 11 },
  input: { flex:1, borderWidth:1,borderColor:'#ccc',borderRadius:8,paddingHorizontal:8,paddingVertical:6, backgroundColor:'white' },
  importRow: { flexDirection:'row', gap:8, alignItems:'center' },
});