import { useEffect, useRef, useCallback, useState } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable,
  Animated, Dimensions, RefreshControl, useColorScheme,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { JobCard } from '@/src/components/cards/JobCard';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { rw, rh, rf, hp, col2, gap, iconSz, isSmallPhone, isTablet } from '@/src/utils/responsive';
import {
  Briefcase, Bell, Search, ChevronRight,
  BookOpen, Star, TrendingUp,
  AlertCircle, Shield,
  FileText, Award, Target, ArrowRight,
  Sparkles, Upload, WifiOff,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useMyApplications, useBookmarkedJobs } from '@/src/hooks/useJobSeeker';
import { useProfileStrength, useProfileCompletion, usePersonalizedJobs } from '@/src/hooks/useJobSeekerV2';
import { useQueryClient } from '@tanstack/react-query';

const { width: W } = Dimensions.get('window');
// W is kept for the horizontal job card scroll snap interval

const VERIFICATION_BADGES = [
  { level: 0, label: 'Unverified',          color: '#94A3B8', bg: '#F1F5F9' },
  { level: 1, label: 'Registered',           color: '#2563EB', bg: '#EFF6FF' },
  { level: 2, label: 'Profile Complete',     color: '#16A34A', bg: '#F0FDF4' },
  { level: 3, label: 'Verified Professional',color: '#7C3AED', bg: '#F5F3FF' },
  { level: 4, label: 'Premium Professional', color: '#D97706', bg: '#FFFBEB' },
];

