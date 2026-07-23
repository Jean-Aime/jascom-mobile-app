import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert, Modal } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, Ban, CheckCircle2, Trash2, Edit3, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminUsers, useAdminSuspendUser, useAdminActivateUser, useAdminDeleteUser } from '@/src/hooks/useAdmin';
import { useAuthStore } from '@/src/store/authStore';
import type { Profile } from '@/src/types';

const roleFilters = ['all', 'job_seeker', 'employer', 'customer', 'professional', 'admin'];
const roleLabels: Record<string, string> = {
  all: 'All', job_seeker: 'Job Seekers', employer: 'Employers', customer: 'Customers', professional: 'Professionals', admin: 'Admins',
};

export default function AdminUsersScreen() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [suspendUser, setSuspendUser] = useState<Profile | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const currentUserId = useAuthStore.getState().user?.id;

  const { data, isLoading } = useAdminUsers({ search, role: roleFilter, page });
  const suspendMutation = useAdminSuspendUser();
  const activateMutation = useAdminActivateUser();
  const deleteMutation = useAdminDeleteUser();

  const handleSuspend = () => {
    if (!suspendUser || !suspendReason.trim()) return;
    suspendMutation.mutate({ userId: suspendUser.id, reason: suspendReason }, {
      onSuccess: () => { setSuspendUser(null); setSuspendReason(''); },
    });
  };

  const handleDelete = (user: Profile) => {
    Alert.alert('Delete User', `Permanently delete ${user.full_name}? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(user.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">User Management</Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Search size={18} color="#94A3B8" strokeWidth={2} />
          <TextInput style={styles.searchInput} placeholder="Search users..." placeholderTextColor="#94A3B8" value={search} onChangeText={setSearch} autoCapitalize="none" />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 8 }}>
        {roleFilters.map((r) => (
          <Pressable key={r} onPress={() => { setRoleFilter(r); setPage(1); }} style={[styles.filterChip, roleFilter === r && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={roleFilter === r ? 'text-primary-600' : 'text-neutral-500'}>{roleLabels[r]}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading users...</Text></View>
      ) : data && data.users.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.users.map((user) => (
            <Card key={user.id} className="mb-3">
              <View style={styles.userRow}>
                <Avatar name={user.full_name} uri={user.avatar_url} size={44} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={styles.nameRow}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{user.full_name}</Text>
                    {user.is_suspended ? <Badge variant="danger">Suspended</Badge> : null}
                  </View>
                  <Text variant="caption" className="text-neutral-500">{user.email}</Text>
                  <Text variant="caption" className="text-neutral-400 capitalize">{user.role.replace('_', ' ')} {user.admin_role ? `· ${user.admin_role.replace('_', ' ')}` : ''}</Text>
                </View>
              </View>
              {user.is_suspended ? (
                <Text variant="caption" className="text-danger-500 mt-2">Reason: {user.suspended_reason}</Text>
              ) : null}
              <View style={styles.actionsRow}>
                {user.id !== currentUserId ? (
                  <>
                    {user.is_suspended ? (
                      <Pressable onPress={() => activateMutation.mutate(user.id)} style={styles.actionBtn}>
                        <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                        <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Activate</Text>
                      </Pressable>
                    ) : (
                      <Pressable onPress={() => setSuspendUser(user)} style={styles.actionBtn}>
                        <Ban size={16} color="#F59E0B" strokeWidth={2} />
                        <Text variant="caption" weight="medium" className="text-warning-600 ml-1.5">Suspend</Text>
                      </Pressable>
                    )}
                    <Pressable onPress={() => handleDelete(user)} style={styles.actionBtn}>
                      <Trash2 size={16} color="#EF4444" strokeWidth={2} />
                      <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Delete</Text>
                    </Pressable>
                  </>
                ) : (
                  <Text variant="caption" className="text-neutral-400">This is you</Text>
                )}
              </View>
            </Card>
          ))}

          {/* Pagination */}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.users.length < data.pageSize} style={[styles.pageBtn, data.users.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.users.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No users found</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-1">Try a different search or filter.</Text>
        </View>
      )}

      {/* Suspend Modal */}
      <Modal visible={!!suspendUser} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text variant="h4" weight="bold" className="text-neutral-900">Suspend User</Text>
            <Text variant="body" className="text-neutral-500 mt-2">Suspend {suspendUser?.full_name}? They will lose access immediately.</Text>
            <View style={{ height: 16 }} />
            <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Reason</Text>
            <View style={styles.textAreaWrap}>
              <TextInput style={styles.textArea} placeholder="Enter suspension reason..." placeholderTextColor="#94A3B8" value={suspendReason} onChangeText={setSuspendReason} multiline numberOfLines={3} textAlignVertical="top" />
            </View>
            <View style={{ height: 20 }} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => { setSuspendUser(null); setSuspendReason(''); }} style={styles.cancelBtn}>
                <Text variant="label" weight="medium" className="text-neutral-600">Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSuspend} style={styles.confirmBtn} disabled={!suspendReason.trim() || suspendMutation.isPending}>
                <Text variant="label" weight="semiBold" className="text-white">{suspendMutation.isPending ? 'Suspending...' : 'Suspend User'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  actionsRow: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  textAreaWrap: { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  textArea: { padding: 14, fontSize: 16, color: '#0F172A', minHeight: 80 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  confirmBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F59E0B', alignItems: 'center' },
});
