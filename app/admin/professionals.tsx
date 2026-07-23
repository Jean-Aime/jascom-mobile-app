import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, ShieldCheck, Ban, CheckCircle2, Trash2, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminProfessionals, useAdminVerifyProfessional, useAdminSuspendUser, useAdminActivateUser, useAdminDeleteUser } from '@/src/hooks/useAdmin';

const statusFilters = ['all', 'pending', 'verified', 'unverified'];
const statusLabels: Record<string, string> = { all: 'All', pending: 'Pending', verified: 'Verified', unverified: 'Unverified' };

export default function AdminProfessionalsScreen() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAdminProfessionals({ search, verificationStatus: statusFilter, page });
  const verifyMutation = useAdminVerifyProfessional();
  const suspendMutation = useAdminSuspendUser();
  const activateMutation = useAdminActivateUser();
  const deleteMutation = useAdminDeleteUser();

  const handleSuspend = (user: { id: string; full_name: string }) => {
    Alert.alert('Suspend User', `Suspend ${user.full_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Suspend', style: 'destructive', onPress: () => suspendMutation.mutate({ userId: user.id, reason: 'Admin action - professional review' }) },
    ]);
  };

  const handleDelete = (user: { id: string; full_name: string }) => {
    Alert.alert('Delete User', `Permanently delete ${user.full_name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(user.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Professional Management</Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Search size={18} color="#94A3B8" strokeWidth={2} />
          <TextInput style={styles.searchInput} placeholder="Search professionals..." placeholderTextColor="#94A3B8" value={search} onChangeText={setSearch} autoCapitalize="none" />
        </View>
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
      ) : data && data.professionals.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.professionals.map((pro) => (
            <Card key={pro.id} className="mb-3">
              <View style={styles.userRow}>
                <Avatar name={pro.full_name} uri={pro.avatar_url} size={44} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text variant="label" weight="semiBold" className="text-neutral-900">{pro.full_name}</Text>
                  <Text variant="caption" className="text-neutral-500">{pro.professional_title ?? 'Professional'}</Text>
                  <Badge variant={pro.verification_status === 'verified' ? 'success' : 'warning'}>{pro.verification_status}</Badge>
                </View>
              </View>
              <View style={styles.actionsRow}>
                {pro.verification_status !== 'verified' ? (
                  <Pressable onPress={() => verifyMutation.mutate(pro.id)} style={styles.actionBtn}>
                    <ShieldCheck size={16} color="#22C55E" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Verify</Text>
                  </Pressable>
                ) : null}
                {pro.is_suspended ? (
                  <Pressable onPress={() => activateMutation.mutate(pro.id)} style={styles.actionBtn}>
                    <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Activate</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => handleSuspend(pro)} style={styles.actionBtn}>
                    <Ban size={16} color="#F59E0B" strokeWidth={2} />
                    <Text variant="caption" weight="medium" className="text-warning-600 ml-1.5">Suspend</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => handleDelete(pro)} style={styles.actionBtn}>
                  <Trash2 size={16} color="#EF4444" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Delete</Text>
                </Pressable>
              </View>
            </Card>
          ))}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.professionals.length < data.pageSize} style={[styles.pageBtn, data.professionals.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.professionals.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No professionals found</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  searchRow: { paddingHorizontal: 20, paddingVertical: 8 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 16, color: '#0F172A' },
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  userRow: { flexDirection: 'row', alignItems: 'center' },
  actionsRow: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
