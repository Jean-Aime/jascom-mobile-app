import { useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Platform, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { JobCard } from '@/src/components/cards/JobCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Avatar } from '@/src/components/ui/Avatar';
import { Clock, Eye, Briefcase, Heart, AlertCircle, ChevronRight, TrendingUp } from 'lucide-react-native';
import { useRecentlyViewedJobs, useMyApplications, useBookmarkedJobs } from '@/src/hooks/useJobSeeker';

const STATUS_COLORS: Record<string, string> = {
  submitted: '#2563EB', reviewed: '#64748B', shortlisted: '#0F766E',
  interview: '#8B5CF6', offered: '#16A34A', rejected: '#EF4444', withdrawn: '#94A3B8',
};

export default function ActivityScreen() {
  const queryClient = useQueryClient();
  const { data: recentJobs,   isLoading: recentLoading,  error: recentError,  isFetching: recentFetching  } = useRecentlyViewedJobs();
  const { data: applications, isLoading: appsLoading,    error: appsError,    isFetching: appsFetching    } = useMyApplications();
  const { data: savedJobs,    isLoading: savedLoading,   error: savedError,   isFetching: savedFetching   } = useBookmarkedJobs();

  const isFetching = recentFetching || appsFetching || savedFetching;

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['recently-viewed-jobs'] });
    queryClient.invalidateQueries({ queryKey: ['my-applications'] });
    queryClient.invalidateQueries({ queryKey: ['bookmarked-jobs'] });
  }, [queryClient]);

  if (recentError || appsError || savedError) return (
    <View style={s.root}>
      <Header title="Activity" subtitle="Your recent activity" showActions />
      <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your activity." />
    </View>
  );

  const totalActivity = (recentJobs?.length ?? 0) + (applications?.length ?? 0) + (savedJobs?.length ?? 0);

  return (
    <View style={s.root}>
      <Header title="Activity" subtitle="Your recent activity" showActions />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
        }
      >

        {/* Summary strip */}
        <View style={s.summaryRow}>
          <View style={s.summaryItem}>
            <Eye size={18} color="#2563EB" strokeWidth={2} />
            <Text style={s.summaryValue}>{recentJobs?.length ?? 0}</Text>
            <Text style={s.summaryLabel}>Viewed</Text>
          </View>
          <View style={s.summaryDivider} />
          <View style={s.summaryItem}>
            <Briefcase size={18} color="#14B8A6" strokeWidth={2} />
            <Text style={s.summaryValue}>{applications?.length ?? 0}</Text>
            <Text style={s.summaryLabel}>Applied</Text>
          </View>
          <View style={s.summaryDivider} />
          <View style={s.summaryItem}>
            <Heart size={18} color="#F59E0B" strokeWidth={2} />
            <Text style={s.summaryValue}>{savedJobs?.length ?? 0}</Text>
            <Text style={s.summaryLabel}>Saved</Text>
          </View>
        </View>

        {totalActivity === 0 && !recentLoading && !appsLoading && !savedLoading ? (
          <EmptyState icon={<TrendingUp size={56} color="#2563EB" strokeWidth={1.5} />} title="No activity yet" description="Start browsing jobs to see your activity here." />
        ) : null}

        {/* Recently Viewed */}
        <Section
          title="Recently Viewed"
          icon={<Eye size={16} color="#2563EB" strokeWidth={2} />}
          iconBg="#EFF6FF"
          count={recentJobs?.length}
          onSeeAll={recentJobs && recentJobs.length > 5 ? () => router.push('/search') : undefined}
        >
          {recentLoading ? <ListSkeleton count={2} /> : recentJobs && recentJobs.length > 0 ? (
            recentJobs.slice(0, 5).map((job) => (
              <JobCard key={job.id} job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
            ))
          ) : <EmptyRow text="No recently viewed jobs." />}
        </Section>

        {/* Applied Jobs */}
        <Section
          title="Applied Jobs"
          icon={<Briefcase size={16} color="#14B8A6" strokeWidth={2} />}
          iconBg="#F0FDFA"
          count={applications?.length}
          onSeeAll={applications && applications.length > 5 ? () => router.push('/applications') : undefined}
        >
          {appsLoading ? <ListSkeleton count={2} /> : applications && applications.length > 0 ? (
            applications.slice(0, 5).map((app) => {
              const job = app.job;
              const company = job?.company;
              const statusColor = STATUS_COLORS[app.status] ?? '#64748B';
              return (
                <Pressable key={app.id} style={({ pressed }) => [s.appCard, pressed && s.cardPressed]} onPress={() => job ? router.push(`/job/${job.id}`) : undefined}>
                  <Avatar name={company?.name ?? 'Co'} uri={company?.logo_url} size={42} />
                  <View style={s.appInfo}>
                    <Text style={s.appTitle} numberOfLines={1}>{job?.title ?? 'Unknown'}</Text>
                    <Text style={s.appCompany}>{company?.name ?? '—'}</Text>
                  </View>
                  <View style={[s.statusDot, { backgroundColor: statusColor + '20' }]}>
                    <Text style={[s.statusText, { color: statusColor }]}>{app.status.replace(/\b\w/g, c => c.toUpperCase())}</Text>
                  </View>
                  <ChevronRight size={15} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              );
            })
          ) : <EmptyRow text="No applications yet." />}
        </Section>

        {/* Saved Jobs */}
        <Section
          title="Saved Jobs"
          icon={<Heart size={16} color="#F59E0B" strokeWidth={2} />}
          iconBg="#FFFBEB"
          count={savedJobs?.length}
          onSeeAll={savedJobs && savedJobs.length > 5 ? () => router.push('/bookmarks') : undefined}
        >
          {savedLoading ? <ListSkeleton count={2} /> : savedJobs && savedJobs.length > 0 ? (
            savedJobs.slice(0, 5).map((job) => (
              <JobCard key={job.id} job={job} company={job.company ?? undefined} onPress={() => router.push(`/job/${job.id}`)} />
            ))
          ) : <EmptyRow text="No saved jobs yet." />}
        </Section>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

