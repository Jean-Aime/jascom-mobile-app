import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';

export function usePushToken() {
  const session = useAuthStore((s) => s.session);
  const profile = useAuthStore((s) => s.profile);

  useEffect(() => {
    if (!session || !profile) return;

    async function register() {
      // Physical device check — emulators can't receive push notifications
      if (!Constants.isDevice) return;

      const { status: existing } = await Notifications.getPermissionsAsync();
      const finalStatus =
        existing === 'granted'
          ? existing
          : (await Notifications.requestPermissionsAsync()).status;

      if (finalStatus !== 'granted') return;

      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const { data } = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      );

      if (!data || data === profile?.expo_push_token) return;

      await supabase
        .from('profiles')
        .update({ expo_push_token: data })
        .eq('id', session!.user.id);
    }

    register();

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
      });
    }
  }, [session?.user.id, profile?.expo_push_token]);
}
