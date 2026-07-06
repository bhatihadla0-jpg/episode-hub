import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useAppStore } from '@/store/appStore';
import { Platform } from 'react-native';

export default function RootLayout() {
  useFrameworkReady();

  const loadFromStorage = useAppStore((state) => state.loadFromStorage);

  useEffect(() => {
    loadFromStorage();

    if (Platform.OS === 'web') {
      document.body.style.overflow = 'hidden';
    }
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="player/[id]"
          options={{
            headerShown: false,
            animation: 'none',
            presentation: 'fullScreenModal',
          }}
        />
        <Stack.Screen
          name="admin"
          options={{
            headerShown: false,
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
