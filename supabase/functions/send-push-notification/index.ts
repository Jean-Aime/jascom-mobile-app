import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface PushPayload {
  user_id: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  type: string;
  category?: string;
  priority?: 'default' | 'normal' | 'high';
}

interface ExpoPushMessage {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  priority: 'default' | 'normal' | 'high';
  sound: 'default' | null;
  badge?: number;
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response('Missing authorization', { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Verify caller is an admin
  const token = authHeader.replace('Bearer ', '');
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { data: callerProfile } = await supabase
    .from('profiles')
    .select('admin_role')
    .eq('id', user.id)
    .single();

  if (!callerProfile?.admin_role) {
    return new Response('Forbidden', { status: 403 });
  }

  const payload: PushPayload = await req.json();
  const { user_id, title, body, data, type, category = 'general', priority = 'high' } = payload;

  if (!user_id || !title || !body || !type) {
    return new Response('Missing required fields: user_id, title, body, type', { status: 400 });
  }

  // Write to notifications table first (in-app feed)
  const { error: notifError } = await supabase.from('notifications').insert({
    user_id,
    type,
    title,
    body,
    data: data ?? null,
    category,
    priority,
    is_read: false,
  });

  if (notifError) {
    return new Response(JSON.stringify({ error: notifError.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Fetch the user's Expo push token
  const { data: profile } = await supabase
    .from('profiles')
    .select('expo_push_token')
    .eq('id', user_id)
    .single();

  const pushToken = (profile as Record<string, unknown> | null)?.expo_push_token as string | undefined;

  // If no push token, notification was still saved in-app — return success
  if (!pushToken || !pushToken.startsWith('ExponentPushToken[')) {
    return new Response(JSON.stringify({ success: true, push_sent: false, reason: 'No push token' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Send to Expo Push API
  const message: ExpoPushMessage = {
    to: pushToken,
    title,
    body,
    data,
    priority,
    sound: 'default',
  };

  const expoRes = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Accept-Encoding': 'gzip, deflate',
    },
    body: JSON.stringify(message),
  });

  const expoData = await expoRes.json();

  return new Response(JSON.stringify({ success: true, push_sent: true, expo: expoData }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
