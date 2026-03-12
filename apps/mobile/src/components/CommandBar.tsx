import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Text,
} from 'react-native';
import { api } from '../api/client';

interface CommandResult {
  action: string;
  [key: string]: unknown;
}

interface Props {
  ideaId: string;
  onResult: (result: CommandResult) => void;
}

export function CommandBar({ ideaId, onResult }: Props) {
  const [text, setText] = useState('');
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const result = await api.post<CommandResult>(`/ideas/${ideaId}/command`, {
        text: trimmed,
      });
      onResult(result);
      setText('');
    } catch {
      setError('Command failed — try again');
    } finally {
      setLoading(false);
    }
  }, [text, ideaId, onResult]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder='e.g. "remove @sam" or "move to Saturday"'
        placeholderTextColor="#6B7280"
        returnKeyType="send"
        onSubmitEditing={submit}
        editable={!isLoading}
      />
      <TouchableOpacity
        style={[styles.sendBtn, isLoading && styles.sendBtnDisabled]}
        onPress={submit}
        disabled={isLoading || !text.trim()}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.sendIcon}>↑</Text>
        )}
      </TouchableOpacity>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#F9FAFB',
    paddingVertical: 4,
  },
  sendBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 8,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  sendIcon: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  error: {
    position: 'absolute',
    bottom: -18,
    left: 12,
    fontSize: 11,
    color: '#EF4444',
  },
});
