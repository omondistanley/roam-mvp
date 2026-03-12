import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useIngest } from '../src/hooks/useIngest';
import { IngestProgress } from '../src/components/IngestProgress';

export default function IngestScreen() {
  const [url, setUrl] = useState('');
  const { jobs, isLoading, submitReel } = useIngest();

  const handleSubmit = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    try {
      await submitReel(trimmed);
      setUrl('');
    } catch {
      Alert.alert('Error', 'Could not queue reel. Check the URL and try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <Text style={styles.title}>Add from Reel</Text>
        <Text style={styles.sub}>Paste a TikTok or Instagram URL</Text>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={setUrl}
            placeholder="https://www.tiktok.com/..."
            placeholderTextColor="#6B7280"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <TouchableOpacity
            style={[styles.submitBtn, (!url.trim() || isLoading) && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!url.trim() || isLoading}
          >
            <Text style={styles.submitBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        {jobs.length > 0 && (
          <FlatList
            data={jobs}
            keyExtractor={(j) => j.id}
            renderItem={({ item }) => <IngestProgress job={item} />}
            ItemSeparatorComponent={() => <View style={styles.sep} />}
            style={styles.list}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#111827', padding: 20 },
  title: { fontSize: 20, fontWeight: '700', color: '#F9FAFB', marginBottom: 4 },
  sub: { fontSize: 13, color: '#9CA3AF', marginBottom: 20 },
  inputRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  input: {
    flex: 1,
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#F9FAFB',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { color: '#fff', fontWeight: '600' },
  list: { flex: 1 },
  sep: { height: 10 },
});
