import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { JobCard } from '@/src/components/cards/JobCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { Clock, Eye, Briefcase, Heart, AlertCircle } from 'lucide-react-native';
import { useRecentlyViewedJobs, useMyApplications, useBookmarkedJobs } from '@/src/hooks/useJobSeeker';

export default function ActivityScreen() {
  const { data: recentJobs, isLoading: recentLoading, error: recentError } = useRecentlyViewedJobs();
  const { data: applications, isLoading: appsLoading, error: appsError } = useMyApplications();
  const { data: savedJobs, isLoading: savedLoading, error: savedError } = useBookmarkedJobs();

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Activity" subtitle="Your recent activity" showActions />

      {recentError || appsError || savedError ? (
        <EmptyState
          icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your activity. Try again later."
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {/* Recently Viewed */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}><Eye size={18} color="#2563EB" strokeWidth={2} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900">Recently Viewed</Text>
            </View>
            {recentLoading ? (
              <View style={{ paddingHorizontal: 20 }}><ListSkeleton count={2} /></View>
            ) : recentJobs && recentJobs.length > 0 ? (
              <View style={{ paddingHorizontal: 20 }}>
                {recentJobs.slice(0, 5).map((job) => (
                  <JobCard key={job.id} job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
                ))}
              </View>
            ) : (
              <Text variant="body" className="text-neutral-400 px-5">No recently viewed jobs.</Text>
            )}
          </View>

          {/* Applied Jobs */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}><Briefcase size={18} color="#14B8A6" strokeWidth={2} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900">Applied Jobs</Text>
            </View>
            {appsLoading ? (
              <View style={{ paddingHorizontal: 20 }}><ListSkeleton count={2} /></View>
            ) : applications && applications.length > 0 ? (
              <View style={{ paddingHorizontal: 20 }}>
                {applications.slice(0, 5).map((app) => {
                  const job = app.job;
                  const company = job?.company;
                  return (
                    <Pressable key={app.id} onPress={() => job ? router.push(`/job/${job.id}`) : undefined}>
                      <Card className="mb-3">
                        <View style={styles.appRow}>
                          <Avatar name={company?.name ?? 'Company'} uri={company?.logo_url} size={40} />
                          <View style={{ flex: 1, marginLeft: 12 }}>
                            <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{job?.title ?? 'Unknown'}</Text>
                            <Text variant="caption" className="text-neutral-500">{company?.name}</Text>
                          </View>
                          <Badge variant="primary">{app.status}</Badge>
                        </View>
                      </Card>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text variant="body" className="text-neutral-400 px-5">No applications yet.</Text>
            )}
          </View>

          {/* Saved Jobs */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}><Heart size={18} color="#F59E0B" strokeWidth={2} /></View>
              <Text variant="h4" weight="bold" className="text-neutral-900">Saved Jobs</Text>
            </View>
            {savedLoading ? (
              <View style={{ paddingHorizontal: 20 }}><ListSkeleton count={2} /></View>
            ) : savedJobs && savedJobs.length > 0 ? (
              <View style={{ paddingHorizontal: 20 }}>
                {savedJobs.slice(0, 5).map((job) => (
                  <JobCard key={job.id} job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
                ))}
              </View>
            ) : (
              <Text variant="body" className="text-neutral-400 px-5">No saved jobs yet.</Text>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginBottom: 12 },
  sectionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  appRow: { flexDirection: 'row', alignItems: 'center' },
});
