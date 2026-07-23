import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Star, MessageSquare, Briefcase, Wrench, Building2, Trash2, AlertCircle } from 'lucide-react-native';
import { useAdminJobs, useAdminServices, useAdminCompanies, useAdminDeleteJob, useAdminDeleteService, useAdminDeleteCompany } from '@/src/hooks/useAdmin';

export default function AdminModerationScreen() {
  const { data: jobsData } = useAdminJobs({ pageSize: 10 });
  const { data: servicesData } = useAdminServices({ pageSize: 10 });
  const { data: companiesData } = useAdminCompanies({ pageSize: 10 });
  const deleteJob = useAdminDeleteJob();
  const deleteService = useAdminDeleteService();
  const deleteCompany = useAdminDeleteCompany();

  const handleDeleteJob = (job: { id: string; title: string }) => {
    Alert.alert('Remove Job', `Remove "${job.title}" from the platform?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteJob.mutate(job.id) },
    ]);
  };

  const handleDeleteService = (service: { id: string; title: string }) => {
    Alert.alert('Remove Service', `Remove "${service.title}" from the platform?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteService.mutate(service.id) },
    ]);
  };

  const handleDeleteCompany = (company: { id: string; name: string }) => {
    Alert.alert('Remove Company', `Remove "${company.name}" from the platform?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => deleteCompany.mutate(company.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Content Moderation</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Jobs */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-4 mb-3">Recent Jobs</Text>
        {jobsData?.jobs.slice(0, 5).map((job) => (
          <Card key={job.id} className="mb-3">
            <View style={styles.row}>
              <Briefcase size={18} color="#F59E0B" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-neutral-900 flex-1 ml-2" numberOfLines={1}>{job.title}</Text>
              <Pressable onPress={() => handleDeleteJob(job)} hitSlop={8}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          </Card>
        ))}

        {/* Services */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Recent Services</Text>
        {servicesData?.services.slice(0, 5).map((service) => (
          <Card key={service.id} className="mb-3">
            <View style={styles.row}>
              <Wrench size={18} color="#14B8A6" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-neutral-900 flex-1 ml-2" numberOfLines={1}>{service.title}</Text>
              <Pressable onPress={() => handleDeleteService(service)} hitSlop={8}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          </Card>
        ))}

        {/* Companies */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Recent Companies</Text>
        {companiesData?.companies.slice(0, 5).map((company) => (
          <Card key={company.id} className="mb-3">
            <View style={styles.row}>
              <Building2 size={18} color="#2563EB" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-neutral-900 flex-1 ml-2" numberOfLines={1}>{company.name}</Text>
              <Pressable onPress={() => handleDeleteCompany(company)} hitSlop={8}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
