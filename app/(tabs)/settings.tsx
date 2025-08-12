import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { StyleSheet, Switch, View } from 'react-native';
import { useState } from 'react';

export default function SettingsScreen() {
  const [bgTracking, setBgTracking] = useState(false);
  const [notify, setNotify] = useState(true);

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">Settings</ThemedText>
      <View style={styles.row}>
        <ThemedText style={styles.label}>Background Tracking (future)</ThemedText>
        <Switch value={bgTracking} onValueChange={setBgTracking} />
      </View>
      <View style={styles.row}>
        <ThemedText style={styles.label}>Notifications</ThemedText>
        <Switch value={notify} onValueChange={setNotify} />
      </View>
      <ThemedText style={{ opacity: 0.6 }}>
        More preferences (units, map style, privacy) can be added here.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 20 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#0a7ea410',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  label: { fontSize: 16 },
});