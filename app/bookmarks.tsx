import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Platform, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { JobCard } from '@/src/components/cards/JobCard';
import { Heart, Building2, ChevronRight, AlertCircle, MapPin, Trash2 } from 'lucide-react-native';
import { useBookmarkedJobs, useBookmarkedCompanies, useToggleBookmark } from '@/src/hooks/useJobSeeker';

const TABS = ['Jobs', 'Companies'] as const;
type Tab = typeof TABS[number];

export default function BookmarksScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('Jobs');
  const [refreshing, setRefreshing] = useState(false);
  const { data: bookmarkedJobs,      isLoading: jobsLoading,      error: jobsError,      refetch: refetchJobs      } = useBookmarkedJobs();
  const { data: bookmarkedCompanies, isLoading: companiesLoading, error: companiesError, refetch: refetchCompanies } = useBookmarkedCompanies();
  const toggleBookmark = useToggleBookmark();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await (activeTab === 'Jobs' ? refetchJobs() : refetchCompanies());
    setRefreshing(false);
  }, [activeTab, refetchJobs, refetchCompanies]);

  const isLoading = activeTab === 'Jobs' ? jobsLoading : companiesLoading;
  const error     = activeTab === 'Jobs' ? jobsError   : companiesError;

  return (
    <View style={s.root}>
      <Header title="Saved Items" subtitle="Your bookmarked jobs & companies" showActions />

      {/* Tabs */}
      <View style={s.tabBar}>
        {TABS.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[s.tab, activeTab === tab && s.tabActive]}>
            {tab === 'Jobs'
              ? <Heart size={15} color={activeTab === tab ? '#2563EB' : '#94A3B8'} strokeWidth={2} fill={activeTab === tab ? '#2563EB' : 'none'} />
              : <Building2 size={15} color={activeTab === tab ? '#2563EB' : '#94A3B8'} strokeWidth={2} />}
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      {error ? (
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your saved items." />
      ) : isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12 }}><ListSkeleton count={3} /></ScrollView>
      ) : activeTab === 'Jobs' ? (
        bookmarkedJobs && bookmarkedJobs.length > 0 ? (
          <ScrollView
            contentContainerStyle={s.list}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
          >
            <Text style={s.sectionCount}>{bookmarkedJobs.length} saved job{bookmarkedJobs.length !== 1 ? 's' : ''}</Text>
            {bookmarkedJobs.map((job) => (
              <View key={job.id} style={s.jobWrap}>
                <JobCard job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
                <Pressable
                  onPress={() => toggleBookmark.mutate({ targetId: job.id, targetType: 'job', isBookmarked: true })}
                  style={s.removeBtn}
                  hitSlop={8}
                >
                  <Trash2 size={14} color="#EF4444" strokeWidth={2} />
                  <Text style={s.removeText}>Remove</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : (
          <EmptyState icon={<Heart size={56} color="#F59E0B" strokeWidth={1.5} />} title="No saved jobs" description="Tap the bookmark icon on any job to save it here." />
        )
      ) : (
        bookmarkedCompanies && bookmarkedCompanies.length > 0 ? (
          <ScrollView
            contentContainerStyle={s.list}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
          >
            <Text style={s.sectionCount}>{bookmarkedCompanies.length} saved compan{bookmarkedCompanies.length !== 1 ? 'ies' : 'y'}</Text>
            {bookmarkedCompanies.map((company) => (
              <Pressable key={company.id} style={({ pressed }) => [s.companyCard, pressed && s.cardPressed]} onPress={() => router.push(`/company/${company.id}`)}>
                <Avatar name={company.name} uri={company.logo_url} size={50} />
                <View style={s.companyInfo}>
                  <Text style={s.companyName}>{company.name}</Text>
                  {company.industry ? <Text style={s.companyIndustry}>{company.industry}</Text> : null}
                  {company.location ? (
                    <View style={s.locationRow}>
                      <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                      <Text style={s.locationText}>{company.location}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={s.companyRight}>
                  <Pressable onPress={() => toggleBookmark.mutate({ targetId: company.id, targetType: 'company', isBookmarked: true })} hitSlop={8} style={s.removeIconBtn}>
                    <Trash2 size={15} color="#EF4444" strokeWidth={2} />
                  </Pressable>
                  <ChevronRight size={17} color="#CBD5E1" strokeWidth={2} />
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <EmptyState icon={<Building2 size={56} color="#2563EB" strokeWidth={1.5} />} title="No saved companies" description="Bookmark companies you're interested in." />
        )
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },

  tabBar: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tab:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: '#F8FAFC', gap: 6 },
  tabActive: { backgroundColor: '#EFF6FF' },
  tabText:   { fontSize: 14, fontWeight: '500', color: '#64748B' },
  tabTextActive: { color: '#2563EB', fontWeight: '700' },

  sectionCount: { fontSize: 12, color: '#94A3B8', fontWeight: '500', marginBottom: 10 },

  jobWrap: { marginBottom: 4 },
  removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-end', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: '#FEF2F2', marginBottom: 8 },
  removeText: { fontSize: 12, fontWeight: '600', color: '#EF4444' },

  companyCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 16, padding: 14, marginBottom: 10, gap: 12,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6 }, android: { elevation: 2 } }),
  },
  cardPressed:    { opacity: 0.95 },
  companyInfo:    { flex: 1 },
  companyName:    { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  companyIndustry:{ fontSize: 12, color: '#64748B', marginTop: 2 },
  locationRow:    { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  locationText:   { fontSize: 11, color: '#94A3B8' },
  companyRight:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  removeIconBtn:  { padding: 6, borderRadius: 8, backgroundColor: '#FEF2F2' },
});
