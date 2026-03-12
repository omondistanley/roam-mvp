import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#111827' },
          headerTintColor: '#F9FAFB',
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: '#111827' },
        }}
      >
        <Stack.Screen name="wireframe" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ideas/new" options={{ title: 'New Plan', presentation: 'modal' }} />
        <Stack.Screen name="ideas/[id]/index" options={{ title: 'Plan' }} />
        <Stack.Screen name="ideas/[id]/schedule" options={{ title: 'Find a Time' }} />
        <Stack.Screen name="ideas/[id]/share" options={{ title: 'Invite People' }} />
        <Stack.Screen name="ingest" options={{ title: 'Add from Reel', presentation: 'modal' }} />
        <Stack.Screen name="map" options={{ title: 'Map' }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