export default function JobSeekerDashboard() {
  const insets      = useSafeAreaInsets();
  const scheme      = useColorScheme();
  const isDark      = scheme === 'dark';
  const profile     = useAuthStore((s) => s.profile);
  const queryClient = useQueryClient();

  const {
    data: jobs,
    isLoading: jobsLoading,
    isError: jobsError,
    refetch: refetchJobs,
  } = usePersonalizedJobs(6);

  const {
    data: applications,
    isLoading: appsLoading,
    refetch: refetchApps,
  } = useMyApplications();

  const {
    data: strength,
    isLoading: strengthLoading,
    refetch: refetchStrength,
  } = useProfileStrength();

  const { data: completion } = useProfileCompletion();
  const { data: savedJobs }  = useBookmarkedJobs();

  const isLoading = jobsLoading || appsLoading || strengthLoading;

  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([
      refetchJobs(),
      refetchApps(),
      refetchStrength(),
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] }),
      queryClient.invalidateQueries({ queryKey: ['bookmarked-jobs'] }),
    ]);
    setIsRefreshing(false);
  }, [refetchJobs, refetchApps, refetchStrength, queryClient]);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim     = useRef(new Animated.Value(0)).current;

  const score = strength?.score ?? profile?.profile_strength ?? 0;
  const level = profile?.verification_level ?? 0;
  const badge = VERIFICATION_BADGES[Math.min(level, 4)];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(progressAnim, {
        toValue: score / 100,
        duration: 1200,
        delay: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, [score]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const progressColor = score < 40 ? '#EF4444' : score < 70 ? '#F59E0B' : score < 90 ? '#3B82F6' : '#22C55E';

  const firstName    = profile?.first_name || profile?.full_name?.split(' ')[0] || 'there';
  const canApply     = strength?.canApply ?? false;
  const missing      = strength?.missing?.filter((r) => !r.completed) ?? [];
  const completionPct = completion ?? profile?.profile_completion ?? 0;
  const savedCount   = savedJobs?.length ?? 0;
  const recentApps   = (applications ?? []).slice(0, 3);

  const bg      = isDark ? '#0F172A' : '#F8FAFC';
  const cardBg  = isDark ? '#1E293B' : '#fff';
  const textPrimary   = isDark ? '#F1F5F9' : '#0F172A';
  const textSecondary = isDark ? '#94A3B8' : '#64748B';
  const borderColor   = isDark ? '#334155' : '#E2E8F0';

  return (
    <View style={[styles.root, { paddingTop: insets.top, backgroundColor: bg }]}>

      {/* Header */}
      <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: borderColor }]}>
        <View style={styles.headerLeft}>
          <Avatar name={profile?.full_name ?? 'U'} uri={profile?.avatar_url} size={40} />
          <View>
            <Text style={[styles.greeting, { color: textPrimary }]}>{greeting}, {firstName} 👋</Text>
            <View style={[styles.levelBadge, { backgroundColor: badge.bg }]}>
              <Shield size={10} color={badge.color} strokeWidth={2.5} />
              <Text style={[styles.levelText, { color: badge.color }]}>{badge.label}</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: isDark ? '#334155' : '#F8FAFC', borderColor }]}
            onPress={() => router.push('/search')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Search jobs"
          >
            <Search size={20} color={isDark ? '#CBD5E1' : '#334155'} strokeWidth={2} />
          </Pressable>
          <Pressable
            style={[styles.iconBtn, { backgroundColor: isDark ? '#334155' : '#F8FAFC', borderColor }]}
            onPress={() => router.push('/notifications')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={isDark ? '#CBD5E1' : '#334155'} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: 48 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#2563EB"
            colors={['#2563EB']}
          />
        }
      >
        {/* ── ERROR STATE ── */}
        {jobsError && !isLoading && (
          <View style={styles.errorState}>
            <WifiOff size={32} color="#94A3B8" strokeWidth={1.5} />
            <Text style={[styles.errorTitle, { color: textPrimary }]}>Could not load data</Text>
            <Text style={[styles.errorSub, { color: textSecondary }]}>Pull down to try again</Text>
          </View>
        )}

        {/* ── SKELETON LOADING ── */}
        {isLoading ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 16 }}>
            <DashboardSkeleton isDark={isDark} />
          </View>
        ) : (
        <Animated.View style={{ opacity: fadeAnim }}>

          {/* ── PROFILE STRENGTH CARD ── */}
          <View style={styles.section}>
            <Pressable
              style={styles.strengthCard}
              onPress={() => router.push('/job-seeker/profile-wizard')}
              accessibilityRole="button"
              accessibilityLabel="Complete your profile"
            >
              {/* Card header */}
              <View style={styles.strengthHeader}>
                <View style={styles.strengthTitleRow}>
                  <View style={styles.strengthIconWrap}>
                    <Sparkles size={16} color="#2563EB" strokeWidth={2} />
                  </View>
                  <View>
                    <Text style={styles.strengthTitle}>Profile Strength</Text>
                    <Text style={styles.strengthSub}>
                      {score < 40
                        ? 'Complete your profile to get noticed'
                        : score < 70
                        ? 'Good start — keep going!'
                        : score < 90
                        ? 'Almost there — great profile!'
                        : 'Excellent profile!'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.scoreCircle, { borderColor: progressColor }]}>
                  <Text style={[styles.scoreText, { color: progressColor }]}>{score}%</Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={styles.progressTrack}>
                <Animated.View
                  style={[styles.progressFill, { width: progressWidth, backgroundColor: progressColor }]}
                />
              </View>

              {/* Missing items */}
              {missing.length > 0 && (
                <View style={styles.missingWrap}>
                  <Text style={styles.missingTitle}>Complete to unlock all features:</Text>
                  {missing.slice(0, 3).map((item) => (
                    <View key={item.key} style={styles.missingRow}>
                      <AlertCircle size={13} color="#F59E0B" strokeWidth={2} />
                      <Text style={styles.missingText}>{item.label}</Text>
                    </View>
                  ))}
                  {missing.length > 3 && (
                    <Text style={styles.missingMore}>+{missing.length - 3} more items</Text>
                  )}
                </View>
              )}

              {/* CTA */}
              <View style={styles.strengthCta}>
                <Text style={styles.strengthCtaText}>
                  {canApply ? 'View full profile' : 'Complete profile to apply for jobs'}
                </Text>
                <ArrowRight size={16} color="#2563EB" strokeWidth={2.5} />
              </View>
            </Pressable>
          </View>

          {/* ── APPLY READINESS BANNER ── */}
          {!canApply && (
            <View style={styles.section}>
              <Pressable
                style={styles.readinessBanner}
                onPress={() => router.push('/job-seeker/apply-check')}
              >
                <View style={styles.readinessLeft}>
                  <Target size={20} color="#D97706" strokeWidth={2} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.readinessTitle}>Not ready to apply yet</Text>
                    <Text style={styles.readinessSub}>See what's missing to start applying</Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#D97706" strokeWidth={2} />
              </Pressable>
            </View>
          )}

          {/* ── QUICK ACTIONS ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>Quick Actions</Text>
            <View style={styles.quickGrid}>
              {[
                {
                  icon: FileText, label: 'My Applications',
                  count: applications?.length ?? 0,
                  color: '#2563EB', bg: '#EFF6FF',
                  route: '/applications',
                },
                {
                  icon: Briefcase, label: 'Browse Jobs',
                  color: '#0D9488', bg: '#F0FDFA',
                  route: '/(tabs)/jobs',
                },
                {
                  icon: BookOpen, label: 'Complete Profile',
                  color: '#7C3AED', bg: '#F5F3FF',
                  route: '/job-seeker/profile-wizard',
                },
                {
                  icon: Award, label: 'Verification',
                  color: '#D97706', bg: '#FFFBEB',
                  route: '/job-seeker/apply-check',
                },
              ].map((action) => (
                <Pressable
                  key={action.label}
                  style={[styles.quickCard, { backgroundColor: action.bg }]}
                  onPress={() => router.push(action.route as any)}
                  accessibilityRole="button"
                >
                  <View style={[styles.quickIconWrap, { backgroundColor: action.color + '20' }]}>
                    <action.icon size={22} color={action.color} strokeWidth={2} />
                  </View>
                  <Text style={[styles.quickLabel, { color: action.color }]}>{action.label}</Text>
                  {action.count !== undefined && action.count > 0 && (
                    <View style={[styles.quickBadge, { backgroundColor: action.color }]}>
                      <Text style={styles.quickBadgeText}>{action.count}</Text>
                    </View>
                  )}
                </Pressable>
              ))}
            </View>
          </View>

          {/* ── STATS ROW ── */}
          <View style={styles.section}>
            <View style={styles.statsRow}>
              {[
                { label: 'Applications', value: String(applications?.length ?? 0), icon: FileText,  color: '#2563EB', onPress: () => router.push('/applications') },
                { label: 'Saved Jobs',   value: String(savedCount),                icon: Star,      color: '#D97706', onPress: () => router.push('/bookmarks') },
                { label: 'Completion',   value: `${completionPct}%`,              icon: TrendingUp, color: '#0D9488', onPress: () => router.push('/job-seeker/profile-wizard') },
              ].map((stat) => (
                <Pressable
                  key={stat.label}
                  style={[styles.statCard, { backgroundColor: cardBg, borderColor }]}
                  onPress={stat.onPress}
                  accessibilityRole="button"
                  accessibilityLabel={`${stat.label}: ${stat.value}`}
                >
                  <stat.icon size={18} color={stat.color} strokeWidth={2} />
                  <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
                  <Text style={[styles.statLabel, { color: textSecondary }]}>{stat.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* ── CV UPLOAD SHORTCUT (only when cv_url is missing) ── */}
          {!profile?.cv_url && (
            <View style={styles.section}>
              <Pressable
                style={styles.cvBanner}
                onPress={() => router.push('/job-seeker/profile-wizard')}
                accessibilityRole="button"
                accessibilityLabel="Upload your CV"
              >
                <View style={styles.cvBannerLeft}>
                  <View style={styles.cvIconWrap}>
                    <Upload size={18} color="#7C3AED" strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cvBannerTitle}>Upload your CV</Text>
                    <Text style={styles.cvBannerSub}>Required before you can apply for jobs</Text>
                  </View>
                </View>
                <ArrowRight size={16} color="#7C3AED" strokeWidth={2.5} />
              </Pressable>
            </View>
          )}

          {/* ── RECENT APPLICATIONS ── */}
          {recentApps.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>Recent Applications</Text>
                <Pressable
                  style={styles.seeAllBtn}
                  onPress={() => router.push('/applications')}
                  accessibilityRole="button"
                  accessibilityLabel="See all applications"
                >
                  <Text style={styles.seeAllText}>See all</Text>
                  <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
                </Pressable>
              </View>
              <View style={{ gap: 10 }}>
                {recentApps.map((app) => {
                  const statusColor: Record<string, string> = {
                    submitted:   '#2563EB',
                    reviewed:    '#0D9488',
                    shortlisted: '#7C3AED',
                    interview:   '#D97706',
                    offered:     '#22C55E',
                    rejected:    '#EF4444',
                    withdrawn:   '#94A3B8',
                  };
                  const color = statusColor[app.status] ?? '#94A3B8';
                  return (
                    <Pressable
                      key={app.id}
                      style={[styles.appCard, { backgroundColor: cardBg, borderColor }]}
                      onPress={() => router.push('/applications')}
                      accessibilityRole="button"
                      accessibilityLabel={`Application for ${app.job?.title ?? 'job'}, status: ${app.status}`}
                    >
                      <Avatar
                        name={app.job?.company?.name ?? 'C'}
                        uri={app.job?.company?.logo_url}
                        size={40}
                      />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={[styles.appTitle, { color: textPrimary }]} numberOfLines={1}>
                          {app.job?.title ?? 'Job'}
                        </Text>
                        <Text style={[styles.appCompany, { color: textSecondary }]} numberOfLines={1}>
                          {app.job?.company?.name ?? ''}
                        </Text>
                      </View>
                      <View style={[styles.appStatusBadge, { backgroundColor: color + '18' }]}>
                        <Text style={[styles.appStatusText, { color }]}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── RECOMMENDED JOBS (personalized) ── */}
          <View style={styles.sectionNoH}>
            <View style={[styles.sectionHeader, { paddingHorizontal: 20 }]}>
              <Text style={[styles.sectionTitle, { color: textPrimary }]}>Recommended Jobs</Text>
              <Pressable
                style={styles.seeAllBtn}
                onPress={() => router.push('/(tabs)/jobs')}
                accessibilityRole="button"
                accessibilityLabel="See all jobs"
              >
                <Text style={styles.seeAllText}>See all</Text>
                <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
              </Pressable>
            </View>
            {(jobs ?? []).length === 0 ? (
              <View style={styles.emptyState}>
                <Briefcase size={28} color="#CBD5E1" strokeWidth={1.5} />
                <Text style={[styles.emptyText, { color: textSecondary }]}>No jobs available right now</Text>
                <Pressable onPress={onRefresh} accessibilityRole="button">
                  <Text style={styles.emptyAction}>Refresh</Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hScroll}
                decelerationRate="fast"
                snapToInterval={268}
              >
                {(jobs ?? []).slice(0, 6).map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    company={job.company ?? undefined}
                    variant="horizontal"
                    onPress={() => router.push(`/job/${job.id}`)}
                    onBookmark={() => {}}
                    isGuest={false}
                  />
                ))}
              </ScrollView>
            )}
          </View>

          {/* ── PROFILE COMPLETION WIZARD CTA ── */}
          {score < 100 && (
            <View style={styles.section}>
              <Pressable
                style={styles.wizardCta}
                onPress={() => router.push('/job-seeker/profile-wizard')}
              >
                <View style={styles.wizardCtaBg1} />
                <View style={styles.wizardCtaBg2} />
                <View style={styles.wizardCtaContent}>
                  <Text style={styles.wizardCtaTitle}>
                    {score < 20
                      ? 'Start building your profile'
                      : 'Continue building your profile'}
                  </Text>
                  <Text style={styles.wizardCtaSub}>
                    A complete profile gets 5× more views from employers.
                  </Text>
                  <View style={styles.wizardCtaBtn}>
                    <Text style={styles.wizardCtaBtnText}>Open Profile Wizard</Text>
                    <ArrowRight size={16} color="#1D4ED8" strokeWidth={2.5} />
                  </View>
                </View>
                <View style={styles.wizardCtaIcon}>
                  <Sparkles size={32} color="rgba(255,255,255,0.3)" strokeWidth={1.5} />
                </View>
              </Pressable>
            </View>
          )}

        </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

// ── Skeleton shown while data loads ─────────────────────────────────────────
function DashboardSkeleton({ isDark }: { isDark: boolean }) {
  const bg = isDark ? '#1E293B' : '#fff';
  return (
    <>
      {/* strength card skeleton */}
      <View style={[skStyles.card, { backgroundColor: bg }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <Skeleton width={36} height={36} rounded={10} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width="50%" height={14} />
            <Skeleton width="70%" height={11} />
          </View>
          <Skeleton width={52} height={52} rounded={26} />
        </View>
        <Skeleton width="100%" height={8} rounded={4} />
        <View style={{ gap: 8, marginTop: 14 }}>
          <Skeleton width="80%" height={12} />
          <Skeleton width="65%" height={12} />
        </View>
      </View>
      {/* stats skeleton */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[skStyles.statCard, { backgroundColor: bg }]}>
            <Skeleton width={18} height={18} rounded={4} />
            <Skeleton width={40} height={20} rounded={4} />
            <Skeleton width={50} height={10} rounded={4} />
          </View>
        ))}
      </View>
      {/* job cards skeleton */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[1, 2].map((i) => (
          <View key={i} style={[skStyles.jobCard, { backgroundColor: bg }]}>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <Skeleton width={44} height={44} rounded={22} />
              <View style={{ flex: 1, gap: 6 }}>
                <Skeleton width="70%" height={13} />
                <Skeleton width="50%" height={11} />
              </View>
            </View>
            <Skeleton width={70} height={22} rounded={11} />
            <Skeleton width="90%" height={11} rounded={4} style={{ marginTop: 10 }} />
          </View>
        ))}
      </View>
    </>
  );
}

const skStyles = StyleSheet.create({
  card: {
    borderRadius: 20, padding: 18,
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  statCard: {
    flex: 1, borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 6,
    shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  jobCard: {
    width: 220, borderRadius: 16, padding: 16,
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  greeting:    { fontSize: rf(15, 13, 17), fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  levelBadge:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginTop: 2 },
  levelText:   { fontSize: 10, fontWeight: '700' },
  iconBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E2E8F0',
  },

  scroll: { paddingTop: 8 },
  section:    { paddingHorizontal: hp(), marginBottom: rh(20) },
  sectionNoH: { marginBottom: rh(20) },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(14) },
  sectionTitle:  { fontSize: rf(17, 15, 19), fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  seeAllBtn:     { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText:    { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  hScroll:       { paddingHorizontal: hp(), gap: gap(12) },

  // Strength card
  strengthCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 18,
    borderWidth: 1.5, borderColor: '#BFDBFE',
    shadowColor: '#2563EB', shadowOpacity: 0.08, shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  strengthHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  strengthTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  strengthIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  strengthTitle:    { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  strengthSub:      { fontSize: 12, color: '#64748B', marginTop: 1 },
  scoreCircle: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 3, alignItems: 'center', justifyContent: 'center',
  },
  scoreText: { fontSize: 14, fontWeight: '800' },
  progressTrack: { height: 8, backgroundColor: '#F1F5F9', borderRadius: 4, overflow: 'hidden', marginBottom: 14 },
  progressFill:  { height: '100%', borderRadius: 4 },
  missingWrap:   { gap: 6, marginBottom: 14 },
  missingTitle:  { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 4 },
  missingRow:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  missingText:   { fontSize: 13, color: '#475569' },
  missingMore:   { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  strengthCta:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  strengthCtaText: { fontSize: 13, fontWeight: '600', color: '#2563EB' },

  // Readiness banner
  readinessBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#FFFBEB', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  readinessLeft:  { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  readinessTitle: { fontSize: 14, fontWeight: '700', color: '#92400E' },
  readinessSub:   { fontSize: 12, color: '#B45309', marginTop: 1 },

  // Quick actions
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: gap(12) },
  quickCard: {
    width: col2(gap(12)),
    borderRadius: isTablet ? 20 : 16, padding: isSmallPhone ? 12 : 16,
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
    position: 'relative',
  },
  quickIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  quickLabel:    { fontSize: 13, fontWeight: '700' },
  quickBadge: {
    position: 'absolute', top: 10, right: 10,
    minWidth: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  quickBadgeText: { fontSize: 10, fontWeight: '800', color: '#fff' },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14,
    alignItems: 'center', gap: 4,
    borderWidth: 1, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  statValue: { fontSize: rf(20, 16, 24), fontWeight: '800', letterSpacing: -0.5 },
  statLabel: { fontSize: rf(11, 10, 12), color: '#94A3B8', fontWeight: '500', textAlign: 'center' },

  // Wizard CTA
  wizardCta: {
    borderRadius: 20, backgroundColor: '#1D4ED8', padding: 22,
    overflow: 'hidden', position: 'relative',
    shadowColor: '#1D4ED8', shadowOpacity: 0.3, shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  wizardCtaBg1: {
    position: 'absolute', width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.05)', top: -60, right: -40,
  },
  wizardCtaBg2: {
    position: 'absolute', width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.04)', bottom: -30, left: 20,
  },
  wizardCtaContent: { flex: 1 },
  wizardCtaTitle:   { fontSize: 18, fontWeight: '800', color: '#fff', letterSpacing: -0.3, marginBottom: 6 },
  wizardCtaSub:     { fontSize: 13, color: '#BFDBFE', lineHeight: 19, marginBottom: 16 },
  wizardCtaBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff', borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 9, alignSelf: 'flex-start',
  },
  wizardCtaBtnText: { fontSize: 13, fontWeight: '700', color: '#1D4ED8' },
  wizardCtaIcon: { position: 'absolute', right: 20, top: 20 },

  // Error state
  errorState: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 40, gap: 8,
  },
  errorTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  errorSub:   { fontSize: 13 },

  // CV upload banner
  cvBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#F5F3FF', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#DDD6FE',
  },
  cvBannerLeft:  { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  cvIconWrap:    { width: 36, height: 36, borderRadius: 10, backgroundColor: '#EDE9FE', alignItems: 'center', justifyContent: 'center' },
  cvBannerTitle: { fontSize: 14, fontWeight: '700', color: '#4C1D95' },
  cvBannerSub:   { fontSize: 12, color: '#6D28D9', marginTop: 1 },

  // Recent applications
  appCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 14, padding: 12,
    borderWidth: 1,
    shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
  },
  appTitle:       { fontSize: 14, fontWeight: '600' },
  appCompany:     { fontSize: 12, marginTop: 2 },
  appStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  appStatusText:  { fontSize: 11, fontWeight: '700' },

  // Empty state
  emptyState:  { alignItems: 'center', paddingVertical: 32, gap: 8, paddingHorizontal: 20 },
  emptyText:   { fontSize: 14, textAlign: 'center' },
  emptyAction: { fontSize: 13, fontWeight: '600', color: '#2563EB', marginTop: 4 },
});
