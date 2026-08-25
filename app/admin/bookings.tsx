import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminBookings } from '@/src/hooks/useAdmin';

const statusFilters = ['all', 'pending', 'accepted', 'in_progress', 'completed', 'cancelled'];
const statusLabels: Record<string, string> = { all: 'All', pending: 'Pending', accepted: 'Accepted', in_progress: 'In Progress', completed: 'Completed', cancelled: 'Cancelled' };

export default function AdminBookingsScreen() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAdminBookings({ status: statusFilter, page });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Booking Management</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 8 }}>
        {statusFilters.map((s) => (
          <Pressable key={s} onPress={() => { setStatusFilter(s); setPage(1); }} style={[styles.filterChip, statusFilter === s && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={statusFilter === s ? 'text-primary-600' : 'text-neutral-500'}>{statusLabels[s]}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading...</Text></View>
      ) : data && data.bookings.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.bookings.map((booking: any) => {
            const service = booking.service;
            const provider = booking.provider;
            const customer = booking.customer;
            return (
              <Card key={booking.id} className="mb-3">
                <Text variant="label" weight="semiBold" className="text-neutral-900">{service?.title ?? 'Service'}</Text>
                <Text variant="caption" className="text-neutral-500">Provider: {provider?.full_name ?? 'N/A'}</Text>
                <Text variant="caption" className="text-neutral-500">Customer: {customer?.full_name ?? 'N/A'}</Text>
                {booking.scheduled_at ? <Text variant="caption" className="text-neutral-400">{new Date(booking.scheduled_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text> : null}
                {booking.total_price ? <Text variant="label" weight="bold" className="text-primary-600">${booking.total_price}</Text> : null}
                <Badge variant={booking.status === 'completed' ? 'success' : booking.status === 'pending' ? 'warning' : 'neutral'}>{booking.status.replace(/_/g, ' ')}</Badge>
              </Card>
            );
          })}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.bookings.length < data.pageSize} style={[styles.pageBtn, data.bookings.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.bookings.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No bookings found</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
