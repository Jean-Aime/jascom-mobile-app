import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ScrollText, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminAuditLogs } from '@/src/hooks/useAdmin';

const actionFilters = ['all', 'user', 'company', 'job', 'service', 'report', 'notification', 'cms'];

export default function AdminAuditLogsScreen() {
  const [actionFilter, setActionFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useAdminAuditLogs({ action: actionFilter, page });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Audit Logs</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 8 }}>
        {actionFilters.map((f) => (
          <Pressable key={f} onPress={() => { setActionFilter(f); setPage(1); }} style={[styles.filterChip, actionFilter === f && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={actionFilter === f ? 'text-primary-600' : 'text-neutral-500'}>{f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading...</Text></View>
      ) : data && data.logs.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.logs.map((log) => (
            <Card key={log.id} className="mb-3">
              <View style={styles.row}>
                <View style={[styles.iconWrap, { backgroundColor: `${getActionColor(log.action)}15` }]}>
                  <ScrollText size={16} color={getActionColor(log.action)} strokeWidth={2} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text variant="label" weight="semiBold" className="text-neutral-900">{log.action}</Text>
                  <Text variant="caption" className="text-neutral-500">By: {log.actor?.full_name ?? 'System'}</Text>
                  <Text variant="caption" className="text-neutral-400">{new Date(log.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
                <Badge variant="neutral">{log.target_type}</Badge>
              </View>
              {log.details ? <Text variant="caption" className="text-neutral-400 mt-2">{JSON.stringify(log.details).slice(0, 100)}</Text> : null}
            </Card>
          ))}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.logs.length < data.pageSize} style={[styles.pageBtn, data.logs.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.logs.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No audit logs found</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function getActionColor(action: string): string {
  if (action.includes('delete')) return '#EF4444';
  if (action.includes('suspend')) return '#F59E0B';
  if (action.includes('verify')) return '#22C55E';
  if (action.includes('create')) return '#2563EB';
  return '#64748B';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
