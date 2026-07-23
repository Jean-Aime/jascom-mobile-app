import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { JobCard } from '@/src/components/cards/JobCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Search, Briefcase, X, TrendingUp, Clock } from 'lucide-react-native';
import { useJobs } from '@/src/hooks/useJobSeeker';

const filterTabs = ['All', 'Full-time', 'Remote', 'Nearby'] as const;
type FilterTab = typeof filterTabs[number];

export default function JobsScreen() {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const { data: jobs, isLoading } = useJobs({
    search: searchQuery || undefined,
    isRemote: activeFilter === 'Remote' ? true : undefined,
    jobType: activeFilter === 'Full-time' ? 'full_time' : undefined,
  });

  const filtered = (jobs ?? []).filter((j) => {
    if (activeFilter === 'Nearby' && !j.location) return false;
    return true;
  });

  const recommendedJobs = filtered.slice(0, 3);
  const latestJobs = filtered.slice().reverse();

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Jobs" subtitle="Find your next role" showActions onSearchPress={() => setShowSearch(!showSearch)} />

      {/* Search bar */}
      {showSearch ? (
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={18} color="#94A3B8" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search jobs..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <X size={18} color="#94A3B8" strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          {filterTabs.map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setActiveFilter(tab)}
              style={[styles.filterTab, activeFilter === tab && styles.filterTabActive]}
            >
              <Text variant="label" weight="medium" className={activeFilter === tab ? 'text-primary-600' : 'text-neutral-500'}>
                {tab}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <ListSkeleton count={3} />
        </ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {/* Recommended Jobs */}
          {recommendedJobs.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}><TrendingUp size={18} color="#2563EB" strokeWidth={2} /></View>
                <Text variant="h4" weight="bold" className="text-neutral-900">Recommended</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                {recommendedJobs.map((job) => (
                  <JobCard key={job.id} job={job} company={job.company ?? undefined} variant="horizontal" onPress={() => router.push(`/job/${job.id}`)} />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Latest Jobs */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}><Clock size={18} color="#14B8A6" strokeWidth={2} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900">Latest Jobs</Text>
            </View>
            <View style={{ paddingHorizontal: 20 }}>
              {latestJobs.map((job) => (
                <JobCard key={job.id} job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Briefcase size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No jobs found"
          description="Try adjusting your filters or search to see more opportunities."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { paddingHorizontal: 20, paddingVertical: 8 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 16, color: '#0F172A' },
  filterRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterTabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  section: { marginTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginBottom: 12 },
  sectionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
});
