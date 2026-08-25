import { patchShadowWarnings } from '@/src/lib/suppressWarnings';
// Suppress NativeWind/RNW shadow deprecation warnings as early as possible
patchShadowWarnings();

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
import { usePushToken } from '@/src/hooks/usePushToken';
import { useUserPresence } from '@/src/hooks/useUserPresence';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { QueryProvider } from '@/src/lib/queryClient';
import { MobileFrame } from '@/src/components/layout/MobileFrame';

SplashScreen.preventAutoHideAsync();

const authRoutes = [
  '/welcome', '/sign-in', '/sign-up', '/forgot-password',
  '/reset-password', '/verify-email', '/verify-phone', '/onboarding',
];

export default function RootLayout() {
  useFrameworkReady();
  usePushToken();
  useUserPresence();
  const cleanupRef = useRef<(() => void) | null>(null);

  const [fontsLoaded, fontError] = useFonts({
    'Inter-Regular':  Inter_400Regular,
    'Inter-Medium':   Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold':     Inter_700Bold,
    'Inter-Light':    Inter_300Light,
  });

  const initialize    = useAuthStore((s) => s.initialize);
  const loadSettings  = useSettingsStore((s) => s.load);
  const session       = useAuthStore((s) => s.session);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isGuest       = useAuthStore((s) => s.isGuest);
  const profile       = useAuthStore((s) => s.profile);

  const router   = useRouter();
  const segments = useSegments();

  useEffect(() => {
    initialize().then((cleanup) => { cleanupRef.current = cleanup; });
    loadSettings();
    return () => { cleanupRef.current?.(); };
  }, [initialize, loadSettings]);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  // Auth guard — role-aware redirect
  useEffect(() => {
    if (!isInitialized || !fontsLoaded) return;

    const currentPath = `/${segments.join('/')}`;
    const isAuthRoute = authRoutes.some((r) => currentPath.startsWith(r));

    if (!session && !isAuthRoute && !isGuest) {
      router.replace('/welcome');
    } else if (session && !isGuest) {
      // Profile not yet loaded — stay put, do not redirect
      if (!profile) return;

      // Onboarding funnel: email must be verified first
      if (!profile.email_verified) {
        // Allow /verify-email and /sign-up to render without redirect loop
        if (currentPath !== '/verify-email' && currentPath !== '/sign-up') {
          router.replace('/verify-email');
        }
        return;
      }

      // Phone must be verified second
      if (!profile.phone_verified) {
        if (currentPath !== '/verify-phone') router.replace('/verify-phone');
        return;
      }

      // Fully verified — always land on main tabs (profile completion is optional/inline)
      if (isAuthRoute && currentPath !== '/onboarding') {
        router.replace('/(tabs)');
      }
    } else if (isGuest && isAuthRoute) {
      router.replace('/(tabs)');
    }
  }, [session, isInitialized, fontsLoaded, isGuest, segments, router, profile]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryProvider>
      <MobileFrame>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)"       options={{ headerShown: false }} />
          <Stack.Screen name="admin"         options={{ headerShown: false }} />
          <Stack.Screen name="job-seeker"    options={{ headerShown: false }} />
          <Stack.Screen name="employer"      options={{ headerShown: false }} />
          <Stack.Screen name="verify-phone"  options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style="auto" />
      </MobileFrame>
    </QueryProvider>
  );
}
