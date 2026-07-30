import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import {
  ArrowLeft, ShieldCheck, FileText, Trash2, Upload,
  CheckCircle2, Clock, XCircle, AlertCircle, ExternalLink,
} from 'lucide-react-native';
import {
  useMyCompany, useVerificationDocs, useUploadVerificationDoc,
  useDeleteVerificationDoc, useSubmitVerification, useVerificationDocSignedUrl,
} from '@/src/hooks/useEmployer';
import { rw, rh, hp } from '@/src/utils/responsive';

const DOC_TYPES = [
  { id: 'business_registration', label: 'Business Registration Certificate' },
  { id: 'tax_certificate',       label: 'Tax Certificate' },
  { id: 'company_license',       label: 'Company License' },
  { id: 'other',                 label: 'Additional Supporting Document' },
];

type StatusKey = 'unverified' | 'pending' | 'verified' | 'rejected';

const STATUS_CONFIG: Record<StatusKey, {
  dot: string; bg: string; text: string; label: string;
  icon: typeof Clock; description: string;
}> = {
  unverified: {
    dot: '#64748B', bg: '#F1F5F9', text: '#334155', label: 'Not Verified',
    icon: AlertCircle,
    description: 'Upload your business documents to get verified. Verified companies attract more candidates.',
  },
  pending: {
    dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309', label: 'Under Review',
    icon: Clock,
    description: 'Your documents are under review. This usually takes 1–3 business days.',
  },
  verified: {
    dot: '#22C55E', bg: '#F0FDF4', text: '#15803D', label: 'Verified',
    icon: CheckCircle2,
    description: 'Your company is verified. The verification badge appears on your profile and job listings.',
  },
  rejected: {
    dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626', label: 'Rejected',
    icon: XCircle,
    description: 'Your verification was rejected. Please review and re-upload your documents.',
  },
};

