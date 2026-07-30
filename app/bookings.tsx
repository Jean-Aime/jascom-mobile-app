import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Calendar, CheckCircle2, XCircle, Clock, Play, AlertCircle, MessageCircle, MapPin, DollarSign } from 'lucide-react-native';
import { useMyBookings, useUpdateBookingStatus } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';
import type { BookingStatus } from '@/src/types';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending:     { label: 'Pending',     color: '#F59E0B', bg: '#FFFBEB' },
  accepted:    { label: 'Accepted',    color: '#2563EB', bg: '#EFF6FF' },
  in_progress: { label: 'In Progress', color: '#8B5CF6', bg: '#F5F3FF' },
  completed:   { label: 'Completed',   color: '#16A34A', bg: '#F0FDF4' },
  cancelled:   { label: 'Cancelled',   color: '#94A3B8', bg: '#F8FAFC' },
  declined:    { label: 'Declined',    color: '#EF4444', bg: '#FEF2F2' },
};

const STATUS_TABS = ['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled'] as const;
type StatusTab = typeof STATUS_TABS[number];

export default function BookingsScreen() {
  const profile  = useAuthStore((s) => s.profile);
  const isGuest  = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [activeTab, setActiveTab] = useState<StatusTab>('all');
  const [viewMode, setViewMode] = useState<'customer' | 'provider'>(profile?.role === 'professional' ? 'provider' : 'customer');

  const [refreshing, setRefreshing] = useState(false);
  const { data: bookings, isLoading, error, refetch } = useMyBookings(viewMode);
  const updateStatus = useUpdateBookingStatus();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (isGuest) return (
    <View style={s.root}>
      <Header title="Bookings" subtitle="Your appointments" showActions={false} />
      <EmptyState
        icon={<Calendar size={56} color="#2563EB" strokeWidth={1.5} />}
        title="Sign in to view bookings"
        description="Track your appointments and service requests after signing in."
      />
    </View>
  );

  if (error) return (
    <View style={s.root}>
      <Header title="Bookings" subtitle="Your appointments" showActions />
      <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your bookings." />
    </View>
  );

  const filtered = activeTab === 'all' ? (bookings ?? []) : (bookings ?? []).filter((b) => b.status === activeTab);

  const handleStatusUpdate = (bookingId: string, status: BookingStatus, label: string) => {
    Alert.alert('Update Booking', `Mark booking as ${label}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => updateStatus.mutate({ bookingId, status }) },
    ]);
  };

  return (
    <View style={s.root}>
      <Header title="Bookings" subtitle={viewMode === 'customer' ? 'Your appointments' : 'Service requests'} showActions />

      {/* Mode toggle for professionals */}
      {profile?.role === 'professional' ? (
        <View style={s.modeToggle}>
          <Pressable onPress={() => setViewMode('customer')} style={[s.modeBtn, viewMode === 'customer' && s.modeBtnActive]}>
            <Text style={[s.modeBtnText, viewMode === 'customer' && s.modeBtnTextActive]}>As Customer</Text>
          </Pressable>
          <Pressable onPress={() => setViewMode('provider')} style={[s.modeBtn, viewMode === 'provider' && s.modeBtnActive]}>
            <Text style={[s.modeBtnText, viewMode === 'provider' && s.modeBtnTextActive]}>As Provider</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Status filter chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
        {STATUS_TABS.map((tab) => {
          const cfg = STATUS_CONFIG[tab];
          const isActive = activeTab === tab;
          return (
            <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[s.filterChip, isActive && { backgroundColor: cfg?.bg ?? '#EFF6FF', borderColor: cfg?.color ?? '#2563EB' }]}>
              <Text style={[s.filterText, isActive && { color: cfg?.color ?? '#2563EB', fontWeight: '700' }]}>
                {tab === 'all' ? 'All' : tab.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16 }}><ListSkeleton count={3} /></ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          {filtered.map((booking) => {
            const otherParty = viewMode === 'customer' ? booking.provider : booking.customer;
            const cfg = STATUS_CONFIG[booking.status] ?? STATUS_CONFIG.pending;
            return (
              <View key={booking.id} style={s.card}>
                {/* Status accent */}
                <View style={[s.cardAccent, { backgroundColor: cfg.color }]} />

                <View style={s.cardBody}>
                  {/* Header */}
                  <View style={s.cardHeader}>
                    <Avatar name={otherParty?.full_name ?? 'User'} uri={otherParty?.avatar_url} size={46} />
                    <View style={s.cardHeaderText}>
                      <Text style={s.personName}>{otherParty?.full_name ?? 'Unknown'}</Text>
                      <Text style={s.serviceName}>{booking.service?.title ?? 'Service'}</Text>
                      {booking.scheduled_at ? (
                        <View style={s.metaRow}>
                          <Clock size={11} color="#94A3B8" strokeWidth={2} />
                          <Text style={s.metaText}>{new Date(booking.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
                      <Text style={[s.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                  </View>

                  {/* Details */}
                  {(booking.location || booking.total_price) ? (
                    <View style={s.detailsRow}>
                      {booking.location ? (
                        <View style={s.detailChip}>
                          <MapPin size={12} color="#64748B" strokeWidth={2} />
                          <Text style={s.detailText}>{booking.location}</Text>
                        </View>
                      ) : null}
                      {booking.total_price ? (
                        <View style={s.detailChip}>
                          <DollarSign size={12} color="#16A34A" strokeWidth={2} />
                          <Text style={[s.detailText, { color: '#16A34A', fontWeight: '700' }]}>{booking.total_price}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

                  {/* Actions */}
                  <View style={s.actionsRow}>
                    <Pressable onPress={() => otherParty && router.push(`/chat/${otherParty.id}`)} style={s.actionBtn}>
                      <MessageCircle size={15} color="#2563EB" strokeWidth={2} />
                      <Text style={s.actionText}>Message</Text>
                    </Pressable>

                    {viewMode === 'customer' && booking.status === 'pending' ? (
                      <Pressable onPress={() => handleStatusUpdate(booking.id, 'cancelled', 'cancelled')} style={[s.actionBtn, s.actionDanger]}>
                        <XCircle size={15} color="#EF4444" strokeWidth={2} />
                        <Text style={[s.actionText, { color: '#EF4444' }]}>Cancel</Text>
                      </Pressable>
                    ) : null}

                    {viewMode === 'provider' && booking.status === 'pending' ? (
                      <>
                        <Pressable onPress={() => handleStatusUpdate(booking.id, 'accepted', 'accepted')} style={[s.actionBtn, s.actionSuccess]}>
                          <CheckCircle2 size={15} color="#16A34A" strokeWidth={2} />
                          <Text style={[s.actionText, { color: '#16A34A' }]}>Accept</Text>
                        </Pressable>
                        <Pressable onPress={() => handleStatusUpdate(booking.id, 'declined', 'declined')} style={[s.actionBtn, s.actionDanger]}>
                          <XCircle size={15} color="#EF4444" strokeWidth={2} />
                          <Text style={[s.actionText, { color: '#EF4444' }]}>Decline</Text>
                        </Pressable>
                      </>
                    ) : null}

                    {viewMode === 'provider' && booking.status === 'accepted' ? (
                      <Pressable onPress={() => handleStatusUpdate(booking.id, 'in_progress', 'in progress')} style={[s.actionBtn, s.actionPurple]}>
                        <Play size={15} color="#8B5CF6" strokeWidth={2} />
                        <Text style={[s.actionText, { color: '#8B5CF6' }]}>Start</Text>
                      </Pressable>
                    ) : null}

                    {viewMode === 'provider' && booking.status === 'in_progress' ? (
                      <Pressable onPress={() => handleStatusUpdate(booking.id, 'completed', 'completed')} style={[s.actionBtn, s.actionSuccess]}>
                        <CheckCircle2 size={15} color="#16A34A" strokeWidth={2} />
                        <Text style={[s.actionText, { color: '#16A34A' }]}>Complete</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          <EmptyState
            icon={<Calendar size={56} color="#2563EB" strokeWidth={1.5} />}
            title="No bookings"
            description={viewMode === 'customer' ? 'Browse services and book your first appointment.' : "When customers book your services, they'll appear here."}
          />
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },

  modeToggle: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  modeBtn:    { flex: 1, paddingVertical: 9, borderRadius: 12, backgroundColor: '#F8FAFC', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0' },
  modeBtnActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  modeBtnText:   { fontSize: 13, fontWeight: '500', color: '#64748B' },
  modeBtnTextActive: { color: '#2563EB', fontWeight: '700' },

  filterRow:  { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterText: { fontSize: 12, fontWeight: '500', color: '#64748B' },

  card: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, marginBottom: 10, overflow: 'hidden',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6 }, android: { elevation: 2 } }),
  },
  cardAccent:     { width: 4 },
  cardBody:       { flex: 1, padding: 14 },
  cardHeader:     { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardHeaderText: { flex: 1 },
  personName:     { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  serviceName:    { fontSize: 12, color: '#64748B', marginTop: 2 },
  metaRow:        { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  metaText:       { fontSize: 11, color: '#94A3B8' },
  statusBadge:    { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  statusText:     { fontSize: 11, fontWeight: '700' },

  detailsRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  detailChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F8FAFC', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  detailText: { fontSize: 12, color: '#64748B' },

  actionsRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  actionBtn:    { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#EFF6FF' },
  actionDanger: { backgroundColor: '#FEF2F2' },
  actionSuccess:{ backgroundColor: '#F0FDF4' },
  actionPurple: { backgroundColor: '#F5F3FF' },
  actionText:   { fontSize: 12, fontWeight: '600', color: '#2563EB' },
});
