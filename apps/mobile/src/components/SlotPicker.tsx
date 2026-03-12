import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import type { ScheduleSlot } from '@roam/types';

interface Props {
  slots: ScheduleSlot[];
  isLoading?: boolean;
  onConfirm: (slot: ScheduleSlot) => Promise<void>;
}

export function SlotPicker({ slots, isLoading, onConfirm }: Props) {
  const [selected, setSelected] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#6D28D9" />
        <Text style={styles.loadingText}>Finding free slots…</Text>
      </View>
    );
  }

  if (slots.length === 0) {
    return <Text style={styles.empty}>No available slots found</Text>;
  }

  const handleConfirm = async () => {
    const slot = slots.find((s) => s.datetime === selected);
    if (!slot) return;
    setConfirming(true);
    try {
      await onConfirm(slot);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <View style={styles.container}>
      {slots.map((slot) => (
        <TouchableOpacity
          key={slot.datetime}
          style={[styles.slot, selected === slot.datetime && styles.slotSelected]}
          onPress={() => setSelected(slot.datetime)}
          activeOpacity={0.7}
        >
          <Text style={styles.slotIcon}>{slot.icon}</Text>
          <View style={styles.slotInfo}>
            <Text style={styles.slotDate}>{formatSlotDate(slot.datetime)}</Text>
            {slot.note ? (
              <Text style={styles.slotNote}>{slot.note}</Text>
            ) : null}
          </View>
          <View style={styles.scoreBar}>
            <View style={[styles.scoreFill, { width: `${slot.score}%` as any }]} />
          </View>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={[styles.confirmBtn, (!selected || confirming) && styles.confirmBtnDisabled]}
        onPress={handleConfirm}
        disabled={!selected || confirming}
      >
        {confirming ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.confirmText}>Confirm this time</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

function formatSlotDate(datetime: string): string {
  const d = new Date(datetime);
  return d.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  center: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  loadingText: { color: '#9CA3AF', fontSize: 13 },
  empty: { color: '#6B7280', textAlign: 'center', paddingVertical: 8, fontSize: 13 },
  slot: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 10,
    padding: 12,
    gap: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  slotSelected: { borderColor: '#6D28D9' },
  slotIcon: { fontSize: 20 },
  slotInfo: { flex: 1 },
  slotDate: { fontSize: 14, fontWeight: '500', color: '#F9FAFB' },
  slotNote: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  scoreBar: { width: 40, height: 4, backgroundColor: '#374151', borderRadius: 2, overflow: 'hidden' },
  scoreFill: { height: '100%', backgroundColor: '#6D28D9', borderRadius: 2 },
  confirmBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmBtnDisabled: { opacity: 0.4 },
  confirmText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
