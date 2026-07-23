import { useEffect } from 'react';
import { Redirect, Stack, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';

export default function AdminLayout() {
  const profile = useAuthStore((s) => s.profile);
  const session = useAuthStore((s) => s.session);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isGuest = useAuthStore((s) => s.isGuest);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!isInitialized) return;
    if (!session || isGuest || !profile?.admin_role) {
      router.replace('/(tabs)');
    }
  }, [session, isGuest, profile, isInitialized, router]);

  if (!isInitialized) return null;
  if (!session || isGuest || !profile?.admin_role) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="users" />
      <Stack.Screen name="companies" />
      <Stack.Screen name="professionals" />
      <Stack.Screen name="jobs" />
      <Stack.Screen name="services" />
      <Stack.Screen name="bookings" />
      <Stack.Screen name="applications" />
      <Stack.Screen name="reports" />
      <Stack.Screen name="verification" />
      <Stack.Screen name="moderation" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="cms" />
      <Stack.Screen name="analytics" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="audit-logs" />
    </Stack>
  );
}
