import { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { JobCard } from '@/src/components/cards/JobCard';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { ArrowLeft, SlidersHorizontal, X } from 'lucide-react-native';
import { mockJobs, mockServices, getCompanyById, getProfileById } from '@/src/data/mockData';
import { SafeAreaView } from 'react-native-safe-area-context';

type Tab = 'jobs' | 'services';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('jobs');
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const toggleFilter = (filter: string) => {
    setActiveFilters((prev) => prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]);
  };

  const filterOptions = ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship', 'Senior', 'Entry-level'];

  const filteredJobs = mockJobs.filter((j) =>
    (j.title.toLowerCase().includes(query.toLowerCase()) ||
    j.skills.some((s) => s.toLowerCase().includes(query.toLowerCase()))) &&
    (activeFilters.length === 0 || activeFilters.some((f) => {
      const filterLower = f.toLowerCase().replace('-', '_');
      return j.job_type.includes(filterLower) || j.experience_level?.includes(filterLower);
    }))
  );
  const filteredServices = mockServices.filter((s) =>
    s.title.toLowerCase().includes(query.toLowerCase()) ||
    s.category.includes(query.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Search header */}
      <View style={styles.searchHeader}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={styles.searchInputWrap}>
          <Input placeholder="Search jobs, services..." value={query} onChangeText={setQuery} className="flex-1" />
        </View>
        <Pressable onPress={() => setShowFilters((v) => !v)} hitSlop={8}>
          <SlidersHorizontal size={22} color={showFilters ? '#2563EB' : '#475569'} strokeWidth={2} />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['jobs', 'services'] as Tab[]).map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, activeTab === tab && styles.tabActive]}>
            <Text variant="label" weight="medium" className={activeTab === tab ? 'text-primary-600' : 'text-neutral-500'}>
              {tab === 'jobs' ? 'Jobs' : 'Services'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Filters */}
      {showFilters ? (
        <View style={styles.filters}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }}>
            {filterOptions.map((f) => {
              const isActive = activeFilters.includes(f);
              return (
                <Pressable key={f} onPress={() => toggleFilter(f)} style={[styles.filterChip, isActive && styles.filterChipActive]} accessibilityRole="checkbox" accessibilityState={{ checked: isActive }} accessibilityLabel={f}>
                  <Text variant="caption" weight="medium" className={isActive ? 'text-primary-600' : 'text-neutral-700'}>{f}</Text>
                  {isActive ? <X size={12} color="#2563EB" strokeWidth={2.5} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Results */}
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {activeTab === 'jobs' ? (
          filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <JobCard key={job.id} job={job} company={getCompanyById(job.company_id)} onPress={() => router.push(`/job/${job.id}`)} />
            ))
          ) : (
            <View style={styles.emptyWrap}>
              <Text variant="h4" weight="bold" className="text-neutral-900 text-center">No jobs found</Text>
              <Text variant="body" className="text-neutral-500 text-center mt-2">Try a different search term</Text>
            </View>
          )
        ) : filteredServices.length > 0 ? (
          filteredServices.map((service) => (
            <ServiceCard key={service.id} service={service} provider={getProfileById(service.provider_id)} onPress={() => router.push(`/service/${service.id}`)} />
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text variant="h4" weight="bold" className="text-neutral-900 text-center">No services found</Text>
            <Text variant="body" className="text-neutral-500 text-center mt-2">Try a different search term</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  searchHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 12 },
  searchInputWrap: { flex: 1 },
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 8 },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  filters: { paddingHorizontal: 20, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: 'transparent' },
  filterChipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
});
