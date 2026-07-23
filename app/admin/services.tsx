import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, Trash2, Ban, CheckCircle2, Star, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminServices, useAdminUpdateService, useAdminDeleteService } from '@/src/hooks/useAdmin';

export default function AdminServicesScreen() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAdminServices({ search, page });
  const updateMutation = useAdminUpdateService();
  const deleteMutation = useAdminDeleteService();

  const handleDelete = (service: { id: string; title: string }) => {
    Alert.alert('Delete Service', `Permanently delete "${service.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(service.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Service Management</Text>
      </View>

      <View style={styles.searchRow}>
        <View style={styles.searchWrap}>
          <Search size={18} color="#94A3B8" strokeWidth={2} />
          <TextInput style={styles.searchInput} placeholder="Search services..." placeholderTextColor="#94A3B8" value={search} onChangeText={setSearch} autoCapitalize="none" />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading...</Text></View>
      ) : data && data.services.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {data.services.map((service) => (
            <Card key={service.id} className="mb-3">
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{service.title}</Text>
                  <Text variant="caption" className="text-neutral-500">{service.provider?.full_name ?? 'N/A'}</Text>
                  <Text variant="label" weight="bold" className="text-primary-600">${service.price}</Text>
                  <Badge variant={service.is_available ? 'success' : 'neutral'}>{service.is_available ? 'Active' : 'Paused'}</Badge>
                </View>
              </View>
              <View style={styles.actionsRow}>
                <Pressable onPress={() => updateMutation.mutate({ serviceId: service.id, data: { is_available: !service.is_available } })} style={styles.actionBtn}>
                  {service.is_available ? <Ban size={16} color="#F59E0B" strokeWidth={2} /> : <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />}
                  <Text variant="caption" weight="medium" className={service.is_available ? 'text-warning-600' : 'text-success-600'} style={{ marginLeft: 6 }}>{service.is_available ? 'Suspend' : 'Approve'}</Text>
                </Pressable>
                <Pressable onPress={() => handleDelete(service)} style={styles.actionBtn}>
                  <Trash2 size={16} color="#EF4444" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Remove</Text>
                </Pressable>
              </View>
            </Card>
          ))}
          <View style={styles.pagination}>
            <Pressable onPress={() => setPage(Math.max(1, page - 1))} disabled={page === 1} style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]}>
              <ChevronLeft size={18} color={page === 1 ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
            <Text variant="caption" className="text-neutral-600">Page {page} of {Math.ceil(data.total / data.pageSize)}</Text>
            <Pressable onPress={() => setPage(page + 1)} disabled={data.services.length < data.pageSize} style={[styles.pageBtn, data.services.length < data.pageSize && styles.pageBtnDisabled]}>
              <ChevronRight size={18} color={data.services.length < data.pageSize ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No services found</Text>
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
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  actionsRow: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 16 },
  pageBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  pageBtnDisabled: { opacity: 0.5 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
});
