import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ideasApi } from '../../src/api/ideas';
import type { Idea } from '@roam/types';

export default function NewIdeaScreen() {
  const router = useRouter();
  const [rawText, setRawText] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [result, setResult] = useState<Idea | null>(null);

  const handleCreate = async () => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const idea = await ideasApi.create({ raw_text: trimmed });
      setResult(idea);
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not create plan.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    if (!result) return;
    router.replace(`/ideas/${result.id}`);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {!result ? (
          <>
            <Text style={styles.title}>Describe your plan</Text>
            <Text style={styles.hint}>
              e.g. "Ramen with Sam and Alex this Saturday, I'll book the place and Sam brings drinks"
            </Text>

            <TextInput
              style={styles.input}
              value={rawText}
              onChangeText={setRawText}
              placeholder="What do you want to do?"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              autoFocus
            />

            <TouchableOpacity
              style={[styles.submitBtn, (!rawText.trim() || isLoading) && styles.submitBtnDisabled]}
              onPress={handleCreate}
              disabled={!rawText.trim() || isLoading}
            >
              {isLoading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#fff" />
                  <Text style={styles.submitBtnText}>AI is parsing…</Text>
                </View>
              ) : (
                <Text style={styles.submitBtnText}>✨ Create Plan</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.result}>
            <Text style={styles.resultEmoji}>✅</Text>
            <Text style={styles.resultTitle}>{result.title}</Text>

            {result.ai_enriched && (
              <View style={styles.aiCard}>
                <Text style={styles.aiCardTitle}>AI extracted</Text>
                {result.location_name ? (
                  <Text style={styles.aiRow}>📍 {result.location_name}</Text>
                ) : null}
                {result.estimated_minutes ? (
                  <Text style={styles.aiRow}>⏱ ~{result.estimated_minutes} min</Text>
                ) : null}
                {result.tags.length > 0 && (
                  <Text style={styles.aiRow}>🏷 {result.tags.join(', ')}</Text>
                )}
                {(result.invitees?.length ?? 0) > 0 && (
                  <Text style={styles.aiRow}>
                    👥 {(result.invitees as any[]).map((i: any) => i.username ?? i).join(', ')}
                  </Text>
                )}
              </View>
            )}

            <TouchableOpacity style={styles.openBtn} onPress={handleOpen}>
              <Text style={styles.openBtnText}>Open plan →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#111827' },
  content: { padding: 24, paddingBottom: 48 },
  title: { fontSize: 22, fontWeight: '700', color: '#F9FAFB', marginBottom: 8 },
  hint: { fontSize: 13, color: '#6B7280', marginBottom: 20, lineHeight: 18 },
  input: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 14,
    color: '#F9FAFB',
    fontSize: 15,
    minHeight: 120,
    marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  result: { alignItems: 'center', gap: 16 },
  resultEmoji: { fontSize: 48 },
  resultTitle: { fontSize: 22, fontWeight: '700', color: '#F9FAFB', textAlign: 'center' },
  aiCard: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    gap: 8,
  },
  aiCardTitle: { fontSize: 12, fontWeight: '700', color: '#A78BFA', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  aiRow: { fontSize: 14, color: '#D1D5DB' },
  openBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    marginTop: 8,
  },
  openBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
