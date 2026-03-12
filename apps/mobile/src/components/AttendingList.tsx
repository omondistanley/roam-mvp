import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import type { IdeaShare } from '@roam/types';

interface Props {
  shares: IdeaShare[];
}

const RSVP_COLOR: Record<string, string> = {
  accepted: '#10B981',
  declined: '#EF4444',
  pending: '#F59E0B',
  unknown: '#6B7280',
};

export function AttendingList({ shares }: Props) {
  if (shares.length === 0) {
    return <Text style={styles.empty}>No attendees yet</Text>;
  }

  return (
    <View style={styles.container}>
      {shares.map((share) => (
        <View key={share.id} style={styles.row}>
          {share.user?.photo_url ? (
            <Image source={{ uri: share.user.photo_url }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarLetter}>
                {(share.user?.display_name ?? '?')[0].toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.info}>
            <Text style={styles.name}>
              {share.user?.display_name ?? share.user?.username ?? 'Unknown'}
            </Text>
            {share.role === 'organizer' && (
              <Text style={styles.role}>organizer</Text>
            )}
            {share.task ? (
              <Text style={styles.task} numberOfLines={1}>
                🎯 {share.task}
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.rsvpDot,
              { backgroundColor: RSVP_COLOR[share.rsvp_status] ?? '#6B7280' },
            ]}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  empty: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    color: '#D1D5DB',
    fontSize: 14,
    fontWeight: '600',
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 14,
    fontWeight: '500',
    color: '#F9FAFB',
  },
  role: {
    fontSize: 11,
    color: '#A78BFA',
    textTransform: 'capitalize',
  },
  task: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  rsvpDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
