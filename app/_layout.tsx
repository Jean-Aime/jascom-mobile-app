import { useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_300Light,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useAuthStore } from '@/src/store/authStore';
import { QueryProvider } from '@/src/lib/queryClient';

SplashScreen.preventAutoHideAsync();

const authRoutes = ['/welcome', '/sign-in', '/sign-up', '/forgot-password', '/reset-password', '/verify-email', '/onboarding'];

export default function RootLayout() {
  useFrameworkReady();
  const cleanupRef = useRef<(() => void) | null>(null);

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
    'Inter-Light': Inter_300Light,
  });

  const initialize = useAuthStore((s) => s.initialize);
  const session = useAuthStore((s) => s.session);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isGuest = useAuthStore((s) => s.isGuest);

  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    initialize().then((cleanup) => {
      cleanupRef.current = cleanup;
    });
    return () => {
      cleanupRef.current?.();
    };
  }, [initialize]);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Auth guard: redirect based on session state
  useEffect(() => {
    if (!isInitialized || !fontsLoaded) return;

    const currentPath = `/${segments.join('/')}`;
    const isAuthRoute = authRoutes.some((route) => currentPath.startsWith(route));

    if (!session && !isAuthRoute && !isGuest) {
      // Unauthenticated user trying to access protected route
      router.replace('/welcome');
    } else if (session && isAuthRoute && currentPath !== '/onboarding') {
      // Authenticated user on an auth route (except onboarding) — send to app
      router.replace('/(tabs)');
    } else if (isGuest && isAuthRoute) {
      // Guest user on an auth route — send to app
      router.replace('/(tabs)');
    }
  }, [session, isInitialized, fontsLoaded, isGuest, segments, router]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryProvider>
      <>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </>
    </QueryProvider>
  );
}
