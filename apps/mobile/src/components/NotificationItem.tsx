import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Notification } from '@roam/types';

interface Props {
  notification: Notification;
  onPress?: () => void;
}

const TYPE_ICON: Record<string, string> = {
  invite: '📩',
  rsvp: '✅',
  task: '🎯',
  ingest_done: '🎬',
  reminder: '⏰',
  default: '🔔',
};

export function NotificationItem({ notification, onPress }: Props) {
  const icon = TYPE_ICON[notification.type] ?? TYPE_ICON.default;
  const timeAgo = formatTimeAgo(notification.created_at);

  return (
    <TouchableOpacity
      style={[styles.container, !notification.read && styles.unread]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.content}>
        <Text style={styles.text}>{notification.text}</Text>
        <Text style={styles.time}>{timeAgo}</Text>
      </View>
      {!notification.read && <View style={styles.dot} />}
    </TouchableOpacity>
  );
}

function formatTimeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    gap: 10,
  },
  unread: {
    backgroundColor: '#1E1B4B',
  },
  icon: { fontSize: 20, marginTop: 1 },
  content: { flex: 1 },
  text: { fontSize: 14, color: '#F9FAFB', lineHeight: 20 },
  time: { fontSize: 11, color: '#6B7280', marginTop: 4 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6D28D9',
    marginTop: 6,
  },
});
