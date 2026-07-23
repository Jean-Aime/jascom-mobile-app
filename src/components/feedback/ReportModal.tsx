import { useState } from 'react';
import { Modal, View, StyleSheet, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { X, Flag, AlertTriangle, CheckCircle2 } from 'lucide-react-native';
import { useCreateReport } from '@/src/hooks/useSmartPlatform';
import { useAuthStore } from '@/src/store/authStore';
import type { ReportReason, ReportTargetType } from '@/src/types';

interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId?: string;
  reportedId?: string;
  targetLabel?: string;
}

const reportReasons: { id: ReportReason; label: string; icon: typeof Flag }[] = [
  { id: 'fake_job', label: 'Fake Job Posting', icon: AlertTriangle },
  { id: 'fake_company', label: 'Fake Company', icon: AlertTriangle },
  { id: 'fake_professional', label: 'Fake Professional', icon: AlertTriangle },
  { id: 'abuse', label: 'Abusive Content', icon: AlertTriangle },
  { id: 'spam', label: 'Spam', icon: AlertTriangle },
  { id: 'inappropriate', label: 'Inappropriate Content', icon: AlertTriangle },
  { id: 'other', label: 'Other', icon: Flag },
];

export function ReportModal({ visible, onClose, targetType, targetId, reportedId, targetLabel }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const createReport = useCreateReport();
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);

  const handleSubmit = async () => {
    if (!reason) return;
    if (isGuest) {
      onClose();
      exitGuest();
      router.replace('/sign-in');
      return;
    }
    try {
      await createReport.mutateAsync({
        targetType,
        targetId,
        reportedId,
        reason,
        description: description || undefined,
      });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setReason(null);
        setDescription('');
        onClose();
      }, 1500);
    } catch {
      setSubmitted(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconWrap}><Flag size={20} color="#EF4444" strokeWidth={2} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900">Report {targetLabel ?? 'Content'}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <X size={20} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          </View>

          {submitted ? (
            <View style={styles.successWrap}>
              <View style={styles.successIcon}><CheckCircle2 size={32} color="#22C55E" strokeWidth={1.5} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">Report Submitted</Text>
              <Text variant="body" className="text-neutral-500 text-center mt-2">Thank you. Our team will review this report and take appropriate action.</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text variant="label" weight="medium" className="text-neutral-700 mb-3">Select a reason</Text>
              <View style={styles.reasonsList}>
                {reportReasons.map((r) => (
                  <Pressable
                    key={r.id}
                    onPress={() => setReason(r.id)}
                    style={[styles.reasonRow, reason === r.id && styles.reasonRowActive]}
                  >
                    <View style={[styles.radio, reason === r.id && styles.radioActive]}>
                      {reason === r.id ? <View style={styles.radioInner} /> : null}
                    </View>
                    <Text variant="body" className={reason === r.id ? 'text-primary-600' : 'text-neutral-700'}>{r.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text variant="label" weight="medium" className="text-neutral-700 mb-2 mt-4">Additional details (optional)</Text>
              <View style={styles.textAreaWrap}>
                <TextInput
                  style={styles.textArea}
                  placeholder="Provide more context about the issue..."
                  placeholderTextColor="#94A3B8"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={{ height: 20 }} />
              <Button variant="danger" size="lg" className="w-full" loading={createReport.isPending} onPress={handleSubmit}>
                <Text variant="label" weight="semiBold" className="text-white">Submit Report</Text>
              </Button>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
  card: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  reasonsList: { gap: 8 },
  reasonRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: 'transparent' },
  reasonRowActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  radioActive: { borderColor: '#2563EB' },
  radioInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2563EB' },
  textAreaWrap: { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  textArea: { padding: 14, fontSize: 16, color: '#0F172A', minHeight: 80 },
  successWrap: { alignItems: 'center', paddingVertical: 40 },
  successIcon: { width: 64, height: 64, borderRadius: 20, backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center' },
});
