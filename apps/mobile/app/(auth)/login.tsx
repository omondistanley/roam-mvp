import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { AUTH_ENABLED } from '../../src/config';

export default function LoginScreen() {
  const { signInWithGoogle, signInWithApple, setDevSession } = useAuth();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (e: any) {
      Alert.alert('Sign-in failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApple = async () => {
    setLoading(true);
    try {
      await signInWithApple();
    } catch (e: any) {
      Alert.alert('Sign-in failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!AUTH_ENABLED) {
      setDevSession();
      return;
    }
    if (!phone.trim()) return;
    setLoading(true);
    try {
      const { api } = await import('../../src/api/client');
      await api.post('/auth/otp/send', { phone: phone.trim() });
      setOtpSent(true);
    } catch {
      Alert.alert('Error', 'Could not send OTP. Please check your number.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!AUTH_ENABLED) {
      setDevSession();
      return;
    }
    if (!otp.trim()) return;
    setLoading(true);
    try {
      const { api } = await import('../../src/api/client');
      const { firebase_token } = await api.post<{ firebase_token: string }>('/auth/otp/verify', {
        phone: phone.trim(),
        token: otp.trim(),
      });
      // Sign into Firebase with custom token
      const { getAuth, signInWithCustomToken } = await import('firebase/auth');
      await signInWithCustomToken(getAuth(), firebase_token);
    } catch {
      Alert.alert('Error', 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.logo}>🌍 roam</Text>
      <Text style={styles.tagline}>Plan together, effortlessly</Text>

      {!AUTH_ENABLED && (
        <TouchableOpacity style={styles.devBtn} onPress={setDevSession}>
          <Text style={styles.devBtnText}>Skip Auth (dev)</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.googleBtn} onPress={handleGoogle} disabled={isLoading}>
        <Text style={styles.googleBtnText}>Continue with Google</Text>
      </TouchableOpacity>

      {Platform.OS === 'ios' && (
        <TouchableOpacity style={styles.appleBtn} onPress={handleApple} disabled={isLoading}>
          <Text style={styles.appleBtnText}>Continue with Apple</Text>
        </TouchableOpacity>
      )}

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or use phone</Text>
        <View style={styles.dividerLine} />
      </View>

      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="+1 555 555 5555"
        placeholderTextColor="#6B7280"
        keyboardType="phone-pad"
        editable={!otpSent}
      />

      {otpSent ? (
        <>
          <TextInput
            style={styles.input}
            value={otp}
            onChangeText={setOtp}
            placeholder="6-digit code"
            placeholderTextColor="#6B7280"
            keyboardType="number-pad"
            maxLength={6}
          />
          <TouchableOpacity style={styles.otpBtn} onPress={handleVerifyOtp} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.otpBtnText}>Verify code</Text>
            )}
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity style={styles.otpBtn} onPress={handleSendOtp} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.otpBtnText}>Send code</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 14,
  },
  logo: { fontSize: 48, marginBottom: 4 },
  tagline: { fontSize: 16, color: '#9CA3AF', marginBottom: 24 },
  devBtn: {
    backgroundColor: '#374151',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    width: '100%',
    alignItems: 'center',
  },
  devBtnText: { color: '#F9FAFB', fontWeight: '600' },
  googleBtn: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
  },
  googleBtnText: { color: '#111827', fontWeight: '600', fontSize: 15 },
  appleBtn: {
    backgroundColor: '#000',
    borderRadius: 10,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  appleBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#374151' },
  dividerText: { color: '#6B7280', fontSize: 12 },
  input: {
    width: '100%',
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#F9FAFB',
    fontSize: 15,
  },
  otpBtn: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    paddingVertical: 14,
    width: '100%',
    alignItems: 'center',
  },
  otpBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
});
