import { useEffect } from 'react';
import { Platform } from 'react-native';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';

export function usePushToken() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);

  // Push tokens are not supported on web — avoid importing expo-notifications
  // on web entirely to suppress the 'Listening to push token changes' warning.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (!session || !profile) return;

    // Dynamic import so the module only loads on native platforms.
    let cancelled = false;

    (async () => {
      const Notifications = await import('expo-notifications');
      const Constants = (await import('expo-constants')).default;

      if (cancelled) return;
      if (!Constants.isDevice) return;

      const { status: existing } = await Notifications.getPermissionsAsync();
      const finalStatus =
        existing === 'granted'
        ? existing
        : (await Notifications.requestPermissionsAsync()).status;

      if (cancelled || finalStatus !== 'granted') return;

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const { data } = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      );

      if (cancelled || !data || data === profile?.expo_push_token) return;

      await supabase
        .from('profiles')
        .update({ expo_push_token: data })
        .eq('id', session!.user.id);

      if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
        });
      }
    })();

    return () => { cancelled = true; };
  }, [session?.user.id, profile?.expo_push_token]);
}
