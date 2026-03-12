import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams } from 'expo-router';

const DEFAULT_WIREFRAME_URL = 'http://localhost:5173/wireframe.html?shell=embedded';

export default function WireframeHostScreen() {
  const params = useLocalSearchParams<{ screen?: string; mode?: string }>();
  const [loadError, setLoadError] = useState<string | null>(null);

  const uri = useMemo(() => {
    const configured = process.env.EXPO_PUBLIC_WIREFRAME_URL?.trim() || DEFAULT_WIREFRAME_URL;
    const url = new URL(configured);
    url.searchParams.set('shell', 'embedded');
    url.searchParams.set('mode', params.mode === 'live' ? 'live' : 'baseline');
    if (params.screen) {
      url.searchParams.set('screen', params.screen);
    }
    return url.toString();
  }, [params.mode, params.screen]);

  if (loadError) {
    return (
      <View style={styles.errorWrap}>
        <Text style={styles.errorTitle}>Wireframe Host Failed</Text>
        <Text style={styles.errorBody}>{loadError}</Text>
        <Text style={styles.errorHint}>Set EXPO_PUBLIC_WIREFRAME_URL to a reachable wireframe endpoint.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView
        source={{ uri }}
        style={styles.webview}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color="#7B6FA8" />
            <Text style={styles.loadingText}>Loading roam wireframe...</Text>
          </View>
        )}
        onError={(event) => {
          setLoadError(event.nativeEvent.description || 'Unknown WebView error');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F3FA' },
  webview: { flex: 1, backgroundColor: '#F5F3FA' },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F3FA',
    gap: 10,
  },
  loadingText: {
    color: '#6B6480',
    fontSize: 13,
  },
  errorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#F5F3FA',
  },
  errorTitle: {
    color: '#1E1A2E',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  errorBody: {
    color: '#6B6480',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  errorHint: {
    color: '#7B6FA8',
    fontSize: 12,
    textAlign: 'center',
  },
});
