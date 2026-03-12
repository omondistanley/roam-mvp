import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useIdeas } from '../../src/hooks/useIdeas';
import { useAuth } from '../../src/hooks/useAuth';
import { IdeaCard } from '../../src/components/IdeaCard';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { ideas, isLoading, refresh } = useIdeas();

  const recent = ideas.slice(0, 10);

  return (
    <View style={styles.container}>
      <FlatList
        data={recent}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <IdeaCard
            idea={item}
            onPress={() => router.push(`/ideas/${item.id}`)}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.greeting}>
              Hey {user?.display_name?.split(' ')[0] ?? 'there'} 👋
            </Text>
            <Text style={styles.sub}>What are you planning?</Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.newBtn}
                onPress={() => router.push('/ideas/new')}
              >
                <Text style={styles.newBtnText}>+ New Plan</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.reelBtn}
                onPress={() => router.push('/ingest')}
              >
                <Text style={styles.reelBtnText}>🎬 From Reel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.mapBtn}
                onPress={() => router.push('/map')}
              >
                <Text style={styles.mapBtnText}>🗺️</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Recent Plans</Text>
          </View>
        }
        ListEmptyComponent={
          isLoading ? null : (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🗺️</Text>
              <Text style={styles.emptyText}>No plans yet</Text>
              <Text style={styles.emptySub}>Tap "+ New Plan" to get started</Text>
            </View>
          )
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor="#6D28D9" />
        }
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  list: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 16 },
  greeting: { fontSize: 24, fontWeight: '700', color: '#F9FAFB', marginBottom: 4 },
  sub: { fontSize: 14, color: '#9CA3AF', marginBottom: 20 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  newBtn: {
    flex: 1,
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  newBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  reelBtn: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  reelBtnText: { color: '#F9FAFB', fontWeight: '600', fontSize: 15 },
  mapBtn: {
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  mapBtnText: { fontSize: 18 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#F9FAFB' },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#F9FAFB' },
  emptySub: { fontSize: 14, color: '#6B7280' },
});
