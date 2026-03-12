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
} from 'react-native';
import { useRouter } from 'expo-router';
import { usersApi } from '../../src/api/users';
import { useAuthStore } from '../../src/store/authStore';

const STEP_LABELS = ['Your name', 'Pick a username', 'Your city'];

export default function OnboardScreen() {
  const router = useRouter();
  const { updateUser } = useAuthStore();
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('');
  const [isLoading, setLoading] = useState(false);

  const isLastStep = step === 2;

  const handleNext = async () => {
    if (step === 0 && !displayName.trim()) return;
    if (step === 1 && !username.trim()) return;

    if (!isLastStep) {
      setStep((s) => s + 1);
      return;
    }

    // Submit
    setLoading(true);
    try {
      const updated = await usersApi.update({
        display_name: displayName.trim(),
        username: username.trim().startsWith('@')
          ? username.trim()
          : `@${username.trim()}`,
        city: city.trim() || undefined,
      });
      updateUser({ ...updated, is_onboarded: true });
      // Trigger the root layout redirect
      await usersApi.update({ city: city.trim() || undefined });
      router.replace('/(tabs)/');
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not save your profile. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.logo}>🌍 roam</Text>
      <Text style={styles.stepLabel}>{STEP_LABELS[step]}</Text>

      {/* Step indicator */}
      <View style={styles.steps}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[styles.stepDot, i <= step && styles.stepDotActive]}
          />
        ))}
      </View>

      {step === 0 && (
        <TextInput
          style={styles.input}
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Jane Smith"
          placeholderTextColor="#6B7280"
          autoFocus
        />
      )}

      {step === 1 && (
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="@jane"
          placeholderTextColor="#6B7280"
          autoCapitalize="none"
          autoFocus
        />
      )}

      {step === 2 && (
        <TextInput
          style={styles.input}
          value={city}
          onChangeText={setCity}
          placeholder="London (optional)"
          placeholderTextColor="#6B7280"
          autoFocus
        />
      )}

      <TouchableOpacity style={styles.nextBtn} onPress={handleNext} disabled={isLoading}>
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.nextBtnText}>{isLastStep ? "Let's go" : 'Next'}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  logo: { fontSize: 40 },
  stepLabel: { fontSize: 22, fontWeight: '700', color: '#F9FAFB' },
  steps: { flexDirection: 'row', gap: 8 },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#374151',
  },
  stepDotActive: { backgroundColor: '#6D28D9' },
  input: {
    width: '100%',
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: '#F9FAFB',
    fontSize: 16,
  },
  nextBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
  },
  nextBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
});
