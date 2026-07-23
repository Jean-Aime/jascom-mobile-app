import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ShieldCheck, XCircle, AlertCircle } from 'lucide-react-native';
import { useAdminCompanies, useAdminVerifyCompany, useAdminRejectCompany, useAdminProfessionals, useAdminVerifyProfessional } from '@/src/hooks/useAdmin';

export default function AdminVerificationScreen() {
  const { data: companiesData, isLoading: companiesLoading } = useAdminCompanies({ verificationStatus: 'pending' });
  const { data: professionalsData, isLoading: professionalsLoading } = useAdminProfessionals({ verificationStatus: 'pending' });
  const verifyCompany = useAdminVerifyCompany();
  const rejectCompany = useAdminRejectCompany();
  const verifyPro = useAdminVerifyProfessional();

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Verification Center</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Company Verifications */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-4 mb-3">Company Verifications</Text>
        {companiesLoading ? (
          <Text variant="body" className="text-neutral-400">Loading...</Text>
        ) : companiesData && companiesData.companies.length > 0 ? (
          companiesData.companies.map((company) => (
            <Card key={company.id} className="mb-3">
              <Text variant="label" weight="semiBold" className="text-neutral-900">{company.name}</Text>
              <Text variant="caption" className="text-neutral-500">{company.industry ?? 'N/A'}</Text>
              <Badge variant="warning">Pending</Badge>
              <View style={styles.actionsRow}>
                <Pressable onPress={() => verifyCompany.mutate(company.id)} style={styles.actionBtn}>
                  <ShieldCheck size={16} color="#22C55E" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Approve</Text>
                </Pressable>
                <Pressable onPress={() => rejectCompany.mutate(company.id)} style={styles.actionBtn}>
                  <XCircle size={16} color="#EF4444" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Reject</Text>
                </Pressable>
              </View>
            </Card>
          ))
        ) : (
          <Text variant="body" className="text-neutral-400">No pending company verifications.</Text>
        )}

        {/* Professional Verifications */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Professional Verifications</Text>
        {professionalsLoading ? (
          <Text variant="body" className="text-neutral-400">Loading...</Text>
        ) : professionalsData && professionalsData.professionals.length > 0 ? (
          professionalsData.professionals.map((pro) => (
            <Card key={pro.id} className="mb-3">
              <Text variant="label" weight="semiBold" className="text-neutral-900">{pro.full_name}</Text>
              <Text variant="caption" className="text-neutral-500">{pro.professional_title ?? 'Professional'}</Text>
              <Badge variant="warning">Pending</Badge>
              <View style={styles.actionsRow}>
                <Pressable onPress={() => verifyPro.mutate(pro.id)} style={styles.actionBtn}>
                  <ShieldCheck size={16} color="#22C55E" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-success-600 ml-1.5">Approve</Text>
                </Pressable>
                <Pressable onPress={() => Alert.alert('Reject', 'Reject verification for this professional?', [{ text: 'Cancel' }, { text: 'Reject', style: 'destructive' }])} style={styles.actionBtn}>
                  <XCircle size={16} color="#EF4444" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-danger-500 ml-1.5">Reject</Text>
                </Pressable>
              </View>
            </Card>
          ))
        ) : (
          <Text variant="body" className="text-neutral-400">No pending professional verifications.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  actionsRow: { flexDirection: 'row', gap: 16, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn: { flexDirection: 'row', alignItems: 'center' },
});
