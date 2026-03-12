import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Idea } from '@roam/types';

interface Props {
  idea: Idea;
  onPress?: () => void;
}

const STATUS_COLOR: Record<string, string> = {
  saved: '#6B7280',
  planned: '#3B82F6',
  done: '#10B981',
  cancelled: '#EF4444',
};

export function IdeaCard({ idea, onPress }: Props) {
  const statusColor = STATUS_COLOR[idea.status] ?? '#6B7280';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>
          {idea.title}
        </Text>
        <View style={[styles.badge, { backgroundColor: statusColor }]}>
          <Text style={styles.badgeText}>{idea.status}</Text>
        </View>
      </View>

      {idea.location_name ? (
        <Text style={styles.location} numberOfLines={1}>
          📍 {idea.location_name}
        </Text>
      ) : null}

      {idea.tags.length > 0 && (
        <View style={styles.tags}>
          {idea.tags.slice(0, 3).map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        {idea.ai_enriched && (
          <Text style={styles.aiChip}>✨ AI enriched</Text>
        )}
        {(idea.shares?.length ?? 0) > 0 && (
          <Text style={styles.shareCount}>
            👥 {idea.shares!.length}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#F9FAFB',
    marginRight: 8,
  },
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    textTransform: 'capitalize',
  },
  location: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  tag: {
    backgroundColor: '#374151',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 11,
    color: '#D1D5DB',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
  },
  aiChip: {
    fontSize: 11,
    color: '#A78BFA',
  },
  shareCount: {
    fontSize: 11,
    color: '#9CA3AF',
  },
});
