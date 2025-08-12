import { ThemedText } from '@/components/ThemedText';
import { useRouteStore } from '@/store/routeStore';
import { useCallback, useState } from 'react';
import { ActivityIndicator, TextInput, TouchableOpacity, View } from 'react-native';

interface LocationIQResult {
  place_id: string;
  display_name: string;
  lat: string;
  lon: string;
}

const API_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_KEY;

export function MilestoneSearch() {
  const add = useRouteStore((s) => s.addMilestone);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationIQResult[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(
    async (text: string) => {
      setQuery(text);
      if (text.length < 3) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const url = `https://us1.locationiq.com/v1/search?key=${API_KEY}&q=${encodeURIComponent(
          text
        )}&format=json&limit=8`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Search failed');
        const data = (await res.json()) as LocationIQResult[];
        setResults(data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return (
    <View style={{ gap: 8 }}>
      <TextInput
        placeholder="Search a place"
        value={query}
        onChangeText={search}
        style={{
          borderWidth: 1,
            borderColor: '#ccc',
          padding: 10,
          borderRadius: 8,
          backgroundColor: 'white',
        }}
      />
      {loading && <ActivityIndicator />}
      <View style={{ gap: 4 }}>
        {results.map((item) => (
          <TouchableOpacity
            key={item.place_id}
            style={{ paddingVertical: 8 }}
            onPress={() => {
              add({
                id: item.place_id,
                name: item.display_name.split(',')[0],
                address: item.display_name,
                coordinates: { latitude: +item.lat, longitude: +item.lon },
                estimatedDuration: 30,
              });
            }}>
            <ThemedText>{item.display_name}</ThemedText>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}