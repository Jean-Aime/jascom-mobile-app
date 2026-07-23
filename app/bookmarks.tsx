import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { JobCard } from '@/src/components/cards/JobCard';
import { Heart, Building2, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useBookmarkedJobs, useBookmarkedCompanies, useToggleBookmark } from '@/src/hooks/useJobSeeker';

const tabs = ['Jobs', 'Companies'] as const;
type Tab = typeof tabs[number];

export default function BookmarksScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('Jobs');
  const { data: bookmarkedJobs, isLoading: jobsLoading, error: jobsError } = useBookmarkedJobs();
  const { data: bookmarkedCompanies, isLoading: companiesLoading, error: companiesError } = useBookmarkedCompanies();
  const toggleBookmark = useToggleBookmark();

  const isLoading = activeTab === 'Jobs' ? jobsLoading : companiesLoading;
  const error = activeTab === 'Jobs' ? jobsError : companiesError;

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Bookmarks" subtitle="Your saved items" showActions />

      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, activeTab === tab && styles.tabActive]}>
            <Text variant="label" weight="medium" className={activeTab === tab ? 'text-primary-600' : 'text-neutral-500'}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      {error ? (
        <EmptyState
          icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your bookmarks. Try again later."
        />
      ) : isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <ListSkeleton count={3} />
        </ScrollView>
      ) : activeTab === 'Jobs' ? (
        bookmarkedJobs && bookmarkedJobs.length > 0 ? (
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
            {bookmarkedJobs.map((job) => (
              <View key={job.id} style={{ position: 'relative' }}>
                <JobCard job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
                <Pressable
                  onPress={() => toggleBookmark.mutate({ targetId: job.id, targetType: 'job', isBookmarked: true })}
                  style={styles.removeBtn}
                  hitSlop={8}
                >
                  <Text variant="caption" className="text-danger-500">Remove</Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        ) : (
          <EmptyState
            icon={<Heart size={56} color="#2563EB" strokeWidth={1.5} />}
            title="No saved jobs"
            description="Tap the bookmark icon on a job to save it for later."
          />
        )
      ) : bookmarkedCompanies && bookmarkedCompanies.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {bookmarkedCompanies.map((company) => (
            <Pressable key={company.id} onPress={() => router.push(`/company/${company.id}`)}>
              <Card className="mb-3">
                <View style={styles.companyRow}>
                  <Avatar name={company.name} uri={company.logo_url} size={48} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900">{company.name}</Text>
                    <Text variant="caption" className="text-neutral-500">{company.industry}</Text>
                    {company.location ? <Text variant="caption" className="text-neutral-400">{company.location}</Text> : null}
                  </View>
                  <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
                </View>
                <Pressable
                  onPress={() => toggleBookmark.mutate({ targetId: company.id, targetType: 'company', isBookmarked: true })}
                  style={styles.removeBtn}
                >
                  <Text variant="caption" className="text-danger-500">Remove</Text>
                </Pressable>
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Building2 size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No saved companies"
          description="Bookmark companies you're interested in to find them quickly."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  companyRow: { flexDirection: 'row', alignItems: 'center' },
  removeBtn: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#FEF2F2' },
});
