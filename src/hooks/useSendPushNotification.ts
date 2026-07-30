import { supabase } from '@/src/lib/supabase';

/**
 * Sends a push notification to a single user via the Supabase Edge Function.
 * Also writes to the in-app notifications table (handled by the edge function).
 * Fire-and-forget — errors are swallowed so they never break the calling flow.
 */
export async function sendPushNotification(params: {
  userId: string;
  title: string;
  body: string;
  type: string;
  category?: string;
  priority?: 'default' | 'normal' | 'high';
  data?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    await supabase.functions.invoke('send-push-notification', {
      body: {
        user_id:  params.userId,
        title:    params.title,
        body:     params.body,
        type:     params.type,
        category: params.category ?? 'general',
        priority: params.priority ?? 'high',
        data:     params.data ?? {},
      },
    });
  } catch {
    // Never throw — notifications are non-critical
  }
}
