import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import type { IngestJob } from '@roam/types';

interface Props {
  job: IngestJob;
}

const STATUS_LABEL: Record<string, string> = {
  queued: 'Queued…',
  processing: 'Analysing reel…',
  done: 'Done!',
  failed: 'Failed',
};

const STATUS_COLOR: Record<string, string> = {
  queued: '#F59E0B',
  processing: '#3B82F6',
  done: '#10B981',
  failed: '#EF4444',
};

export function IngestProgress({ job }: Props) {
  const isActive = job.status === 'queued' || job.status === 'processing';
  const color = STATUS_COLOR[job.status] ?? '#6B7280';
  const label = STATUS_LABEL[job.status] ?? job.status;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.platform}>{job.platform.toUpperCase()} reel</Text>
        <View style={[styles.badge, { backgroundColor: color }]}>
          <Text style={styles.badgeText}>{label}</Text>
        </View>
      </View>

      <Text style={styles.url} numberOfLines={1}>
        {job.reel_url}
      </Text>

      {isActive && (
        <View style={styles.progressRow}>
          <ActivityIndicator size="small" color={color} />
          <Text style={[styles.progressText, { color }]}>Processing…</Text>
        </View>
      )}

      {job.status === 'failed' && job.error ? (
        <Text style={styles.error}>{job.error}</Text>
      ) : null}

      {job.status === 'done' && job.idea_id ? (
        <Text style={styles.success}>Idea created ✓</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1F2937',
    borderRadius: 10,
    padding: 14,
    gap: 6,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  platform: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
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
  },
  url: {
    fontSize: 12,
    color: '#6B7280',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  progressText: {
    fontSize: 12,
  },
  error: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  success: {
    fontSize: 12,
    color: '#10B981',
    marginTop: 4,
  },
});
