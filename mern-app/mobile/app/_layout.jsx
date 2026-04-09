import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import useAuthStore from '../src/store/authStore';
import { colors } from '../src/utils/theme';

export default function RootLayout() {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle:      { backgroundColor: colors.white },
          headerTintColor:  colors.primary,
          headerTitleStyle: { fontWeight: '700', color: colors.gray800 },
          headerShadowVisible: false,
          contentStyle:     { backgroundColor: colors.gray50 },
        }}
      >
        <Stack.Screen name="(auth)"  options={{ headerShown: false }} />
        <Stack.Screen name="(app)"   options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
