import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '../components/food';
import { StoreProvider, useStore } from '../lib/store';
import { useTheme } from '../lib/theme';

function Screens() {
  const t = useTheme();
  const { ready } = useStore();
  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: t.bg },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="food/[id]" options={{ presentation: 'modal' }} />
      <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal' }} />
      <Stack.Screen name="custom-food" options={{ presentation: 'modal' }} />
      <Stack.Screen name="quick-add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="welcome" options={{ presentation: 'fullScreenModal', gestureEnabled: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <ToastProvider>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Screens />
        </ToastProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
