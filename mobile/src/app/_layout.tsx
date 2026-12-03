import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Aurora } from '@/components/Aurora';
import { SessionProvider } from '@/lib/session';
import { C } from '@/theme';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: 'transparent', card: 'transparent', primary: C.gold, text: C.text },
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ThemeProvider value={theme}>
          <View style={{ flex: 1, backgroundColor: C.ink }}>
            <Aurora />
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' }, animation: 'slide_from_right' }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="signin" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="checkout" options={{ animation: 'slide_from_bottom' }} />
            </Stack>
          </View>
        </ThemeProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
