import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, ShieldCheck, FileText, Trash2, Upload, CheckCircle2,
  Clock, XCircle, AlertCircle,
} from 'lucide-react-native';
import { useMyCompany, useVerificationDocs, useUploadVerificationDoc, useDeleteVerificationDoc, useSubmitVerification } from '@/src/hooks/useEmployer';

const docTypes = [
  { id: 'business_registration', label: 'Business Registration Certificate' },
  { id: 'tax_certificate', label: 'Tax Certificate' },
  { id: 'company_license', label: 'Company License' },
  { id: 'other', label: 'Additional Supporting Document' },
];

export default function CompanyVerificationScreen() {
  const { data: company, isLoading } = useMyCompany();
  const { data: docs, isLoading: docsLoading } = useVerificationDocs(company?.id);
  const uploadDoc = useUploadVerificationDoc();
  const deleteDoc = useDeleteVerificationDoc();
  const submitVerification = useSubmitVerification();
  const [selectedDocType, setSelectedDocType] = useState<string>('business_registration');

  const statusConfig: Record<string, { variant: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'; icon: typeof Clock; label: string }> = {
    unverified: { variant: 'neutral', icon: AlertCircle, label: 'Not Verified' },
    pending: { variant: 'warning', icon: Clock, label: 'Under Review' },
    verified: { variant: 'success', icon: CheckCircle2, label: 'Verified' },
    rejected: { variant: 'danger', icon: XCircle, label: 'Rejected' },
  };

  const currentStatus = company?.verification_status ?? 'unverified';
  const config = statusConfig[currentStatus];

  const handleUpload = async () => {
    if (!company) return;
    Alert.alert('Upload Document', 'Document upload requires a file picker. For now, a placeholder URL will be used.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Upload',
        onPress: async () => {
          try {
            await uploadDoc.mutateAsync({
              companyId: company.id,
              docType: selectedDocType,
              fileUrl: `https://example.com/docs/${selectedDocType}-${Date.now()}.pdf`,
            });
          } catch (error) {
            Alert.alert('Error', error instanceof Error ? error.message : 'Failed to upload');
          }
        },
      },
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
      Alert.alert('Submitted', 'Your verification documents have been submitted for review.');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to submit');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
          <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Verification</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="body" className="text-neutral-400">Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!company) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
          <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Verification</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <ShieldCheck size={56} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">No Company Found</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">Create a company profile first to enable verification.</Text>
          <Button variant="primary" className="mt-6" onPress={() => router.push('/company-setup')}>
            <Text variant="label" weight="medium" className="text-white">Create Company</Text>
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Company Verification</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <Card className="mt-4">
          <View style={styles.statusRow}>
            <View style={[styles.statusIcon, { backgroundColor: config.variant === 'success' ? '#F0FDF4' : config.variant === 'warning' ? '#FFFBEB' : config.variant === 'danger' ? '#FEF2F2' : '#F1F5F9' }]}>
              <config.icon size={28} color={config.variant === 'success' ? '#22C55E' : config.variant === 'warning' ? '#F59E0B' : config.variant === 'danger' ? '#EF4444' : '#64748B'} strokeWidth={2} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text variant="label" weight="semiBold" className="text-neutral-900">Verification Status</Text>
              <Badge variant={config.variant} >{config.label}</Badge>
            </View>
          </View>
          {currentStatus === 'verified' ? (
            <Text variant="caption" className="text-success-600 mt-3">Your company is verified. The verification badge will appear on your company profile and job listings.</Text>
          ) : currentStatus === 'pending' ? (
            <Text variant="caption" className="text-warning-600 mt-3">Your documents are under review. This usually takes 1-3 business days.</Text>
          ) : currentStatus === 'rejected' ? (
            <Text variant="caption" className="text-danger-500 mt-3">Your verification was rejected. Please review and re-upload your documents.</Text>
          ) : (
            <Text variant="caption" className="text-neutral-500 mt-3">Upload your business documents to get verified. Verified companies attract more candidates.</Text>
          )}
        </Card>

        {/* Upload Section */}
        {currentStatus !== 'verified' && currentStatus !== 'pending' ? (
          <View style={styles.section}>
            <Text variant="h4" weight="bold" className="text-neutral-900 mb-3">Upload Documents</Text>
            <Card>
              <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Document Type</Text>
              {docTypes.map((dt) => (
                <Pressable key={dt.id} onPress={() => setSelectedDocType(dt.id)} style={[styles.docTypeOption, selectedDocType === dt.id && styles.docTypeActive]}>
                  <View style={[styles.radio, selectedDocType === dt.id && styles.radioActive]}>
                    {selectedDocType === dt.id ? <View style={styles.radioInner} /> : null}
                  </View>
                  <Text variant="body" className="text-neutral-700 ml-3 flex-1">{dt.label}</Text>
                </Pressable>
              ))}
              <Button variant="outline" className="mt-4" onPress={handleUpload} loading={uploadDoc.isPending}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Upload size={18} color="#2563EB" strokeWidth={2} />
                  <Text variant="label" weight="medium" className="text-primary-600 ml-2">Upload Document</Text>
                </View>
              </Button>
            </Card>
          </View>
        ) : null}

        {/* Uploaded Documents */}
        <View style={styles.section}>
          <Text variant="h4" weight="bold" className="text-neutral-900 mb-3">Uploaded Documents</Text>
          {docsLoading ? (
            <Text variant="body" className="text-neutral-400">Loading...</Text>
          ) : docs && docs.length > 0 ? (
            docs.map((doc) => {
              const docLabel = docTypes.find((dt) => dt.id === doc.doc_type)?.label ?? doc.doc_type;
              return (
                <Card key={doc.id} className="mb-3">
                  <View style={styles.docRow}>
                    <View style={styles.docIcon}><FileText size={20} color="#2563EB" strokeWidth={2} /></View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="label" weight="medium" className="text-neutral-900">{docLabel}</Text>
                      <Text variant="caption" className="text-neutral-400">Uploaded {new Date(doc.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                    </View>
                    {currentStatus !== 'verified' && currentStatus !== 'pending' ? (
                      <Pressable onPress={() => deleteDoc.mutate(doc.id)} hitSlop={8}>
                        <Trash2 size={18} color="#EF4444" strokeWidth={2} />
                      </Pressable>
                    ) : null}
                  </View>
                </Card>
              );
            })
          ) : (
            <Text variant="body" className="text-neutral-400 text-center mt-4">No documents uploaded yet.</Text>
          )}
        </View>

        {/* Submit Button */}
        {currentStatus !== 'verified' && currentStatus !== 'pending' && docs && docs.length > 0 ? (
          <Button variant="primary" size="lg" className="mt-4" loading={submitVerification.isPending} onPress={handleSubmit}>
            <Text variant="label" weight="semiBold" className="text-white">Submit for Verification</Text>
          </Button>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: 24 },
  docTypeOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  docTypeActive: { backgroundColor: '#F8FAFC', borderRadius: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: '#2563EB' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#2563EB' },
  docRow: { flexDirection: 'row', alignItems: 'center' },
  docIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
});