export default function CompanyVerificationScreen() {
  const insets = useSafeAreaInsets();
  const { data: company, isLoading } = useMyCompany();
  const { data: docs, isLoading: docsLoading } = useVerificationDocs(company?.id);
  const uploadDoc          = useUploadVerificationDoc();
  const deleteDoc          = useDeleteVerificationDoc();
  const submitVerification = useSubmitVerification();
  const getSignedUrl       = useVerificationDocSignedUrl();
  const [selectedDocType, setSelectedDocType] = useState<string>('business_registration');

  const currentStatus = (company?.verification_status ?? 'unverified') as StatusKey;
  const config        = STATUS_CONFIG[currentStatus];
  const canModify     = currentStatus !== 'verified' && currentStatus !== 'pending';

  const handleUpload = async () => {
    if (!company) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      await uploadDoc.mutateAsync({
        companyId: company.id,
        docType:   selectedDocType,
        uri:       asset.uri,
        fileName:  asset.name ?? `doc_${Date.now()}.pdf`,
        mimeType:  asset.mimeType ?? 'application/pdf',
      });
    } catch (e) {
      Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Failed to upload document');
    }
  };

  const handleViewDoc = async (filePath: string) => {
    try {
      const signedUrl = await getSignedUrl.mutateAsync(filePath);
      await Linking.openURL(signedUrl);
    } catch {
      Alert.alert('Error', 'Could not open document. Please try again.');
    }
  };

  const handleDelete = (docId: string) => {
    Alert.alert('Delete Document', 'Remove this document from your verification submission?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDoc.mutate(docId) },
    ]);
  };

  const handleSubmit = async () => {
    if (!company) return;
    if (!docs || docs.length === 0) {
      Alert.alert('No Documents', 'Please upload at least one verification document before submitting.');
      return;
    }
    try {
      await submitVerification.mutateAsync(company.id);
      Alert.alert('Submitted', 'Your verification documents have been submitted for review. We will notify you within 1–3 business days.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to submit');
    }
  };

  const gradientHeader = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
        <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
      </Pressable>
      <Text style={styles.headerTitle}>Company Verification</Text>
    </LinearGradient>
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        {gradientHeader}
        <View style={styles.centered}>
          <Text variant="body" style={styles.mutedText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={styles.container}>
        {gradientHeader}
        <View style={styles.centered}>
          <ShieldCheck size={rw(56)} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" style={styles.emptyTitle}>No Company Found</Text>
          <Text variant="body" style={styles.emptyDesc}>Create a company profile first to enable verification.</Text>
          <Pressable onPress={() => router.push('/company-setup')} style={styles.emptyBtn}>
            <LinearGradient
              colors={['#1D4ED8', '#2563EB']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.emptyBtnGradient}
            >
              <Text variant="label" weight="medium" style={styles.btnText}>Create Company</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {gradientHeader}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Card */}
        <Card style={[styles.statusCard, { borderLeftWidth: rw(4), borderLeftColor: config.dot }]}>
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { backgroundColor: config.bg }]}>
              <config.icon size={rw(28)} color={config.dot} strokeWidth={2} />
            </View>
            <View style={styles.statusInfo}>
              <Text variant="label" weight="semiBold" style={styles.darkText}>Verification Status</Text>
              <View style={[styles.statusPill, { backgroundColor: config.bg, marginTop: rh(4) }]}>
                <View style={[styles.statusDot, { backgroundColor: config.dot }]} />
                <Text style={[styles.statusPillText, { color: config.text }]}>{config.label}</Text>
              </View>
            </View>
          </View>
          <Text variant="caption" style={[styles.statusDesc, { color: config.text }]}>
            {config.description}
          </Text>
        </Card>

        {/* Upload Section */}
        {canModify ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionAccent} />
              <Text variant="label" weight="bold" style={styles.sectionTitle}>Upload Documents</Text>
            </View>
            <Card>
              <Text variant="label" weight="medium" style={styles.fieldLabel}>Document Type</Text>
              {DOC_TYPES.map((dt) => (
                <Pressable
                  key={dt.id}
                  onPress={() => setSelectedDocType(dt.id)}
                  style={[styles.docTypeOption, selectedDocType === dt.id && styles.docTypeActive]}
                >
                  <View style={[styles.radio, selectedDocType === dt.id && styles.radioActive]}>
                    {selectedDocType === dt.id ? <View style={styles.radioInner} /> : null}
                  </View>
                  <Text variant="body" style={[styles.docTypeLabel, { marginLeft: rw(12) }]}>{dt.label}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={handleUpload}
                disabled={uploadDoc.isPending}
                style={[styles.uploadBtn, uploadDoc.isPending && { opacity: 0.6 }]}
              >
                <LinearGradient
                  colors={['#1D4ED8', '#2563EB']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={styles.uploadBtnGradient}
                >
                  <Upload size={rw(18)} color="#fff" strokeWidth={2} />
                  <Text variant="label" weight="medium" style={[styles.btnText, { marginLeft: rw(8) }]}>
                    {uploadDoc.isPending ? 'Uploading...' : 'Select & Upload Document'}
                  </Text>
                </LinearGradient>
              </Pressable>
              <Text variant="caption" style={styles.uploadHint}>Accepted formats: PDF, JPG, PNG</Text>
            </Card>
          </View>
        ) : null}

        {/* Uploaded Documents */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text variant="label" weight="bold" style={styles.sectionTitle}>
              Uploaded Documents{docs && docs.length > 0 ? ` (${docs.length})` : ''}
            </Text>
          </View>
          {docsLoading ? (
            <Text variant="body" style={styles.mutedText}>Loading...</Text>
          ) : docs && docs.length > 0 ? (
            docs.map((doc) => {
              const docLabel = DOC_TYPES.find((dt) => dt.id === doc.doc_type)?.label ?? doc.doc_type;
              return (
                <Card key={doc.id} style={styles.docCard}>
                  <View style={styles.docRow}>
                    <View style={styles.docIcon}>
                      <FileText size={rw(20)} color="#2563EB" strokeWidth={2} />
                    </View>
                    <View style={styles.docInfo}>
                      <Text variant="label" weight="medium" style={styles.darkText} numberOfLines={1}>{docLabel}</Text>
                      <Text variant="caption" style={styles.mutedText}>
                        Uploaded {new Date(doc.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </Text>
                    </View>
                    <View style={styles.docActions}>
                      <Pressable onPress={() => handleViewDoc(doc.file_url)} hitSlop={8} style={styles.docActionBtn}>
                        <ExternalLink size={rw(16)} color="#2563EB" strokeWidth={2} />
                      </Pressable>
                      {canModify ? (
                        <Pressable onPress={() => handleDelete(doc.id)} hitSlop={8} style={[styles.docActionBtn, { marginLeft: rw(12) }]}>
                          <Trash2 size={rw(16)} color="#EF4444" strokeWidth={2} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </Card>
              );
            })
          ) : (
            <Text variant="body" style={[styles.mutedText, { textAlign: 'center', marginTop: rh(8) }]}>
              No documents uploaded yet.
            </Text>
          )}
        </View>

        {/* Submit */}
        {canModify && docs && docs.length > 0 ? (
          <Pressable
            onPress={handleSubmit}
            disabled={submitVerification.isPending}
            style={[styles.submitBtn, submitVerification.isPending && { opacity: 0.6 }]}
          >
            <LinearGradient
              colors={['#1D4ED8', '#2563EB']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.submitBtnGradient}
            >
              <ShieldCheck size={rw(18)} color="#fff" strokeWidth={2} />
              <Text variant="label" weight="semiBold" style={[styles.btnText, { marginLeft: rw(8) }]}>
                {submitVerification.isPending ? 'Submitting...' : 'Submit for Verification'}
              </Text>
            </LinearGradient>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:         { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:            { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerBack:        {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  headerTitle:       { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },

  centered:          { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  scroll:            { paddingBottom: rh(40) },
  mutedText:         { color: '#94A3B8' },
  darkText:          { color: '#0F172A' },
  emptyTitle:        { color: '#0F172A', marginTop: rh(16), textAlign: 'center' },
  emptyDesc:         { color: '#64748B', textAlign: 'center', marginTop: rh(8) },
  emptyBtn:          { marginTop: rh(24), borderRadius: rw(14), overflow: 'hidden' },
  emptyBtnGradient:  { paddingHorizontal: rw(24), paddingVertical: rh(14) },
  btnText:           { color: '#fff' },

  // ── Status card ──
  statusCard:        { marginTop: rh(16), overflow: 'hidden' },
  statusRow:         { flexDirection: 'row', alignItems: 'center' },
  statusIcon:        { width: rw(56), height: rw(56), borderRadius: rw(16), alignItems: 'center', justifyContent: 'center' },
  statusInfo:        { flex: 1, marginLeft: rw(12) },
  statusPill:        { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: rw(10), paddingVertical: rh(4), borderRadius: rw(10) },
  statusDot:         { width: rw(6), height: rw(6), borderRadius: rw(3), marginRight: rw(5) },
  statusPillText:    { fontSize: 12, fontWeight: '600' },
  statusDesc:        { marginTop: rh(12), lineHeight: rh(20) },

  // ── Sections ──
  section:           { marginTop: rh(24) },
  sectionHeader:     { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionAccent:     { width: rw(4), height: rw(18), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:      { color: '#0F172A' },
  fieldLabel:        { color: '#374151', marginBottom: rh(8) },

  docTypeOption:     { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(10), borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  docTypeActive:     { backgroundColor: '#F8FAFC', borderRadius: rw(8) },
  docTypeLabel:      { color: '#374151', flex: 1 },
  radio:             { width: rw(20), height: rw(20), borderRadius: rw(10), borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  radioActive:       { borderColor: '#2563EB' },
  radioInner:        { width: rw(10), height: rw(10), borderRadius: rw(5), backgroundColor: '#2563EB' },

  uploadBtn:         { marginTop: rh(16), borderRadius: rw(12), overflow: 'hidden' },
  uploadBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14) },
  uploadHint:        { color: '#94A3B8', marginTop: rh(8), textAlign: 'center' },

  docCard:           { marginBottom: rh(10) },
  docRow:            { flexDirection: 'row', alignItems: 'center' },
  docIcon:           { width: rw(40), height: rw(40), borderRadius: rw(12), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  docInfo:           { flex: 1, marginLeft: rw(12) },
  docActions:        { flexDirection: 'row', alignItems: 'center' },
  docActionBtn:      { padding: rw(4) },

  submitBtn:         { marginTop: rh(24), borderRadius: rw(14), overflow: 'hidden' },
  submitBtnGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(16) },
});
