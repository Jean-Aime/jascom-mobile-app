import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Bell, Briefcase, MessageCircle, Calendar, TrendingUp, CheckCheck, Trash2, X, ShieldCheck, Megaphone } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, useDeleteNotification, useClearAllNotifications } from '@/src/hooks/useSmartPlatform';

const CATEGORY_TABS = ['all', 'job', 'service', 'message', 'verification', 'general'] as const;
type CategoryTab = typeof CATEGORY_TABS[number];

const TYPE_ICONS: Record<string, React.ElementType> = {
  job_application: Briefcase,
  job_match:       TrendingUp,
  message:         MessageCircle,
  booking:         Calendar,
  booking_request: Calendar,
  verification:    ShieldCheck,
  announcement:    Megaphone,
};

const TYPE_COLORS: Record<string, { color: string; bg: string }> = {
  job_application: { color: '#2563EB', bg: '#EFF6FF' },
  job_match:       { color: '#16A34A', bg: '#F0FDF4' },
  message:         { color: '#8B5CF6', bg: '#F5F3FF' },
  booking:         { color: '#F59E0B', bg: '#FFFBEB' },
  booking_request: { color: '#F59E0B', bg: '#FFFBEB' },
  verification:    { color: '#14B8A6', bg: '#F0FDFA' },
  announcement:    { color: '#EF4444', bg: '#FEF2F2' },
};

export default function NotificationsScreen() {
  const isGuest  = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');

  const { data: notifications, isLoading, error } = useNotifications(activeCategory);
  const markRead    = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();
  const clearAll    = useClearAllNotifications();

  if (isGuest) return (
    <View style={s.root}>
      <Header title="Notifications" subtitle="Stay updated" showActions={false} />
      <EmptyState
        icon={<Bell size={56} color="#2563EB" strokeWidth={1.5} />}
        title="Sign in for notifications"
        description="Get alerts for job matches, bookings, messages, and more."
      />
    </View>
  );

  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all notifications? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: () => clearAll.mutate() },
    ]);
  };

  return (
    <View style={s.root}>
      <Header title="Notifications" subtitle="Stay updated" showActions />

      {/* Action bar */}
      {(notifications ?? []).length > 0 ? (
        <View style={s.actionBar}>
          {unreadCount > 0 ? (
            <Pressable onPress={() => markAllRead.mutate()} style={s.actionBtn}>
              <CheckCheck size={15} color="#2563EB" strokeWidth={2} />
              <Text style={s.actionBtnText}>Mark all read</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={handleClearAll} style={[s.actionBtn, s.actionBtnDanger]}>
            <Trash2 size={15} color="#EF4444" strokeWidth={2} />
            <Text style={[s.actionBtnText, { color: '#EF4444' }]}>Clear all</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabRow}>
        {CATEGORY_TABS.map((cat) => (
          <Pressable key={cat} onPress={() => setActiveCategory(cat)} style={[s.tab, activeCategory === cat && s.tabActive]}>
            <Text style={[s.tabText, activeCategory === cat && s.tabTextActive]}>
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}><ListSkeleton count={4} /></ScrollView>
      ) : error ? (
        <EmptyState icon={<Bell size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your notifications." />
      ) : (notifications ?? []).length > 0 ? (
        <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
          {notifications!.map((notif) => {
            const Icon = TYPE_ICONS[notif.type] ?? Bell;
            const cfg  = TYPE_COLORS[notif.type] ?? { color: '#64748B', bg: '#F8FAFC' };
            return (
              <Pressable
                key={notif.id}
                style={({ pressed }) => [s.card, !notif.is_read && s.cardUnread, pressed && s.cardPressed]}
                onPress={() => !notif.is_read && markRead.mutate(notif.id)}
              >
                {/* Unread dot */}
                {!notif.is_read ? <View style={s.unreadDot} /> : null}

                <View style={[s.iconWrap, { backgroundColor: notif.is_read ? '#F8FAFC' : cfg.bg }]}>
                  <Icon size={20} color={notif.is_read ? '#94A3B8' : cfg.color} strokeWidth={2} />
                </View>

                <View style={s.notifBody}>
                  <Text style={[s.notifTitle, !notif.is_read && s.notifTitleUnread]}>{notif.title}</Text>
                  <Text style={s.notifMessage} numberOfLines={2}>{notif.body}</Text>
                  <Text style={s.notifTime}>
                    {new Date(notif.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>

                <Pressable onPress={() => deleteNotif.mutate(notif.id)} hitSlop={10} style={s.deleteBtn}>
                  <X size={15} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState icon={<Bell size={56} color="#2563EB" strokeWidth={1.5} />} title="No notifications" description="You're all caught up! New notifications will appear here." />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F1F5F9' },
  list:   { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },

  actionBar:       { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  actionBtn:       { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#EFF6FF' },
  actionBtnDanger: { backgroundColor: '#FEF2F2' },
  actionBtnText:   { fontSize: 12, fontWeight: '600', color: '#2563EB' },

  tabRow:       { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tab:          { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive:    { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  tabText:      { fontSize: 12, fontWeight: '500', color: '#64748B' },
  tabTextActive:{ fontSize: 12, fontWeight: '700', color: '#2563EB' },

  card: {
    flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#fff',
    borderRadius: 14, padding: 14, marginBottom: 8, gap: 12,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 }, android: { elevation: 1 } }),
  },
  cardUnread:  { backgroundColor: '#FAFBFF', borderLeftWidth: 3, borderLeftColor: '#2563EB' },
  cardPressed: { opacity: 0.95 },
  unreadDot:   { position: 'absolute', top: 14, left: 6, width: 7, height: 7, borderRadius: 4, backgroundColor: '#2563EB' },

  iconWrap:   { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  notifBody:  { flex: 1 },
  notifTitle: { fontSize: 13, fontWeight: '600', color: '#475569' },
  notifTitleUnread: { color: '#0F172A', fontWeight: '700' },
  notifMessage: { fontSize: 12, color: '#64748B', marginTop: 3, lineHeight: 17 },
  notifTime:    { fontSize: 11, color: '#94A3B8', marginTop: 5 },
  deleteBtn:    { padding: 4 },
});
