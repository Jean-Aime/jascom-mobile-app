import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, RefreshControl, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { JobCard } from '@/src/components/cards/JobCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { Search, Briefcase, X, TrendingUp, Clock, LogIn } from 'lucide-react-native';
import { useJobs } from '@/src/hooks/useJobSeeker';
import { useAuthStore } from '@/src/store/authStore';

const { width: W } = Dimensions.get('window');

const filterTabs = ['All', 'Full-time', 'Remote', 'Nearby'] as const;
type FilterTab = typeof filterTabs[number];

export default function JobsScreen() {
  const [activeFilter, setActiveFilter]   = useState<FilterTab>('All');
  const [searchQuery, setSearchQuery]     = useState('');
  const [showSearch, setShowSearch]       = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [refreshing, setRefreshing]       = useState(false);
  const isGuest  = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);

  const { data: jobs, isLoading, refetch } = useJobs({
    search:   searchQuery || undefined,
    isRemote: activeFilter === 'Remote'    ? true        : undefined,
    jobType:  activeFilter === 'Full-time' ? 'full_time' : undefined,
  });

  const filtered = (jobs ?? []).filter((j) => {
    if (activeFilter === 'Nearby' && !j.location) return false;
    return true;
  });

  const recommendedJobs = filtered.slice(0, 3);
  const latestJobs      = filtered.slice().reverse();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={styles.root}>
      <Header
        title="Jobs"
        subtitle="Find your next role"
        showActions
        onSearchPress={() => { setShowSearch((v) => !v); if (showSearch) setSearchQuery(''); }}
      />
      <GuestBanner />

      {/* Search bar */}
      {showSearch ? (
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={18} color="#2563EB" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search jobs, companies..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoFocus
              returnKeyType="search"
              accessibilityLabel="Search jobs"
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
                <X size={16} color="#94A3B8" strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Filter chips */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {filterTabs.map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setActiveFilter(tab)}
              style={[styles.chip, activeFilter === tab && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: activeFilter === tab }}
              accessibilityLabel={`Filter: ${tab}`}
            >
              <Text style={[styles.chipText, activeFilter === tab && styles.chipTextActive]}>{tab}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {isLoading ? (
        <ScrollView contentContainerStyle={styles.skeletonPad}>
          <ListSkeleton count={4} />
        </ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          {/* Guest CTA strip */}
          {isGuest ? (
            <Pressable
              style={styles.guestStrip}
              onPress={() => { exitGuest(); router.replace('/sign-in'); }}
              accessibilityRole="button"
              accessibilityLabel="Sign in to apply for jobs"
            >
              <LogIn size={15} color="#2563EB" strokeWidth={2.5} />
              <Text style={styles.guestStripText}>Sign in to apply, save jobs & get matched</Text>
              <Text style={styles.guestStripCta}>Sign In →</Text>
            </Pressable>
          ) : null}

          {/* Recommended */}
          {recommendedJobs.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIconWrap}>
                  <TrendingUp size={16} color="#2563EB" strokeWidth={2} />
                </View>
                <Text style={styles.sectionTitle}>Recommended</Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                {recommendedJobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    company={job.company ?? undefined}
                    variant="horizontal"
                    onPress={() => router.push(`/job/${job.id}`)}
                    onBookmark={() => setShowGuestModal(true)}
                    isGuest={isGuest}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Latest */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconWrap, { backgroundColor: '#F0FDFA' }]}>
                <Clock size={16} color="#14B8A6" strokeWidth={2} />
              </View>
              <Text style={styles.sectionTitle}>Latest Jobs</Text>
              <Text style={styles.sectionCount}>{latestJobs.length} open</Text>
            </View>
            <View style={styles.listPad}>
              {latestJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  company={job.company ?? undefined}
                  onPress={() => router.push(`/job/${job.id}`)}
                  onBookmark={() => setShowGuestModal(true)}
                  isGuest={isGuest}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.emptyScroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          <EmptyState
            icon={<Briefcase size={44} color="#2563EB" strokeWidth={1.5} />}
            title={searchQuery ? 'No jobs found' : 'No jobs available'}
            description={
              searchQuery
                ? `No results for "${searchQuery}". Try different keywords.`
                : activeFilter !== 'All'
                ? `No ${activeFilter.toLowerCase()} jobs right now. Try a different filter.`
                : 'Check back soon — new jobs are posted daily.'
            }
            action={
              isGuest ? (
                <Pressable
                  style={styles.emptyBtn}
                  onPress={() => { exitGuest(); router.replace('/sign-up'); }}
                  accessibilityRole="button"
                >
                  <Text style={styles.emptyBtnText}>Create Account to Get Matched</Text>
                </Pressable>
              ) : undefined
            }
          />
        </ScrollView>
      )}

      <GuestSignInModal
        visible={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Sign in to Save Jobs"
        message="Create an account to bookmark jobs and track your applications."
        action="save"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  searchRow: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 9, gap: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#0F172A' },

  filterBar: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterScroll: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: 'transparent' },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#2563EB' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipTextActive: { color: '#2563EB' },

  skeletonPad: { paddingHorizontal: 16, paddingTop: 16 },
  scrollContent: { paddingBottom: 48 },
  emptyScroll: { flexGrow: 1 },

  guestStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginTop: 14, marginBottom: 4,
    backgroundColor: '#EFF6FF', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 11,
    borderWidth: 1, borderColor: '#BFDBFE',
  },
  guestStripText: { flex: 1, fontSize: 12, color: '#1E40AF', fontWeight: '500' },
  guestStripCta:  { fontSize: 12, fontWeight: '700', color: '#2563EB' },

  section: { marginTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  sectionIconWrap: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1, letterSpacing: -0.2 },
  sectionCount: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  hScroll: { paddingHorizontal: 16, gap: 12 },
  listPad: { paddingHorizontal: 16 },

  emptyBtn: { backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center', width: '100%' },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
