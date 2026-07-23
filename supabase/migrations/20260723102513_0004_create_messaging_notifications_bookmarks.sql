/*
# JACOM CONNECT — Messaging, notifications, and bookmarks

## Overview
Creates the final three tables for Phase 1: conversations (1-to-1 chat threads),
messages (individual chat messages), notifications (in-app notification feed),
and bookmarks (saved jobs or services by a user).

## New Tables

### conversations
- `id` (uuid, PK)
- `participant_a_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `participant_b_id` (uuid, FK → auth.users, NOT NULL)
- `last_message_id` (uuid, nullable — set by trigger)
- `last_message_at` (timestamptz, nullable)
- `unread_count_a` (integer, default 0)
- `unread_count_b` (integer, default 0)
- `created_at` / `updated_at` (timestamptz)

### messages
- `id` (uuid, PK)
- `conversation_id` (uuid, FK → conversations, NOT NULL)
- `sender_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `body` (text, not null)
- `attachment_url` (text, nullable)
- `is_read` (boolean, default false)
- `created_at` (timestamptz)

### notifications
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `type` (text, not null) — e.g. 'job_application', 'booking_request', 'message'
- `title` (text, not null)
- `body` (text, not null)
- `data` (jsonb, nullable) — payload for deep linking
- `is_read` (boolean, default false)
- `created_at` (timestamptz)

### bookmarks
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `target_type` (enum: job, service) — reuses review_target_type enum
- `target_id` (uuid, NOT NULL)
- `created_at` (timestamptz)
- UNIQUE constraint on (user_id, target_type, target_id) to prevent duplicate bookmarks

## Security
- conversations: participants can read/insert/update their own conversations.
- messages: conversation participants can read; senders can insert their own;
  participants can update (mark as read).
- notifications: users can read/update/delete only their own notifications.
- bookmarks: users can read/insert/delete their own bookmarks.

## Notes
1. Messages CASCADE on conversation deletion.
2. Unique constraint on bookmarks prevents saving the same item twice.
3. `data` jsonb column on notifications supports flexible deep-link payloads.
4. Indexes on participant and user columns for fast lookups.
*/

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_a_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  participant_b_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message_id uuid,
  last_message_at timestamptz,
  unread_count_a integer NOT NULL DEFAULT 0,
  unread_count_b integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "conversations_select_participants" ON conversations;
CREATE POLICY "conversations_select_participants" ON conversations FOR SELECT
  TO authenticated USING (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

DROP POLICY IF EXISTS "conversations_insert_participants" ON conversations;
CREATE POLICY "conversations_insert_participants" ON conversations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

DROP POLICY IF EXISTS "conversations_update_participants" ON conversations;
CREATE POLICY "conversations_update_participants" ON conversations FOR UPDATE
  TO authenticated USING (auth.uid() = participant_a_id OR auth.uid() = participant_b_id)
  WITH CHECK (auth.uid() = participant_a_id OR auth.uid() = participant_b_id);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  attachment_url text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "messages_select_participants" ON messages;
CREATE POLICY "messages_select_participants" ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "messages_insert_participants" ON messages;
CREATE POLICY "messages_insert_participants" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "messages_update_participants" ON messages;
CREATE POLICY "messages_update_participants" ON messages FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (conversations.participant_a_id = auth.uid() OR conversations.participant_b_id = auth.uid())
    )
  );

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  data jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_own" ON notifications;
CREATE POLICY "notifications_insert_own" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Bookmarks table
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type review_target_type NOT NULL CHECK (target_type IN ('job', 'service')),
  target_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id)
);

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bookmarks_select_own" ON bookmarks;
CREATE POLICY "bookmarks_select_own" ON bookmarks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON bookmarks;
CREATE POLICY "bookmarks_insert_own" ON bookmarks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON bookmarks;
CREATE POLICY "bookmarks_delete_own" ON bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Triggers
DROP TRIGGER IF EXISTS conversations_updated_at ON conversations;
CREATE TRIGGER conversations_updated_at BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_participant_a ON conversations(participant_a_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_b ON conversations(participant_b_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
