import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { Bell, Briefcase, MessageCircle, Calendar, TrendingUp, ChevronRight, CheckCheck, Trash2, X, ShieldCheck, Megaphone } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, useDeleteNotification, useClearAllNotifications } from '@/src/hooks/useSmartPlatform';

const categoryTabs = ['all', 'job', 'service', 'message', 'verification', 'general'] as const;
type CategoryTab = typeof categoryTabs[number];

const typeIcons: Record<string, typeof Bell> = {
  job_application: Briefcase,
  job_match: TrendingUp,
  message: MessageCircle,
  booking: Calendar,
  booking_request: Calendar,
  verification: ShieldCheck,
  announcement: Megaphone,
};

export default function NotificationsScreen() {
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [activeCategory, setActiveCategory] = useState<CategoryTab>('all');
  const [showGuestModal, setShowGuestModal] = useState(false);

  const { data: notifications, isLoading, error } = useNotifications(activeCategory);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();
  const clearAll = useClearAllNotifications();

  if (isGuest) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Notifications" subtitle="Stay updated" showActions={false} />
        <View className="flex-1 items-center justify-center px-5">
          <View style={styles.guestIcon}><Bell size={48} color="#2563EB" strokeWidth={1.5} /></View>
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">Sign in for notifications</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">Get alerts for job matches, bookings, messages, and more.</Text>
          <Pressable onPress={() => { exitGuest(); router.replace('/sign-in'); }} style={styles.signInBtn}>
            <Text variant="label" weight="semiBold" className="text-white">Sign In</Text>
          </Pressable>
        </View>
        <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} />
      </View>
    );
  }

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Delete all notifications? This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear All', style: 'destructive', onPress: () => clearAll.mutate() },
    ]);
  };

  const handleDelete = (id: string) => {
    deleteNotif.mutate(id);
  };

  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Notifications" subtitle="Stay updated" showActions />

      {/* Action bar */}
      <View style={styles.actionBar}>
        {unreadCount > 0 ? (
          <Pressable onPress={() => markAllRead.mutate()} style={styles.actionBtn}>
            <CheckCheck size={16} color="#2563EB" strokeWidth={2} />
            <Text variant="caption" weight="medium" className="text-primary-600 ml-2">Mark all read</Text>
          </Pressable>
        ) : null}
        {(notifications ?? []).length > 0 ? (
          <Pressable onPress={handleClearAll} style={styles.actionBtn}>
            <Trash2 size={16} color="#EF4444" strokeWidth={2} />
            <Text variant="caption" weight="medium" className="text-danger-500 ml-2">Clear all</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 12 }}>
        {categoryTabs.map((cat) => (
          <Pressable key={cat} onPress={() => setActiveCategory(cat)} style={[styles.filterChip, activeCategory === cat && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={activeCategory === cat ? 'text-primary-600' : 'text-neutral-500'}>
              {cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={4} /></ScrollView>
      ) : error ? (
        <EmptyState icon={<Bell size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your notifications." />
      ) : (notifications ?? []).length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {notifications!.map((notif) => {
            const Icon = typeIcons[notif.type] ?? Bell;
            return (
              <Card key={notif.id} className={`mb-3 ${!notif.is_read ? 'border-primary-200 bg-primary-50' : ''}`}>
                <View style={styles.notifRow}>
                  <View style={[styles.notifIcon, { backgroundColor: notif.is_read ? '#F1F5F9' : '#EFF6FF' }]}>
                    <Icon size={20} color={notif.is_read ? '#64748B' : '#2563EB'} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900">{notif.title}</Text>
                    <Text variant="caption" className="text-neutral-500 mt-0.5">{notif.body}</Text>
                    <Text variant="caption" className="text-neutral-400 mt-1">
                      {new Date(notif.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={styles.notifActions}>
                    {!notif.is_read ? (
                      <Pressable onPress={() => markRead.mutate(notif.id)} hitSlop={8}>
                        <View style={styles.unreadDot} />
                      </Pressable>
                    ) : null}
                    <Pressable onPress={() => handleDelete(notif.id)} hitSlop={8}>
                        <X size={16} color="#CBD5E1" strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Bell size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No notifications"
          description="You're all caught up. New notifications will appear here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  guestIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  signInBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  actionBar: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, paddingHorizontal: 20, paddingVertical: 8 },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  notifRow: { flexDirection: 'row', alignItems: 'center' },
  notifIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  notifActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563EB' },
});
