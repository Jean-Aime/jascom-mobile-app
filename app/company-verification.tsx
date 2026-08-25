import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Linking, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { Text } from '@/src/components/ui/Text';
import {
  ShieldCheck, FileText, Trash2, Upload,
  CheckCircle2, Clock, XCircle, AlertCircle, ExternalLink,
  ChevronLeft, ChevronRight,
} from 'lucide-react-native';
import {
  useMyCompany, useVerificationDocs, useUploadVerificationDoc,
  useDeleteVerificationDoc, useSubmitVerification, useVerificationDocSignedUrl,
} from '@/src/hooks/useEmployer';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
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
  icon: typeof Clock; description: string; step: number;
}> = {
  unverified: {
    dot: colors.neutral, bg: colors.neutralLight, text: colors.textSecondary, label: 'Not Verified',
    icon: AlertCircle, step: 1,
    description: 'Upload your business documents to get verified. Verified companies attract more candidates.',
  },
  pending: {
    dot: colors.warning, bg: colors.warningLight, text: colors.warningDark, label: 'Under Review',
    icon: Clock, step: 2,
    description: 'Your documents are under review. This usually takes 1–3 business days.',
  },
  verified: {
    dot: colors.verified, bg: colors.verifiedLight, text: colors.successDark, label: 'Verified',
    icon: CheckCircle2, step: 3,
    description: 'Your company is verified. The verification badge appears on your profile and job listings.',
  },
  rejected: {
    dot: colors.danger, bg: colors.dangerLight, text: colors.dangerDark, label: 'Rejected',
    icon: XCircle, step: 1,
    description: 'Your verification was rejected. Please review and re-upload your documents.',
  },
};

