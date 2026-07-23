import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Calendar, CheckCircle2, XCircle, Clock, Play, AlertCircle, MessageCircle, ChevronRight } from 'lucide-react-native';
import { useMyBookings, useUpdateBookingStatus } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';
import type { BookingWithRelations, BookingStatus } from '@/src/types';

const statusTabs = ['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled'] as const;
type StatusTab = typeof statusTabs[number];

const statusBadge: Record<string, 'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'secondary'> = {
  pending: 'warning',
  accepted: 'primary',
  in_progress: 'secondary',
  completed: 'success',
  cancelled: 'neutral',
  declined: 'danger',
};

export default function BookingsScreen() {
  const profile = useAuthStore((s) => s.profile);
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [activeTab, setActiveTab] = useState<StatusTab>('all');
  const [viewMode, setViewMode] = useState<'customer' | 'provider'>(
    profile?.role === 'professional' ? 'provider' : 'customer'
  );

  const { data: bookings, isLoading, error } = useMyBookings(viewMode);
  const updateStatus = useUpdateBookingStatus();

  if (isGuest) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Bookings" subtitle="Your appointments" showActions={false} />
        <View className="flex-1 items-center justify-center px-5">
          <View style={styles.guestIcon}><Calendar size={48} color="#2563EB" strokeWidth={1.5} /></View>
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">Sign in to view bookings</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">Track your appointments and service requests after signing in.</Text>
          <Pressable onPress={() => { exitGuest(); router.replace('/sign-in'); }} style={styles.signInBtn}>
            <Text variant="label" weight="semiBold" className="text-white">Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Bookings" subtitle="Your appointments" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your bookings." />
      </View>
    );
  }

  const filtered = activeTab === 'all' ? (bookings ?? []) : (bookings ?? []).filter((b) => b.status === activeTab);

  const handleStatusUpdate = (bookingId: string, status: BookingStatus, label: string) => {
    Alert.alert('Update Booking', `Mark booking as ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => updateStatus.mutate({ bookingId, status }) },
    ]);
  };

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Bookings" subtitle={viewMode === 'customer' ? 'Your appointments' : 'Service requests'} showActions />

      {/* View mode toggle (for professionals who are also customers) */}
      {profile?.role === 'professional' ? (
        <View style={styles.modeToggle}>
          <Pressable onPress={() => setViewMode('customer')} style={[styles.modeBtn, viewMode === 'customer' && styles.modeBtnActive]}>
            <Text variant="label" weight="medium" className={viewMode === 'customer' ? 'text-primary-600' : 'text-neutral-500'}>As Customer</Text>
          </Pressable>
          <Pressable onPress={() => setViewMode('provider')} style={[styles.modeBtn, viewMode === 'provider' && styles.modeBtnActive]}>
            <Text variant="label" weight="medium" className={viewMode === 'provider' ? 'text-primary-600' : 'text-neutral-500'}>As Provider</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Status tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
        {statusTabs.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.filterChip, activeTab === tab && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={activeTab === tab ? 'text-primary-600' : 'text-neutral-500'}>
              {tab === 'all' ? 'All' : tab.replace(/_/g, ' ')}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {filtered.map((booking) => {
            const otherParty = viewMode === 'customer' ? booking.provider : booking.customer;
            return (
              <Card key={booking.id} className="mb-3">
                <View style={styles.bookingHeader}>
                  <Avatar name={otherParty?.full_name ?? 'User'} uri={otherParty?.avatar_url} size={44} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>
                      {otherParty?.full_name ?? 'Unknown'}
                    </Text>
                    <Text variant="caption" className="text-neutral-500" numberOfLines={1}>
                      {booking.service?.title ?? 'Service'}
                    </Text>
                    {booking.scheduled_at ? (
                      <Text variant="caption" className="text-neutral-400">
                        {new Date(booking.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    ) : null}
                  </View>
                  <Badge variant={statusBadge[booking.status] ?? 'neutral'}>{booking.status.replace(/_/g, ' ')}</Badge>
                </View>

                {booking.location ? (
                  <Text variant="caption" className="text-neutral-500 mt-2">Location: {booking.location}</Text>
                ) : null}
                {booking.notes ? (
                  <Text variant="caption" className="text-neutral-400 mt-1">Notes: {booking.notes}</Text>
                ) : null}
                {booking.total_price ? (
                  <Text variant="label" weight="bold" className="text-primary-600 mt-2">${booking.total_price}</Text>
                ) : null}

                {/* Actions */}
                <View style={styles.actionsRow}>
                  <Pressable onPress={() => otherParty && router.push(`/chat/${otherParty.id}`)} style={styles.actionBtn}>
                    <MessageCircle size={16} color="#2563EB" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-primary-600 ml-1.5">Message</Text>
                  </Pressable>

                  {viewMode === 'customer' && booking.status === 'pending' ? (
                    <Pressable onPress={() => handleStatusUpdate(booking.id, 'cancelled', 'cancelled')} style={styles.actionBtn}>
                      <XCircle size={16} color="#EF4444" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Cancel</Text>
                    </Pressable>
                  ) : null}

                  {viewMode === 'provider' && booking.status === 'pending' ? (
                    <>
                      <Pressable onPress={() => handleStatusUpdate(booking.id, 'accepted', 'accepted')} style={styles.actionBtn}>
                        <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                        <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Accept</Text>
                      </Pressable>
                      <Pressable onPress={() => handleStatusUpdate(booking.id, 'declined', 'declined')} style={styles.actionBtn}>
                        <XCircle size={16} color="#EF4444" strokeWidth={2} />
                        <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Decline</Text>
                      </Pressable>
                    </>
                  ) : null}

                  {viewMode === 'provider' && booking.status === 'accepted' ? (
                    <Pressable onPress={() => handleStatusUpdate(booking.id, 'in_progress', 'in progress')} style={styles.actionBtn}>
                      <Play size={16} color="#14B8A6" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-secondary-600 ml-1.5">Start</Text>
                    </Pressable>
                  ) : null}

                  {viewMode === 'provider' && booking.status === 'in_progress' ? (
                    <Pressable onPress={() => handleStatusUpdate(booking.id, 'completed', 'completed')} style={styles.actionBtn}>
                      <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Complete</Text>
                    </Pressable>
                  ) : null}

                  {viewMode === 'customer' && booking.status === 'completed' ? (
                    <Pressable onPress={() => booking.service && router.push(`/service/${booking.service.id}`)} style={styles.actionBtn}>
                      <Clock size={16} color="#F59E0B" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-warning-600 ml-1.5">Review</Text>
                    </Pressable>
                  ) : null}
                </View>
              </Card>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Calendar size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No bookings yet"
          description={viewMode === 'customer' ? "Browse services and book your first appointment." : "When customers book your services, they'll appear here."}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  guestIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  signInBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  modeToggle: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  modeBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  modeBtnActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  bookingHeader: { flexDirection: 'row', alignItems: 'center' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
});
