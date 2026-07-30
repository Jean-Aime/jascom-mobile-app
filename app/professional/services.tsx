import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Modal } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Plus, MoreVertical, Edit3, Copy, Trash2, Pause, Play, Wrench, AlertCircle } from 'lucide-react-native';
import { useMyServices, useDeleteService, useUpdateService, useDuplicateService } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';

export default function ServiceManagementScreen() {
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const { data: services, isLoading, error } = useMyServices();
  const deleteService = useDeleteService();
  const updateService = useUpdateService();
  const duplicateService = useDuplicateService();
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  if (isGuest) {
    return (
      <View style={styles.root}>
        <Header title="My Services" subtitle="Manage your offerings" showActions={false} />
        <View style={styles.guestCenter}>
          <View style={styles.guestIcon}><Wrench size={48} color="#2563EB" strokeWidth={1.5} /></View>
          <Text variant="h4" weight="bold" style={styles.guestTitle}>Sign in to manage services</Text>
          <Text variant="body" style={styles.guestSub}>Create and manage your service offerings after signing in.</Text>
          <Pressable onPress={() => { exitGuest(); router.replace('/sign-in'); }} style={styles.signInBtn}>
            <Text variant="label" weight="semiBold" style={styles.signInBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.root}>
        <Header title="My Services" subtitle="Manage your offerings" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your services." />
      </View>
    );
  }

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Service', `Delete "${title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteService.mutate(id) },
    ]);
    setMenuOpenId(null);
  };

  return (
    <View style={styles.root}>
      <Header title="My Services" subtitle="Manage your offerings" showActions />

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : services && services.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
          {services.map((s) => (
            <Card key={s.id} className="mb-3">
              <View style={styles.serviceHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.titleRow}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900 flex-1" numberOfLines={1}>{s.title}</Text>
                    <Badge variant={s.is_available ? 'success' : 'neutral'}>{s.is_available ? 'Active' : 'Paused'}</Badge>
                  </View>
                  <Text variant="caption" className="text-neutral-500 capitalize">{s.category.replace(/_/g, ' ')}</Text>
                  <View style={styles.metaRow}>
                    <Text variant="label" weight="bold" className="text-primary-600">${s.price}<Text variant="caption" className="text-neutral-400 font-normal"> /{s.price_unit}</Text></Text>
                    <Text variant="caption" className="text-neutral-400 ml-3">{s.booking_count} bookings</Text>
                    {s.rating > 0 ? <Text variant="caption" className="text-neutral-400 ml-3">{s.rating.toFixed(1)} stars</Text> : null}
                  </View>
                </View>
                <Pressable onPress={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)} hitSlop={8}>
                  <MoreVertical size={20} color="#94A3B8" strokeWidth={2} />
                </Pressable>
              </View>

              {menuOpenId === s.id ? (
                <View style={styles.menu}>
                  <Pressable onPress={() => { router.push(`/professional/service-edit?id=${s.id}`); setMenuOpenId(null); }} style={styles.menuItem}>
                    <Edit3 size={16} color="#2563EB" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => duplicateService.mutate(s.id)} style={styles.menuItem}>
                    <Copy size={16} color="#64748B" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Duplicate</Text>
                  </Pressable>
                  {s.is_available ? (
                    <Pressable onPress={() => { updateService.mutate({ id: s.id, is_available: false }); setMenuOpenId(null); }} style={styles.menuItem}>
                      <Pause size={16} color="#F59E0B" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Pause</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => { updateService.mutate({ id: s.id, is_available: true }); setMenuOpenId(null); }} style={styles.menuItem}>
                      <Play size={16} color="#22C55E" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Activate</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => handleDelete(s.id, s.title)} style={[styles.menuItem, { borderBottomWidth: 0 }]}>
                    <Trash2 size={16} color="#EF4444" strokeWidth={2} /><Text variant="label" className="text-danger-500 ml-3">Delete</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Wrench size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No services yet"
          description="Create your first service to start receiving bookings."
          action={<Pressable onPress={() => router.push('/professional/service-edit')} style={styles.createBtn}><Plus size={18} color="#fff" strokeWidth={2} /><Text variant="label" weight="medium" className="text-white ml-2">Create Service</Text></Pressable>}
        />
      )}

      <Pressable onPress={() => router.push('/professional/service-edit')} style={styles.fab}>
        <Plus size={24} color="#fff" strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  guestCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  guestIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  guestTitle: { color: '#0F172A', marginTop: 16 },
  guestSub: { color: '#64748B', textAlign: 'center', marginTop: 8 },
  signInBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  signInBtnText: { color: '#fff' },
  serviceHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  menu: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  createBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  fab: { position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center', shadowColor: '#2563EB', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
});