export default function CompanyVerificationScreen() {
  const insets = useSafeAreaInsets();
  const { data: company, isLoading } = useMyCompany();
  const { data: docs, isLoading: docsLoading } = useVerificationDocs(company?.id);
  const uploadDoc = useUploadVerificationDoc();
  const deleteDoc = useDeleteVerificationDoc();
  const submitVerification = useSubmitVerification();
  const getSignedUrl = useVerificationDocSignedUrl();
  const [selectedDocType, setSelectedDocType] = useState<string>('business_registration');

  const currentStatus = (company?.verification_status ?? 'unverified') as StatusKey;
  const config = STATUS_CONFIG[currentStatus];
  const canModify = currentStatus !== 'verified' && currentStatus !== 'pending';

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
        companyId: company.id, docType: selectedDocType,
        uri: asset.uri, fileName: asset.name ?? `doc_${Date.now()}.pdf`,
        mimeType: asset.mimeType ?? 'application/pdf',
      });
    } catch (e) {
      Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Failed to upload document');
    }
  };

  const handleViewDoc = async (filePath: string) => {
    try {
      const signedUrl = await getSignedUrl.mutateAsync(filePath);
      await Linking.openURL(signedUrl);
    } catch { Alert.alert('Error', 'Could not open document. Please try again.'); }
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

  if (isLoading) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
              <ChevronLeft size={rw(22)} color={colors.textPrimary} strokeWidth={2.5} />
            </Pressable>
            <Text style={s.pageTitle}>Verification</Text>
            <View style={{ width: rw(36) }} />
          </View>
        </View>
        <View style={s.centered}><Text style={s.mutedText}>Loading...</Text></View>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
              <ChevronLeft size={rw(22)} color={colors.textPrimary} strokeWidth={2.5} />
            </Pressable>
            <Text style={s.pageTitle}>Verification</Text>
            <View style={{ width: rw(36) }} />
          </View>
        </View>
        <View style={s.centered}>
          <View style={s.emptyIconWrap}><ShieldCheck size={rw(36)} color={colors.primary} strokeWidth={1.5} /></View>
          <Text style={s.emptyTitle}>No Company Found</Text>
          <Text style={s.emptyDesc}>Create a company profile first to enable verification.</Text>
          <Pressable onPress={() => router.push('/company-setup')} style={s.emptyCta}>
            <Text style={s.emptyCtaText}>Create Company</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
            <ChevronLeft size={rw(22)} color={colors.textPrimary} strokeWidth={2.5} />
          </Pressable>
          <Text style={s.pageTitle}>Verification</Text>
          <View style={{ width: rw(36) }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]} showsVerticalScrollIndicator={false}>
        {/* ═══ STATUS CARD ═══ */}
        <View style={[s.statusCard, { borderLeftColor: config.dot }]}>
          <View style={s.statusRow}>
            <View style={[s.statusIconWrap, { backgroundColor: config.bg }]}>
              <config.icon size={rw(24)} color={config.dot} strokeWidth={2} />
            </View>
            <View style={s.statusInfo}>
              <Text style={s.statusTitle}>Verification Status</Text>
              <View style={[s.statusPill, { backgroundColor: config.bg }]}>
                <View style={[s.statusDot, { backgroundColor: config.dot }]} />
                <Text style={[s.statusPillText, { color: config.text }]}>{config.label}</Text>
              </View>
            </View>
          </View>
          <Text style={[s.statusDesc, { color: config.text }]}>{config.description}</Text>
        </View>

        {/* ═══ PROGRESS STEPS ═══ */}
        <View style={s.stepsCard}>
          {[
            { step: 1, label: 'Upload Documents', done: config.step >= 2 || (docs && docs.length > 0) },
            { step: 2, label: 'Under Review', done: config.step >= 3 },
            { step: 3, label: 'Verified', done: currentStatus === 'verified' },
          ].map((item, idx) => (
            <View key={item.step} style={s.stepRow}>
              <View style={[s.stepCircle, item.done && s.stepCircleDone, config.step === item.step && !item.done && s.stepCircleActive]}>
                {item.done ? (
                  <CheckCircle2 size={rw(16)} color="#fff" strokeWidth={2.5} />
                ) : (
                  <Text style={[s.stepNumber, config.step === item.step && s.stepNumberActive]}>{item.step}</Text>
                )}
              </View>
              <View style={s.stepContent}>
                <Text style={[s.stepLabel, item.done && s.stepLabelDone]}>{item.label}</Text>
                {idx < 2 && <View style={[s.stepLine, item.done && s.stepLineDone]} />}
              </View>
            </View>
          ))}
        </View>

        {/* ═══ UPLOAD SECTION ═══ */}
        {canModify && (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={[s.sectionDot, { backgroundColor: colors.primary }]} />
              <Text style={s.cardTitle}>Upload Documents</Text>
            </View>
            <Text style={s.fieldLabel}>Document Type</Text>
            {DOC_TYPES.map((dt) => (
              <Pressable
                key={dt.id}
                onPress={() => setSelectedDocType(dt.id)}
                style={[s.docTypeOption, selectedDocType === dt.id && s.docTypeActive]}
              >
                <View style={[s.radio, selectedDocType === dt.id && s.radioActive]}>
                  {selectedDocType === dt.id && <View style={s.radioInner} />}
                </View>
                <Text style={s.docTypeLabel}>{dt.label}</Text>
                {selectedDocType === dt.id && <CheckCircle2 size={rw(16)} color={colors.primary} strokeWidth={2} />}
              </Pressable>
            ))}
            <Pressable onPress={handleUpload} disabled={uploadDoc.isPending} style={[s.uploadBtn, uploadDoc.isPending && { opacity: 0.6 }]}>
              <View style={s.uploadBtnInner}>
                <Upload size={rw(18)} color="#fff" strokeWidth={2} />
                <Text style={s.uploadBtnText}>{uploadDoc.isPending ? 'Uploading...' : 'Select & Upload Document'}</Text>
              </View>
            </Pressable>
            <Text style={s.uploadHint}>Accepted formats: PDF, JPG, PNG</Text>
          </View>
        )}

        {/* ═══ UPLOADED DOCUMENTS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: colors.accent }]} />
            <Text style={s.cardTitle}>Uploaded Documents{docs && docs.length > 0 ? ` (${docs.length})` : ''}</Text>
          </View>
          {docsLoading ? (
            <Text style={s.mutedText}>Loading...</Text>
          ) : docs && docs.length > 0 ? (
            docs.map((doc) => {
              const docLabel = DOC_TYPES.find((dt) => dt.id === doc.doc_type)?.label ?? doc.doc_type;
              return (
                <View key={doc.id} style={s.docCard}>
                  <View style={[s.docIcon, { backgroundColor: colors.primaryLight }]}>
                    <FileText size={rw(18)} color={colors.primary} strokeWidth={2} />
                  </View>
                  <View style={s.docInfo}>
                    <Text style={s.docName} numberOfLines={1}>{docLabel}</Text>
                    <Text style={s.docDate}>
                      Uploaded {new Date(doc.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </Text>
                  </View>
                  <View style={s.docActions}>
                    <Pressable onPress={() => handleViewDoc(doc.file_url)} hitSlop={8} style={s.docActionBtn}>
                      <ExternalLink size={rw(16)} color={colors.primary} strokeWidth={2} />
                    </Pressable>
                    {canModify && (
                      <Pressable onPress={() => handleDelete(doc.id)} hitSlop={8} style={[s.docActionBtn, { marginLeft: rw(8) }]}>
                        <Trash2 size={rw(16)} color={colors.danger} strokeWidth={2} />
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <View style={s.emptyDocs}>
              <FileText size={rw(28)} color={colors.border} strokeWidth={1.5} />
              <Text style={s.emptyDocsText}>No documents uploaded yet</Text>
            </View>
          )}
        </View>

        {/* ═══ SUBMIT ═══ */}
        {canModify && docs && docs.length > 0 && (
          <Pressable onPress={handleSubmit} disabled={submitVerification.isPending} style={[s.submitBtn, submitVerification.isPending && { opacity: 0.6 }]}>
            <View style={s.submitBtnInner}>
              <ShieldCheck size={rw(18)} color="#fff" strokeWidth={2} />
              <Text style={s.submitBtnText}>{submitVerification.isPending ? 'Submitting...' : 'Submit for Verification'}</Text>
              <ChevronRight size={rw(16)} color="#fff" strokeWidth={2.5} />
            </View>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container:  { flex: 1, backgroundColor: colors.bg },
  centered:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  mutedText:  { color: colors.textPlaceholder },

  // ── Header ──
  headerArea: { paddingHorizontal: hp(), marginBottom: spacing.sm },
  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn:    { width: rw(36), height: rw(36), borderRadius: radii.lg, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  pageTitle:  { fontSize: 20, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.3 },

  // ── Scroll ──
  scroll: { paddingBottom: spacing['4xl'] },

  // ── Status Card ──
  statusCard: { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderLeftWidth: rw(4), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  statusRow:  { flexDirection: 'row', alignItems: 'center' },
  statusIconWrap: { width: rw(48), height: rw(48), borderRadius: radii.xl, alignItems: 'center', justifyContent: 'center' },
  statusInfo: { flex: 1, marginLeft: spacing.md },
  statusTitle:{ fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  statusPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: rh(4), borderRadius: radii.sm, marginTop: rh(4), gap: rw(5) },
  statusDot:  { width: rw(6), height: rw(6), borderRadius: rw(3) },
  statusPillText: { fontSize: 12, fontWeight: '600' },
  statusDesc: { marginTop: spacing.md, fontSize: 12, lineHeight: 18 },

  // ── Steps Card ──
  stepsCard:  { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  stepRow:    { flexDirection: 'row', alignItems: 'flex-start' },
  stepCircle: { width: rw(32), height: rw(32), borderRadius: rw(16), backgroundColor: colors.borderLight, alignItems: 'center', justifyContent: 'center' },
  stepCircleDone: { backgroundColor: colors.success },
  stepCircleActive: { backgroundColor: colors.primary },
  stepNumber: { fontSize: 13, fontWeight: '700', color: colors.textPlaceholder },
  stepNumberActive: { color: colors.textInverse },
  stepContent:{ flex: 1, marginLeft: spacing.md, paddingBottom: spacing.md },
  stepLabel:  { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  stepLabelDone: { color: colors.textPrimary },
  stepLine:   { width: 2, height: rh(16), backgroundColor: colors.borderLight, marginTop: rh(6), marginLeft: rw(15) },
  stepLineDone: { backgroundColor: colors.success },

  // ── Card ──
  card:        { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  cardHeader:  { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  sectionDot:  { width: rw(8), height: rw(8), borderRadius: rw(4), marginRight: spacing.sm },
  cardTitle:   { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },

  // ── Form ──
  fieldLabel:  { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: spacing.sm },
  docTypeOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderLight, gap: spacing.md },
  docTypeActive: { backgroundColor: colors.bgSubtle, borderRadius: radii.md, paddingHorizontal: spacing.sm },
  radio:       { width: rw(20), height: rw(20), borderRadius: rw(10), borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: colors.primary },
  radioInner:  { width: rw(10), height: rw(10), borderRadius: rw(5), backgroundColor: colors.primary },
  docTypeLabel:{ flex: 1, fontSize: 13, color: colors.textSecondary, fontWeight: '500' },

  uploadBtn:   { marginTop: spacing.lg, borderRadius: radii.xl, overflow: 'hidden' },
  uploadBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, paddingVertical: rh(14), gap: rw(8) },
  uploadBtnText: { fontSize: 14, fontWeight: '700', color: colors.textInverse },
  uploadHint:  { fontSize: 11, color: colors.textPlaceholder, marginTop: spacing.sm, textAlign: 'center' },

  // ── Document Cards ──
  docCard:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgSubtle, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.md },
  docIcon:     { width: rw(40), height: rw(40), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  docInfo:     { flex: 1 },
  docName:     { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
  docDate:     { fontSize: 11, color: colors.textPlaceholder, marginTop: 2 },
  docActions:  { flexDirection: 'row', alignItems: 'center' },
  docActionBtn:{ width: rw(32), height: rw(32), borderRadius: radii.sm, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center' },

  emptyDocs:   { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  emptyDocsText: { fontSize: 13, color: colors.textPlaceholder },

  // ── Submit ──
  submitBtn:   { marginTop: spacing.md, borderRadius: radii.xl, overflow: 'hidden' },
  submitBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, paddingVertical: rh(16), gap: rw(8) },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: colors.textInverse },

  // ── Empty ──
  emptyIconWrap: { width: rw(80), height: rw(80), borderRadius: radii['3xl'], backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle:  { fontSize: 17, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  emptyDesc:   { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: spacing.sm, lineHeight: 20 },
  emptyCta:    { marginTop: spacing.xl, backgroundColor: colors.primary, borderRadius: radii.xl, paddingHorizontal: spacing.xl, paddingVertical: spacing.md },
  emptyCtaText:{ fontSize: 14, fontWeight: '700', color: colors.textInverse },
});
