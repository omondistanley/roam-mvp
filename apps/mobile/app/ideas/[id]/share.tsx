import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { invitesApi } from '../../../src/api/invites';
import { ideasApi } from '../../../src/api/ideas';
import { AttendingList } from '../../../src/components/AttendingList';
import type { IdeaShare } from '@roam/types';

export default function ShareScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shares, setShares] = useState<IdeaShare[]>([]);
  const [username, setUsername] = useState('');
  const [isSending, setSending] = useState(false);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    ideasApi
      .getShares(id)
      .then(setShares)
      .finally(() => setLoading(false));
  }, [id]);

  const handleInvite = async () => {
    const trimmed = username.trim();
    if (!trimmed) return;
    setSending(true);
    try {
      const newShares = await invitesApi.send(id, {
        invitees: [{ username: trimmed.startsWith('@') ? trimmed : `@${trimmed}` }],
      });
      setShares((prev) => [...prev, ...newShares]);
      setUsername('');
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not send invite.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Invite people</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="@username"
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!username.trim() || isSending) && styles.sendBtnDisabled]}
          onPress={handleInvite}
          disabled={!username.trim() || isSending}
        >
          {isSending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.sendBtnText}>Invite</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Attendees</Text>

      {isLoading ? (
        <ActivityIndicator color="#6D28D9" style={{ marginTop: 20 }} />
      ) : (
        <AttendingList shares={shares} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111827' },
  content: { padding: 20, paddingBottom: 48 },
  title: { fontSize: 20, fontWeight: '700', color: '#F9FAFB', marginBottom: 20 },
  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  input: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#F9FAFB',
    fontSize: 15,
  },
  sendBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#9CA3AF', marginBottom: 12 },
});
