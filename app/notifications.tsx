import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Bell, Briefcase, MessageCircle, Calendar, TrendingUp,
  CheckCheck, Trash2, X, ShieldCheck, Megaphone,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import {
  useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead,
  useDeleteNotification, useClearAllNotifications,
} from '@/src/hooks/useSmartPlatform';
import { rw, rh, hp } from '@/src/utils/responsive';

const CATEGORY_TABS = ['all', 'job', 'service', 'message', 'verification', 'general'] as const;
type CategoryTab = typeof CATEGORY_TABS[number];

const TAB_LABELS: Record<CategoryTab, string> = {
  all: 'All', job: 'Jobs', service: 'Services',
  message: 'Messages', verification: 'Verification', general: 'General',
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  job_application: Briefcase,
  job_match:       TrendingUp,
  message:         MessageCircle,
  booking:         Calendar,
  booking_request: Calendar,
  verification:    ShieldCheck,
  announcement:    Megaphone,
};

const TYPE_CONFIG: Record<string, { color: string; bg: string }> = {
  job_application: { color: '#2563EB', bg: '#EFF6FF' },
  job_match:       { color: '#16A34A', bg: '#F0FDF4' },
  message:         { color: '#8B5CF6', bg: '#F5F3FF' },
  booking:         { color: '#F59E0B', bg: '#FFFBEB' },
  booking_request: { color: '#F59E0B', bg: '#FFFBEB' },
  verification:    { color: '#14B8A6', bg: '#F0FDFA' },
  announcement:    { color: '#EF4444', bg: '#FEF2F2' },
};

export default function NotificationsScreen() {
  const insets    = useSafeAreaInsets();
  const isGuest   = useAuthStore((s) => s.isGuest);
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');
  const [refreshing, setRefreshing] = useState(false);

  const { data: notifications, isLoading, error, refetch } = useNotifications(activeCategory);
  const markRead    = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();
  const clearAll    = useClearAllNotifications();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all notifications? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: () => clearAll.mutate() },
    ]);
  };

  const header = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <View style={styles.headerLeft}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 ? (
          <View style={styles.headerCountPill}>
            <Text style={styles.headerCountText}>{unreadCount}</Text>
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );

  if (isGuest) {
    return (
      <View style={styles.container}>
        {header}
        <EmptyState
          icon={<Bell size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
          title="Sign in for notifications"
          description="Get alerts for job matches, bookings, messages, and more."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {header}

      {/* Action bar */}
      {(notifications ?? []).length > 0 ? (
        <View style={styles.actionBar}>
          {unreadCount > 0 ? (
            <Pressable onPress={() => markAllRead.mutate()} style={styles.actionBtn}>
              <CheckCheck size={rw(14)} color="#2563EB" strokeWidth={2} />
              <Text style={[styles.actionBtnText, { marginLeft: rw(5) }]}>Mark all read</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={handleClearAll} style={[styles.actionBtn, styles.actionBtnDanger, { marginLeft: rw(8) }]}>
            <Trash2 size={rw(14)} color="#EF4444" strokeWidth={2} />
            <Text style={[styles.actionBtnText, styles.actionBtnTextDanger, { marginLeft: rw(5) }]}>Clear all</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Category tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.tabRow, { paddingHorizontal: hp() }]}
      >
        {CATEGORY_TABS.map((cat, i) => {
          const isActive = activeCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setActiveCategory(cat)}
              style={[styles.tab, i > 0 && { marginLeft: rw(8) }, isActive && styles.tabActive]}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {TAB_LABELS[cat]}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: hp() }}>
          <ListSkeleton count={4} />
        </ScrollView>
      ) : error ? (
        <EmptyState
          icon={<Bell size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your notifications."
        />
      ) : (notifications ?? []).length > 0 ? (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />
          }
        >
          {notifications!.map((notif) => {
            const Icon = TYPE_ICONS[notif.type] ?? Bell;
            const cfg  = TYPE_CONFIG[notif.type] ?? { color: '#64748B', bg: '#F8FAFC' };
            return (
              <Pressable
                key={notif.id}
                style={({ pressed }) => [styles.card, !notif.is_read && styles.cardUnread, pressed && { opacity: 0.95 }]}
                onPress={() => !notif.is_read && markRead.mutate(notif.id)}
              >
                {!notif.is_read ? <View style={styles.unreadDot} /> : null}
                <View style={[styles.iconWrap, { backgroundColor: notif.is_read ? '#F8FAFC' : cfg.bg }]}>
                  <Icon size={rw(20)} color={notif.is_read ? '#94A3B8' : cfg.color} strokeWidth={2} />
                </View>
                <View style={styles.notifBody}>
                  <Text style={[styles.notifTitle, !notif.is_read && styles.notifTitleUnread]}>{notif.title}</Text>
                  <Text style={styles.notifMessage} numberOfLines={2}>{notif.body}</Text>
                  <Text style={styles.notifTime}>
                    {new Date(notif.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <Pressable onPress={() => deleteNotif.mutate(notif.id)} hitSlop={10} style={styles.deleteBtn}>
                  <X size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Bell size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
          title="No notifications"
          description="You're all caught up! New notifications will appear here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:             { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerLeft:         { flexDirection: 'row', alignItems: 'center' },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },
  headerCountPill:    { backgroundColor: '#EF4444', borderRadius: rw(10), paddingHorizontal: rw(7), paddingVertical: rh(2), marginLeft: rw(8) },
  headerCountText:    { fontSize: 11, fontWeight: '700', color: '#fff' },

  // ── Action bar ──
  actionBar:          { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: hp(), paddingVertical: rh(8), backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  actionBtn:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(12), paddingVertical: rh(6), borderRadius: rw(10), backgroundColor: '#EFF6FF' },
  actionBtnDanger:    { backgroundColor: '#FEF2F2' },
  actionBtnText:      { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  actionBtnTextDanger:{ color: '#EF4444' },

  // ── Tabs ──
  tabRow:             { paddingVertical: rh(10) },
  tab:                { paddingHorizontal: rw(14), paddingVertical: rh(7), borderRadius: rw(20), backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive:          { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  tabText:            { fontSize: 12, fontWeight: '500', color: '#64748B' },
  tabTextActive:      { fontSize: 12, fontWeight: '700', color: '#fff' },

  // ── Notification cards ──
  list:               { paddingTop: rh(8), paddingBottom: rh(32) },
  card:               {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#fff', borderRadius: rw(14),
    padding: rw(14), marginBottom: rh(8),
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 1 },
      web:     { boxShadow: '0 1px 4px rgba(0,0,0,0.05)' },
    }),
  },
  cardUnread:         { backgroundColor: '#FAFBFF', borderLeftWidth: rw(3), borderLeftColor: '#2563EB' },
  unreadDot:          { position: 'absolute', top: rh(14), left: rw(5), width: rw(7), height: rw(7), borderRadius: rw(4), backgroundColor: '#2563EB' },
  iconWrap:           { width: rw(44), height: rw(44), borderRadius: rw(13), alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  notifBody:          { flex: 1, marginLeft: rw(12) },
  notifTitle:         { fontSize: 13, fontWeight: '600', color: '#475569' },
  notifTitleUnread:   { color: '#0F172A', fontWeight: '700' },
  notifMessage:       { fontSize: 12, color: '#64748B', marginTop: rh(3), lineHeight: rh(17) },
  notifTime:          { fontSize: 11, color: '#94A3B8', marginTop: rh(5) },
  deleteBtn:          { padding: rw(4) },
});
