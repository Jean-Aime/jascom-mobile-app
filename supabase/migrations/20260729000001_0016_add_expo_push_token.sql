/*
# JACOM CONNECT — Expo Push Token on profiles (Migration 0016)

Adds expo_push_token to profiles so the send-push-notification Edge Function
can look up the device token for each user.

The app must call updateProfile({ expo_push_token: token }) after
Notifications.getExpoPushTokenAsync() on app launch.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS expo_push_token text;
