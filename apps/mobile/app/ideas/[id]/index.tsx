import React, { useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useIdea } from '../../../src/hooks/useIdeas';
import { AttendingList } from '../../../src/components/AttendingList';
import { CommandBar } from '../../../src/components/CommandBar';
import { ideasApi } from '../../../src/api/ideas';

export default function IdeaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { idea, isLoading, refresh, update } = useIdea(id);

  const handleCommandResult = useCallback(
    async (result: any) => {
      // Refresh the idea after any command mutation
      if (['remove_person', 'add_person', 'update_time', 'update_status', 'cancel_plan'].includes(result.action)) {
        await refresh();
      }
    },
    [refresh],
  );

  const handleDelete = () => {
    Alert.alert('Delete plan', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await ideasApi.delete(id);
          router.back();
        },
      },
    ]);
  };

  if (!idea && isLoading) {
    return (
      <View style={styles.center}>
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  if (!idea) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Plan not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor="#6D28D9" />}
    >
      {/* Title + status */}
      <Text style={styles.title}>{idea.title}</Text>
      {idea.location_name && (
        <Text style={styles.location}>📍 {idea.location_name}</Text>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push(`/ideas/${id}/schedule`)}
        >
          <Text style={styles.actionBtnText}>📅 Schedule</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push(`/ideas/${id}/share`)}
        >
          <Text style={styles.actionBtnText}>👥 Invite</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={handleDelete}>
          <Text style={styles.deleteBtnText}>🗑</Text>
        </TouchableOpacity>
      </View>

      {/* AI data card */}
      {idea.ai_enriched && idea.ai_data && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✨ AI insights</Text>
          {idea.ai_data.activity_type && (
            <Text style={styles.cardRow}>Type: {idea.ai_data.activity_type}</Text>
          )}
          {idea.ai_data.effort_level && (
            <Text style={styles.cardRow}>Effort: {idea.ai_data.effort_level}</Text>
          )}
          {idea.ai_data.suggested_tags?.length > 0 && (
            <Text style={styles.cardRow}>Tags: {idea.ai_data.suggested_tags.join(', ')}</Text>
          )}
        </View>
      )}

      {/* Attendees */}
      {(idea.shares?.length ?? 0) > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>👥 Attending</Text>
          <AttendingList shares={idea.shares ?? []} />
        </View>
      )}

      {/* Notes */}
      {idea.notes && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Notes</Text>
          <Text style={styles.notes}>{idea.notes}</Text>
        </View>
      )}

      {/* Command bar */}
      <View style={styles.commandSection}>
        <Text style={styles.commandLabel}>Quick actions</Text>
        <CommandBar ideaId={id} onResult={handleCommandResult} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  content: { padding: 20, paddingBottom: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111827' },
  loadingText: { color: '#9CA3AF' },
  errorText: { color: '#EF4444' },
  title: { fontSize: 22, fontWeight: '700', color: '#F9FAFB', marginBottom: 6 },
  location: { fontSize: 14, color: '#9CA3AF', marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  actionBtn: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  actionBtnText: { color: '#F9FAFB', fontWeight: '500', fontSize: 14 },
  deleteBtn: { flex: 0, paddingHorizontal: 16 },
  deleteBtnText: { fontSize: 18 },
  card: { backgroundColor: '#1F2937', borderRadius: 12, padding: 16, marginBottom: 14, gap: 6 },
  cardTitle: { fontSize: 13, fontWeight: '700', color: '#A78BFA', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  cardRow: { fontSize: 14, color: '#D1D5DB' },
  notes: { fontSize: 14, color: '#D1D5DB', lineHeight: 20 },
  commandSection: { marginTop: 8 },
  commandLabel: { fontSize: 13, fontWeight: '600', color: '#9CA3AF', marginBottom: 8 },
});
