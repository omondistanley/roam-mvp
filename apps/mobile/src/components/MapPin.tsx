import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Idea } from '@roam/types';

interface Props {
  idea: Idea;
  onPress?: () => void;
  selected?: boolean;
}

export function MapPin({ idea, onPress, selected }: Props) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container} activeOpacity={0.8}>
      <View style={[styles.pin, selected && styles.pinSelected]}>
        <Text style={styles.emoji}>{getIdeaEmoji(idea)}</Text>
      </View>
      {selected && (
        <View style={styles.callout}>
          <Text style={styles.calloutTitle} numberOfLines={1}>
            {idea.title}
          </Text>
          {idea.location_name ? (
            <Text style={styles.calloutSub} numberOfLines={1}>
              {idea.location_name}
            </Text>
          ) : null}
        </View>
      )}
      <View style={styles.tail} />
    </TouchableOpacity>
  );
}

function getIdeaEmoji(idea: Idea): string {
  if (idea.plan_type === 'date') return '❤️';
  if (idea.plan_type === 'solo') return '🧍';
  const tag = idea.tags[0];
  if (tag?.includes('food') || tag?.includes('restaurant')) return '🍜';
  if (tag?.includes('hike') || tag?.includes('outdoor')) return '🥾';
  if (tag?.includes('bar') || tag?.includes('drink')) return '🍺';
  if (tag?.includes('movie') || tag?.includes('film')) return '🎬';
  return '📍';
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  pin: {
    backgroundColor: '#6D28D9',
    borderRadius: 20,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  pinSelected: {
    backgroundColor: '#4C1D95',
    transform: [{ scale: 1.15 }],
  },
  emoji: {
    fontSize: 16,
  },
  callout: {
    position: 'absolute',
    bottom: 42,
    backgroundColor: '#111827',
    borderRadius: 8,
    padding: 8,
    minWidth: 120,
    maxWidth: 160,
    borderWidth: 1,
    borderColor: '#374151',
  },
  calloutTitle: {
    color: '#F9FAFB',
    fontSize: 12,
    fontWeight: '600',
  },
  calloutSub: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 2,
  },
  tail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#6D28D9',
    marginTop: -2,
  },
});
