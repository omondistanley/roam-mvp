import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { scheduleApi } from '../../../src/api/schedule';
import { SlotPicker } from '../../../src/components/SlotPicker';
import type { ScheduleSlot } from '@roam/types';

export default function ScheduleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    scheduleApi
      .getSlots(id)
      .then(setSlots)
      .catch(() => Alert.alert('Error', 'Could not load slots.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleConfirm = async (slot: ScheduleSlot) => {
    try {
      await scheduleApi.confirm(id, { datetime: slot.datetime });
      Alert.alert('Confirmed!', 'Calendar event created.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Error', 'Could not confirm slot.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Find the best time</Text>
      <Text style={styles.sub}>Based on everyone's availability</Text>
      <SlotPicker slots={slots} isLoading={isLoading} onConfirm={handleConfirm} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827', padding: 20 },
  title: { fontSize: 20, fontWeight: '700', color: '#F9FAFB', marginBottom: 4 },
  sub: { fontSize: 13, color: '#9CA3AF', marginBottom: 20 },
});
