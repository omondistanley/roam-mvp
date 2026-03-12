import React, { useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useIdeas } from '../src/hooks/useIdeas';
import { MapPin } from '../src/components/MapPin';
import { useRouter } from 'expo-router';

const DEFAULT_REGION: Region = {
  latitude: 51.5074,
  longitude: -0.1278,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

export default function MapScreen() {
  const router = useRouter();
  const { ideas } = useIdeas();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pinned = ideas.filter((i) => i.lat != null && i.lng != null);

  return (
    <View style={styles.container}>
      {pinned.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No ideas with locations yet</Text>
        </View>
      ) : (
        <MapView
          style={styles.map}
          initialRegion={DEFAULT_REGION}
          showsUserLocation
        >
          {pinned.map((idea) => (
            <Marker
              key={idea.id}
              coordinate={{ latitude: idea.lat!, longitude: idea.lng! }}
              onPress={() => setSelectedId(idea.id === selectedId ? null : idea.id)}
            >
              <MapPin
                idea={idea}
                selected={idea.id === selectedId}
                onPress={() => router.push(`/ideas/${idea.id}`)}
              />
            </Marker>
          ))}
        </MapView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  map: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#6B7280', fontSize: 14 },
});
