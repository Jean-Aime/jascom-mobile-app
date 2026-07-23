import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, Flag, XCircle, CheckCircle2, Ban, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminReports, useAdminUpdateReport, useAdminSuspendUser } from '@/src/hooks/useAdmin';

const statusFilters = ['all', 'pending', 'reviewed', 'actioned', 'dismissed'];
const statusLabels: Record<string, string> = { all: 'All', pending: 'Pending', reviewed: 'Reviewed', actioned: 'Actioned', dismissed: 'Dismissed' };

export default function AdminReportsScreen() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAdminReports({ status: statusFilter, page });
  const updateMutation = useAdminUpdateReport();
  const suspendMutation = useAdminSuspendUser();

  const handleSuspend = (report: { reported_id: string | null; id: string }) => {
    if (!report.reported_id) return;
    Alert.alert('Suspend Reported User', 'Suspend the user associated with this report?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Suspend', style: 'destructive', onPress: () => {
        suspendMutation.mutate({ userId: report.reported_id!, reason: 'Suspended due to report' });
        updateMutation.mutate({ reportId: report.id, status: 'actioned', action: 'suspend_user' });
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Report Moderation</Text>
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
      ) : data && data.reports.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.reports.map((report) => (
            <Card key={report.id} className="mb-3">
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Flag size={16} color="#EF4444" strokeWidth={2} />
                    <Text variant="label" weight="semiBold" className="text-neutral-900 ml-2 capitalize">{report.reason.replace(/_/g, ' ')}</Text>
                  </View>
                  <Text variant="caption" className="text-neutral-500 mt-1">Target: {report.target_type} · By: {report.reporter?.full_name ?? 'Unknown'}</Text>
                  {report.description ? <Text variant="caption" className="text-neutral-400 mt-1">{report.description}</Text> : null}
                  <Badge variant={report.status === 'pending' ? 'warning' : report.status === 'actioned' ? 'success' : 'neutral'}>{report.status}</Badge>
                </View>
              </View>
              {report.status === 'pending' ? (
                <View style={styles.actionsRow}>
                  <Pressable onPress={() => updateMutation.mutate({ reportId: report.id, status: 'dismissed', action: 'ignore' })} style={styles.actionBtn}>
                    <XCircle size={16} color="#94A3B8" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-neutral-500 ml-1.5">Ignore</Text>
                  </Pressable>
                  <Pressable onPress={() => updateMutation.mutate({ reportId: report.id, status: 'reviewed', action: 'investigate' })} style={styles.actionBtn}>
                    <CheckCircle2 size={16} color="#2563EB" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-primary-600 ml-1.5">Investigate</Text>
                  </Pressable>
                  {report.reported_id ? (
                    <Pressable onPress={() => handleSuspend(report)} style={styles.actionBtn}>
                      <Ban size={16} color="#EF4444" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Suspend</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </Card>
          ))}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.reports.length < data.pageSize} style={[styles.pageBtn, data.reports.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.reports.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No reports found</Text>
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
  row: { flexDirection: 'row', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