function Section({ title, icon, iconBg, count, onSeeAll, children }: {
  title: string;
  icon: React.ReactNode;
  iconBg: string;
  count?: number;
  onSeeAll?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={s.section}>
      <View style={s.sectionHeader}>
        <View style={[s.sectionIconWrap, { backgroundColor: iconBg }]}>{icon}</View>
        <Text style={s.sectionTitle}>{title}</Text>
        {count !== undefined && count > 0 ? (
          <View style={s.sectionBadge}>
            <Text style={s.sectionBadgeText}>{count}</Text>
          </View>
        ) : null}
        {onSeeAll ? (
          <Pressable onPress={onSeeAll} hitSlop={8} style={s.seeAllBtn}>
            <Text style={s.seeAllText}>See all</Text>
            <ChevronRight size={13} color="#2563EB" strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>
      <View style={s.sectionBody}>{children}</View>
    </View>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <Text style={s.emptyRow}>{text}</Text>;
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F1F5F9' },
  scroll: { paddingBottom: 16 },

  summaryRow: {
    flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 16, marginTop: 16,
    borderRadius: 16, padding: 16, alignItems: 'center',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6 }, android: { elevation: 2 } }),
  },
  summaryItem:    { flex: 1, alignItems: 'center', gap: 4 },
  summaryDivider: { width: 1, height: 40, backgroundColor: '#F1F5F9' },
  summaryValue:   { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  summaryLabel:   { fontSize: 11, color: '#94A3B8', fontWeight: '500' },

  section:       { marginTop: 20, paddingHorizontal: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionIconWrap:{ width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle:  { fontSize: 15, fontWeight: '700', color: '#0F172A', flex: 1 },
  sectionBadge:  { backgroundColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  sectionBadgeText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  seeAllBtn:     { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText:    { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  sectionBody:   {},

  appCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 14, padding: 12, marginBottom: 8, gap: 10,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 }, android: { elevation: 1 } }),
  },
  cardPressed: { opacity: 0.95 },
  appInfo:     { flex: 1 },
  appTitle:    { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  appCompany:  { fontSize: 11, color: '#64748B', marginTop: 2 },
  statusDot:   { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText:  { fontSize: 11, fontWeight: '600' },
  emptyRow:    { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingVertical: 16 },
});
