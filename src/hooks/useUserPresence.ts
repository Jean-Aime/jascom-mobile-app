import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';

const HEARTBEAT_MS = 5 * 60 * 1000; // 5 minutes

async function setPresence(userId: string, isOnline: boolean) {
  await supabase.from('user_presence').upsert(
    { user_id: userId, is_online: isOnline, last_seen: new Date().toISOString() },
    { onConflict: 'user_id' },
  );
}

export function useUserPresence() {
  const session = useAuthStore((s) => s.session);
  const userId = session?.user.id;
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!userId) return;

    setPresence(userId, true);

    heartbeatRef.current = setInterval(() => {
      setPresence(userId, true);
    }, HEARTBEAT_MS);

    const handleAppState = (next: AppStateStatus) => {
      if (next === 'active') {
        setPresence(userId, true);
      } else {
        setPresence(userId, false);
      }
    };

    const sub = AppState.addEventListener('change', handleAppState);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      sub.remove();
      setPresence(userId, false);
    };
  }, [userId]);
}
