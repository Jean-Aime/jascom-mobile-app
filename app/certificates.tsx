import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform, ActivityIndicator, Modal, RefreshControl } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { useCertificates, useSaveCertificate, useDeleteCertificate } from '@/src/hooks/useJobSeeker';
import { certificateSchema } from '@/src/features/job-seeker/schemas';
import {
  Award, Plus, Trash2, Edit3, X, Check,
  Calendar, Building2, Hash, ChevronDown, ChevronUp,
  AlertCircle,
} from 'lucide-react-native';

const TEAL = '#0F766E';

type CertForm = { title: string; issuing_organization: string; issue_date?: string; expiration_date?: string; credential_id?: string };

export default function CertificatesScreen() {
  const { data: certificates, isLoading, error, refetch } = useCertificates();
  const saveCertificate   = useSaveCertificate();
  const deleteCertificate = useDeleteCertificate();

  const [showForm, setShowForm]     = useState(false);
  const [editingId, setEditingId]   = useState<string | undefined>();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const { control, handleSubmit, reset, formState: { errors } } = useForm<CertForm>({
    resolver: zodResolver(certificateSchema),
    defaultValues: { title: '', issuing_organization: '', issue_date: '', expiration_date: '', credential_id: '' },
  });

  const openAdd = () => { reset(); setEditingId(undefined); setShowForm(true); };
  const openEdit = (cert: NonNullable<typeof certificates>[number]) => {
    reset({ title: cert.title, issuing_organization: cert.issuing_organization, issue_date: cert.issue_date ?? '', expiration_date: cert.expiration_date ?? '', credential_id: cert.credential_id ?? '' });
    setEditingId(cert.id);
    setShowForm(true);
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveCertificate.mutateAsync({ ...values, issue_date: values.issue_date || null, expiration_date: values.expiration_date || null, credential_id: values.credential_id || null, id: editingId });
      reset();
      setShowForm(false);
      setEditingId(undefined);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to save certificate.');
    }
  });

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Certificate', `Remove "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteCertificate.mutate(id) },
    ]);
  };

  const isExpired = (expDate: string | null) => {
    if (!expDate) return false;
    return new Date(expDate) < new Date();
  };

  return (
    <View style={s.root}>
      <Header title="Certificates" subtitle="Your certifications & credentials" showActions />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
      >

        {/* Header action */}
        <View style={s.topRow}>
          <View>
            <Text style={s.topTitle}>My Certificates</Text>
            <Text style={s.topSub}>{certificates?.length ?? 0} certificate{(certificates?.length ?? 0) !== 1 ? 's' : ''} added</Text>
          </View>
          <Pressable style={s.addBtn} onPress={openAdd}>
            <Plus size={18} color="#fff" strokeWidth={2.5} />
            <Text style={s.addBtnText}>Add New</Text>
          </Pressable>
        </View>

        {/* Info tip */}
        <View style={s.tipBanner}>
          <Award size={16} color="#D97706" strokeWidth={2} />
          <Text style={s.tipText}>Certificates boost your profile strength and help you stand out to employers.</Text>
        </View>

        {/* List */}
        {isLoading ? (
          <ListSkeleton count={3} />
        ) : error ? (
          <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="Could not load certificates." />
        ) : certificates && certificates.length > 0 ? (
          certificates.map((cert) => {
            const expired = isExpired(cert.expiration_date);
            const isExpanded = expandedId === cert.id;
            return (
              <View key={cert.id} style={[s.certCard, expired && s.certCardExpired]}>
                {/* Accent bar */}
                <View style={[s.certAccent, { backgroundColor: expired ? '#EF4444' : TEAL }]} />

                <View style={s.certBody}>
                  <Pressable onPress={() => setExpandedId(isExpanded ? null : cert.id)} style={s.certHeader}>
                    <View style={[s.certIconWrap, { backgroundColor: expired ? '#FEF2F2' : '#F0FDFA' }]}>
                      <Award size={22} color={expired ? '#EF4444' : TEAL} strokeWidth={2} />
                    </View>
                    <View style={s.certInfo}>
                      <Text style={s.certTitle} numberOfLines={2}>{cert.title}</Text>
                      <View style={s.certOrgRow}>
                        <Building2 size={12} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.certOrg}>{cert.issuing_organization}</Text>
                      </View>
                    </View>
                    <View style={s.certHeaderRight}>
                      {expired ? (
                        <View style={s.expiredBadge}><Text style={s.expiredText}>Expired</Text></View>
                      ) : cert.expiration_date ? (
                        <View style={s.activeBadge}><Text style={s.activeText}>Active</Text></View>
                      ) : (
                        <View style={s.neverBadge}><Text style={s.neverText}>No Expiry</Text></View>
                      )}
                      {isExpanded
                        ? <ChevronUp size={16} color="#94A3B8" strokeWidth={2} />
                        : <ChevronDown size={16} color="#94A3B8" strokeWidth={2} />}
                    </View>
                  </Pressable>

                  {/* Expanded details */}
                  {isExpanded ? (
                    <View style={s.certDetails}>
                      {cert.issue_date ? (
                        <View style={s.detailRow}>
                          <Calendar size={13} color="#64748B" strokeWidth={2} />
                          <Text style={s.detailLabel}>Issued:</Text>
                          <Text style={s.detailValue}>{cert.issue_date}</Text>
                        </View>
                      ) : null}
                      {cert.expiration_date ? (
                        <View style={s.detailRow}>
                          <Calendar size={13} color={expired ? '#EF4444' : '#64748B'} strokeWidth={2} />
                          <Text style={s.detailLabel}>Expires:</Text>
                          <Text style={[s.detailValue, expired && { color: '#EF4444' }]}>{cert.expiration_date}</Text>
                        </View>
                      ) : null}
                      {cert.credential_id ? (
                        <View style={s.detailRow}>
                          <Hash size={13} color="#64748B" strokeWidth={2} />
                          <Text style={s.detailLabel}>Credential ID:</Text>
                          <Text style={s.detailValue}>{cert.credential_id}</Text>
                        </View>
                      ) : null}

                      <View style={s.certActions}>
                        <Pressable style={s.editBtn} onPress={() => openEdit(cert)}>
                          <Edit3 size={14} color="#2563EB" strokeWidth={2} />
                          <Text style={s.editBtnText}>Edit</Text>
                        </Pressable>
                        <Pressable style={s.deleteBtn} onPress={() => handleDelete(cert.id, cert.title)}>
                          <Trash2 size={14} color="#EF4444" strokeWidth={2} />
                          <Text style={s.deleteBtnText}>Delete</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState
            icon={<Award size={56} color="#F59E0B" strokeWidth={1.5} />}
            title="No certificates yet"
            description="Add your certifications to boost your profile and stand out to employers."
          />
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* Add / Edit modal */}
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <Pressable style={s.modalOverlay} onPress={() => setShowForm(false)}>
          <Pressable style={s.modalSheet} onPress={(e) => e.stopPropagation()}>
            <View style={s.modalHandle} />
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{editingId ? 'Edit Certificate' : 'Add Certificate'}</Text>
              <Pressable onPress={() => setShowForm(false)} hitSlop={8} style={s.modalClose}>
                <X size={20} color="#64748B" strokeWidth={2} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={s.formGap}>
                <Controller control={control} name="title" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Certificate Title *" placeholder="e.g. AWS Solutions Architect" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.title?.message} />
                )} />
                <Controller control={control} name="issuing_organization" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Issuing Organization *" placeholder="e.g. Amazon Web Services" value={value} onChangeText={onChange} onBlur={onBlur} error={errors.issuing_organization?.message} />
                )} />
                <View style={s.row2}>
                  <View style={{ flex: 1 }}>
                    <Controller control={control} name="issue_date" render={({ field: { onChange, onBlur, value } }) => (
                      <Input label="Issue Date" placeholder="2023-01" value={value} onChangeText={onChange} onBlur={onBlur} />
                    )} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Controller control={control} name="expiration_date" render={({ field: { onChange, onBlur, value } }) => (
                      <Input label="Expiry Date" placeholder="2026-01" value={value} onChangeText={onChange} onBlur={onBlur} />
                    )} />
                  </View>
                </View>
                <Controller control={control} name="credential_id" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Credential ID" placeholder="e.g. AWS-12345" value={value} onChangeText={onChange} onBlur={onBlur} />
                )} />
              </View>

              <View style={s.formActions}>
                <Pressable style={s.cancelBtn} onPress={() => setShowForm(false)}>
                  <Text style={s.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[s.saveBtn, saveCertificate.isPending && { opacity: 0.7 }]}
                  onPress={onSubmit}
                  disabled={saveCertificate.isPending}
                >
                  {saveCertificate.isPending
                    ? <ActivityIndicator size={16} color="#fff" />
                    : <Check size={16} color="#fff" strokeWidth={2.5} />}
                  <Text style={s.saveBtnText}>{editingId ? 'Update' : 'Save'}</Text>
                </Pressable>
              </View>
              <View style={{ height: 20 }} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F1F5F9' },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  topRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  topTitle:  { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  topSub:    { fontSize: 12, color: '#64748B', marginTop: 2 },
  addBtn:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: TEAL, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  addBtnText:{ fontSize: 13, fontWeight: '700', color: '#fff' },

  tipBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#FFFBEB', borderRadius: 12, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  tipText: { flex: 1, fontSize: 12, color: '#92400E', lineHeight: 18 },

  certCard: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 18, marginBottom: 10, overflow: 'hidden',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 8 }, android: { elevation: 2 } }),
  },
  certCardExpired: { opacity: 0.85 },
  certAccent:      { width: 4 },
  certBody:        { flex: 1, padding: 14 },
  certHeader:      { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  certIconWrap:    { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  certInfo:        { flex: 1 },
  certTitle:       { fontSize: 14, fontWeight: '700', color: '#0F172A', lineHeight: 20 },
  certOrgRow:      { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  certOrg:         { fontSize: 12, color: '#64748B' },
  certHeaderRight: { alignItems: 'flex-end', gap: 6, flexShrink: 0 },

  expiredBadge: { backgroundColor: '#FEF2F2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  expiredText:  { fontSize: 10, fontWeight: '700', color: '#EF4444' },
  activeBadge:  { backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  activeText:   { fontSize: 10, fontWeight: '700', color: '#16A34A' },
  neverBadge:   { backgroundColor: '#F0FDFA', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  neverText:    { fontSize: 10, fontWeight: '700', color: TEAL },

  certDetails:  { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9', gap: 6 },
  detailRow:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailLabel:  { fontSize: 12, color: '#64748B', fontWeight: '600', width: 80 },
  detailValue:  { fontSize: 12, color: '#0F172A', flex: 1 },
  certActions:  { flexDirection: 'row', gap: 10, marginTop: 12 },
  editBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#EFF6FF' },
  editBtnText:  { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  deleteBtn:    { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#FEF2F2' },
  deleteBtnText:{ fontSize: 12, fontWeight: '600', color: '#EF4444' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet:   { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12, maxHeight: '90%' },
  modalHandle:  { width: 40, height: 4, backgroundColor: '#E2E8F0', borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  modalHeader:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle:   { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalClose:   { width: 32, height: 32, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

  formGap:     { gap: 14, marginBottom: 20 },
  row2:        { flexDirection: 'row', gap: 12 },
  formActions: { flexDirection: 'row', gap: 12 },
  cancelBtn:   { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  cancelBtnText:{ fontSize: 14, fontWeight: '600', color: '#64748B' },
  saveBtn:     { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, backgroundColor: TEAL },
  saveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
