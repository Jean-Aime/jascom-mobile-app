import { useState, useCallback } from 'react';
import { View, StyleSheet, Pressable, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { JobCard } from '@/src/components/cards/JobCard';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, Search, SlidersHorizontal, X,
  Briefcase, Wrench, Building2, User, MapPin, ShieldCheck, Star,
} from 'lucide-react-native';
import { useJobs } from '@/src/hooks/useJobSeeker';
import { useServices } from '@/src/hooks/useServices';
import { mockCompanies, mockProfiles } from '@/src/data/mockData';
import { useAuthStore } from '@/src/store/authStore';
import { useGuestModal } from '@/src/hooks/useGuestModal';

type Tab = 'jobs' | 'services' | 'companies' | 'professionals';

const tabs: { id: Tab; label: string; icon: typeof Briefcase }[] = [
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'professionals', label: 'People', icon: User },
];

const jobFilterOptions = ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship'];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<Tab>('jobs');
  const [showFilters, setShowFilters] = useState(false);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const isGuest = useAuthStore((s) => s.isGuest);
  const { visible, options, showGuestModal, hideGuestModal } = useGuestModal();

  const toggleFilter = useCallback((filter: string) => {
    setActiveFilters((prev) =>
      prev.includes(filter) ? prev.filter((f) => f !== filter) : [...prev, filter]
    );
  }, []);

  const { data: jobs, isLoading: jobsLoading } = useJobs({
    search: query || undefined,
    isRemote: activeFilters.includes('Remote') ? true : undefined,
    jobType: activeFilters.includes('Full-time') ? 'full_time'
      : activeFilters.includes('Part-time') ? 'part_time'
      : activeFilters.includes('Contract') ? 'contract'
      : activeFilters.includes('Internship') ? 'internship'
      : undefined,
  });

  const { data: services, isLoading: servicesLoading } = useServices({
    search: query || undefined,
  });

  const filteredCompanies = mockCompanies.filter((c) =>
    !query || c.name.toLowerCase().includes(query.toLowerCase()) ||
    (c.industry ?? '').toLowerCase().includes(query.toLowerCase())
  );

  const filteredProfessionals = mockProfiles.filter((p) =>
    p.role === 'professional' &&
    (!query ||
      p.full_name.toLowerCase().includes(query.toLowerCase()) ||
      (p.professional_title ?? '').toLowerCase().includes(query.toLowerCase()))
  );

  const isLoading = activeTab === 'jobs' ? jobsLoading : activeTab === 'services' ? servicesLoading : false;

  const resultCount =
    activeTab === 'jobs' ? (jobs ?? []).length
    : activeTab === 'services' ? (services ?? []).length
    : activeTab === 'companies' ? filteredCompanies.length
    : filteredProfessionals.length;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Search header */}
      <View style={styles.searchHeader}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Go back" accessibilityRole="button">
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={styles.searchInputWrap}>
          <Search size={18} color="#94A3B8" strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search jobs, services, companies..."
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoFocus
            returnKeyType="search"
            accessibilityLabel="Search input"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
              <X size={18} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
        {activeTab === 'jobs' ? (
          <Pressable onPress={() => setShowFilters((v) => !v)} hitSlop={8} accessibilityLabel="Toggle filters">
            <SlidersHorizontal size={22} color={showFilters ? '#2563EB' : '#475569'} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => { setActiveTab(tab.id); setShowFilters(false); }}
            style={[styles.tab, activeTab === tab.id && styles.tabActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: activeTab === tab.id }}
            accessibilityLabel={`${tab.label} tab`}
          >
            <tab.icon size={14} color={activeTab === tab.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
            <Text variant="label" weight="medium" className={activeTab === tab.id ? 'text-primary-600' : 'text-neutral-500'}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Job filters */}
      {showFilters && activeTab === 'jobs' ? (
        <View style={styles.filtersRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 20 }}>
            {jobFilterOptions.map((f) => {
              const isActive = activeFilters.includes(f);
              return (
                <Pressable
                  key={f}
                  onPress={() => toggleFilter(f)}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ checked: isActive }}
                  accessibilityLabel={`Filter: ${f}`}
                >
                  <Text variant="caption" weight="medium" className={isActive ? 'text-primary-600' : 'text-neutral-700'}>{f}</Text>
                  {isActive ? <X size={11} color="#2563EB" strokeWidth={2.5} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Result count */}
      {query ? (
        <View style={styles.resultCount}>
          <Text variant="caption" className="text-neutral-500">
            {isLoading ? 'Searching...' : `${resultCount} result${resultCount !== 1 ? 's' : ''} for "${query}"`}
          </Text>
        </View>
      ) : null}

      {/* Results */}
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text variant="body" className="text-neutral-400 mt-3">Searching...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.results} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Jobs */}
          {activeTab === 'jobs' ? (
            (jobs ?? []).length > 0 ? (
              (jobs ?? []).map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  company={job.company ?? undefined}
                  onPress={() => router.push(`/job/${job.id}`)}
                  onBookmark={() => isGuest ? showGuestModal({ title: 'Sign in to Save Jobs', message: 'Bookmark jobs and track your applications.', action: 'save' }) : undefined}
                  isGuest={isGuest}
                />
              ))
            ) : (
              <EmptyState
                icon={<Briefcase size={48} color="#2563EB" strokeWidth={1.5} />}
                title={query ? 'No jobs found' : 'Search for jobs'}
                description={query ? `No results for "${query}". Try different keywords.` : 'Type above to search open positions.'}
              />
            )
          ) : null}

          {/* Services */}
          {activeTab === 'services' ? (
            (services ?? []).length > 0 ? (
              (services ?? []).map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  provider={service.provider ?? undefined}
                  onPress={() => router.push(`/service/${service.id}`)}
                />
              ))
            ) : (
              <EmptyState
                icon={<Wrench size={48} color="#14B8A6" strokeWidth={1.5} />}
                title={query ? 'No services found' : 'Search for services'}
                description={query ? `No results for "${query}". Try different keywords.` : 'Type above to find skilled professionals.'}
              />
            )
          ) : null}

          {/* Companies */}
          {activeTab === 'companies' ? (
            filteredCompanies.length > 0 ? (
              filteredCompanies.map((company) => (
                <Pressable
                  key={company.id}
                  onPress={() => router.push(`/company/${company.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${company.name} company profile`}
                >
                  <Card className="mb-3">
                    <View style={styles.rowItem}>
                      <Avatar name={company.name} uri={company.logo_url} size={48} />
                      <View style={styles.rowInfo}>
                        <View style={styles.rowTitleRow}>
                          <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{company.name}</Text>
                          {company.verification_status === 'verified' ? (
                            <ShieldCheck size={14} color="#2563EB" strokeWidth={2} />
                          ) : null}
                        </View>
                        {company.industry ? (
                          <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{company.industry}</Text>
                        ) : null}
                        {company.location ? (
                          <View style={styles.locationRow}>
                            <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                            <Text variant="caption" className="text-neutral-400 ml-1" numberOfLines={1}>{company.location}</Text>
                          </View>
                        ) : null}
                      </View>
                      {company.employee_count ? (
                        <Badge variant="neutral">{company.employee_count}+</Badge>
                      ) : null}
                    </View>
                  </Card>
                </Pressable>
              ))
            ) : (
              <EmptyState
                icon={<Building2 size={48} color="#F59E0B" strokeWidth={1.5} />}
                title={query ? 'No companies found' : 'Search for companies'}
                description={query ? `No results for "${query}".` : 'Type above to find companies hiring near you.'}
              />
            )
          ) : null}

          {/* Professionals */}
          {activeTab === 'professionals' ? (
            filteredProfessionals.length > 0 ? (
              filteredProfessionals.map((person) => (
                <Pressable
                  key={person.id}
                  onPress={() => router.push(`/profile/${person.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${person.full_name}'s profile`}
                >
                  <Card className="mb-3">
                    <View style={styles.rowItem}>
                      <Avatar name={person.full_name} uri={person.avatar_url} size={48} />
                      <View style={styles.rowInfo}>
                        <View style={styles.rowTitleRow}>
                          <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{person.full_name}</Text>
                          {person.verification_status === 'verified' ? (
                            <ShieldCheck size={14} color="#2563EB" strokeWidth={2} />
                          ) : null}
                        </View>
                        {person.professional_title ? (
                          <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{person.professional_title}</Text>
                        ) : null}
                        {person.location ? (
                          <View style={styles.locationRow}>
                            <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                            <Text variant="caption" className="text-neutral-400 ml-1" numberOfLines={1}>{person.location}</Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.ratingWrap}>
                        <Star size={11} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                        <Text variant="caption" weight="semiBold" className="text-neutral-700 ml-1">{person.rating.toFixed(1)}</Text>
                      </View>
                    </View>
                  </Card>
                </Pressable>
              ))
            ) : (
              <EmptyState
                icon={<User size={48} color="#8B5CF6" strokeWidth={1.5} />}
                title={query ? 'No professionals found' : 'Search for professionals'}
                description={query ? `No results for "${query}".` : 'Type above to find skilled professionals near you.'}
              />
            )
          ) : null}

        </ScrollView>
      )}

      <GuestSignInModal
        visible={visible}
        onClose={hideGuestModal}
        title={options.title}
        message={options.message}
        action={options.action}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  searchHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: '#fff' },
  searchInputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F5F9', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#0F172A' },
  tabsRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  filtersRow: { paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: 'transparent' },
  filterChipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  resultCount: { paddingHorizontal: 20, paddingVertical: 6 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  results: { padding: 16, paddingBottom: 40 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowInfo: { flex: 1 },
  rowTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: '#FFFBEB' },
});
