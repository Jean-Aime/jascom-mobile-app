import { useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, RefreshControl,
  ImageBackground, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Briefcase, FileEdit, FolderClosed, Users, Calendar, UserCheck,
  ShieldCheck, Eye, TrendingUp, Plus, Building2,
  AlertCircle, Clock, Bell, Search,
} from 'lucide-react-native';
import {
  useEmployerDashboard, useRecentApplications, useMyCompany,
} from '@/src/hooks/useEmployer';
import { useAuthStore } from '@/src/store/authStore';
import { rw, rh, hp, col3 } from '@/src/utils/responsive';

const STAT_GAP = rw(8);

const APP_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  applied:    { label: 'Applied',    color: '#2563EB', bg: '#EFF6FF' },
  reviewing:  { label: 'Reviewing',  color: '#F59E0B', bg: '#FFFBEB' },
  shortlisted:{ label: 'Shortlisted',color: '#8B5CF6', bg: '#F5F3FF' },
  interview:  { label: 'Interview',  color: '#14B8A6', bg: '#F0FDFA' },
  offered:    { label: 'Offered',    color: '#22C55E', bg: '#F0FDF4' },
  hired:      { label: 'Hired',      color: '#15803D', bg: '#DCFCE7' },
  rejected:   { label: 'Rejected',   color: '#EF4444', bg: '#FEF2F2' },
  withdrawn:  { label: 'Withdrawn',  color: '#94A3B8', bg: '#F8FAFC' },
};

const QUICK_ACTIONS = [
  { label: 'Post Job',   icon: Plus,      bg: '#EFF6FF', color: '#2563EB', route: '/employer/job-create' },
  { label: 'My Jobs',    icon: Briefcase, bg: '#F0FDFA', color: '#14B8A6', route: '/employer/jobs' },
  { label: 'Applicants', icon: Users,     bg: '#FFFBEB', color: '#F59E0B', route: '/employer/applicants' },
  { label: 'Interviews', icon: Calendar,  bg: '#F5F3FF', color: '#8B5CF6', route: '/employer/interviews' },
  { label: 'Company',    icon: Building2, bg: '#F0FDF4', color: '#22C55E', route: '/company-setup' },
] as const;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function EmployerDashboardScreen() {
  const insets       = useSafeAreaInsets();
  const profile      = useAuthStore((s) => s.profile);
  const queryClient  = useQueryClient();
  const { data: company } = useMyCompany();
  const { data: stats, isLoading, error, isFetching } = useEmployerDashboard();
  const { data: recentApps, isLoading: appsLoading } = useRecentApplications();

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['employer-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['recent-applications'] });
    queryClient.invalidateQueries({ queryKey: ['my-company'] });
  }, [queryClient]);

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';

  const heroContent = (
    <View style={[styles.hero, { paddingTop: insets.top + rh(10) }]}>
      {/* Top bar: greeting left, actions right */}
      <View style={styles.heroTopBar}>
        <View style={styles.heroGreetingWrap}>
          <Text style={styles.heroGreeting}>{getGreeting()},</Text>
          <Text style={styles.heroName} numberOfLines={1}>{firstName} 👋</Text>
        </View>
        <View style={styles.heroActions}>
          <Pressable
            onPress={() => router.push('/notifications')}
            style={styles.heroIconBtn}
            hitSlop={8}
          >
            <Bell size={rw(18)} color="#fff" strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/employer/jobs')}
            style={[styles.heroIconBtn, { marginLeft: rw(8) }]}
            hitSlop={8}
          >
            <Search size={rw(18)} color="#fff" strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      {/* Company identity row */}
      {company ? (
        <View style={styles.heroCompanyRow}>
          <View style={styles.heroLogoWrap}>
            <Avatar
              name={company.name}
              uri={company.logo_url}
              size={rw(48)}
            />
          </View>
          <View style={styles.heroCompanyInfo}>
            <Text style={styles.heroCompanyName} numberOfLines={1}>{company.name}</Text>
            {company.industry ? (
              <Text style={styles.heroCompanyIndustry} numberOfLines={1}>{company.industry}</Text>
            ) : null}
          </View>
          {stats?.verificationStatus === 'verified' ? (
            <View style={styles.heroVerifiedBadge}>
              <ShieldCheck size={rw(12)} color="#fff" strokeWidth={2.5} />
              <Text style={styles.heroVerifiedText}>Verified</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (error) {
    return (
      <View style={styles.container}>
        <ImageBackground
          source={company?.cover_url ? { uri: company.cover_url } : undefined}
          style={styles.heroBg}
          imageStyle={styles.heroBgImg}
        >
          <LinearGradient
            colors={company?.cover_url
              ? ['rgba(15,23,42,0.25)', 'rgba(15,23,42,0.72)', '#0F172A']
              : ['#0F172A', '#1E3A8A', '#2563EB']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          {heroContent}
        </ImageBackground>
        <EmptyState
          icon={<AlertCircle size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your dashboard. Pull down to retry."
        />
      </View>
    );
  }

  if (!company) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#0F172A', '#1E3A8A', '#2563EB']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.heroBg}
        >
          {heroContent}
        </LinearGradient>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
        >
          <Card style={styles.noCompanyCard}>
            <View style={styles.noCompanyIcon}>
              <Building2 size={rw(48)} color="#2563EB" strokeWidth={1.5} />
            </View>
            <Text variant="h4" weight="bold" style={styles.noCompanyTitle}>Create Your Company</Text>
            <Text variant="body" style={styles.noCompanyDesc}>
              Set up your company profile to start posting jobs and managing applications.
            </Text>
            <Pressable onPress={() => router.push('/company-setup')} style={styles.ctaButton}>
              <LinearGradient
                colors={['#3B82F6', '#2563EB', '#1D4ED8']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.ctaGradient}
              >
                <Text variant="label" weight="semiBold" style={styles.ctaText}>Create Company Profile</Text>
              </LinearGradient>
            </Pressable>
          </Card>
        </ScrollView>
      </View>
    );
  }

  const statCards = [
    { icon: Briefcase,   label: 'Active Jobs',  value: stats?.activeJobs ?? 0,          color: '#2563EB', bg: '#EFF6FF' },
    { icon: FileEdit,    label: 'Drafts',        value: stats?.draftJobs ?? 0,            color: '#64748B', bg: '#F1F5F9' },
    { icon: FolderClosed,label: 'Closed',        value: stats?.closedJobs ?? 0,           color: '#94A3B8', bg: '#F8FAFC' },
    { icon: Users,       label: 'Applicants',    value: stats?.totalApplicants ?? 0,      color: '#14B8A6', bg: '#F0FDFA' },
    { icon: Calendar,    label: 'Interviews',    value: stats?.interviewsScheduled ?? 0,  color: '#F59E0B', bg: '#FFFBEB' },
    { icon: UserCheck,   label: 'Hires',         value: stats?.hiresMade ?? 0,            color: '#22C55E', bg: '#F0FDF4' },
  ];

  const verificationConfig: Record<string, { label: string; color: string }> = {
    unverified: { label: 'Not Verified', color: '#64748B' },
    pending:    { label: 'Under Review', color: '#F59E0B' },
    verified:   { label: 'Verified',     color: '#22C55E' },
    rejected:   { label: 'Rejected',     color: '#EF4444' },
  };
  const vConfig = verificationConfig[stats?.verificationStatus ?? 'unverified'];

  return (
    <View style={styles.container}>
      {/* ── Hero Header ── */}
      <ImageBackground
        source={company.cover_url ? { uri: company.cover_url } : undefined}
        style={styles.heroBg}
        imageStyle={styles.heroBgImg}
      >
        {!company.cover_url ? (
          <LinearGradient
            colors={['#0F172A', '#1E3A8A', '#2563EB']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <LinearGradient
            colors={['rgba(15,23,42,0.2)', 'rgba(15,23,42,0.65)', '#0F172A']}
            start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        )}
        {heroContent}
      </ImageBackground>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
        }
        style={styles.scrollView}
      >
        {/* Verification & Completion Banner */}
        <Pressable
          onPress={() => router.push('/company-verification')}
          style={({ pressed }) => [styles.bannerCard, pressed && { opacity: 0.9 }]}
        >
          <View style={[styles.bannerAccent, { backgroundColor: vConfig.color }]} />
          <View style={styles.bannerBody}>
            <View style={styles.bannerTopRow}>
              <View style={[styles.bannerIconWrap, { backgroundColor: vConfig.color + '18' }]}>
                <ShieldCheck size={rw(18)} color={vConfig.color} strokeWidth={2} />
              </View>
              <View style={styles.bannerTextWrap}>
                <Text style={styles.bannerTitle}>Company Verification</Text>
                <Text style={[styles.bannerStatus, { color: vConfig.color }]}>{vConfig.label}</Text>
              </View>
              {stats?.verificationStatus !== 'verified' ? (
                <View style={[styles.bannerCta, { backgroundColor: vConfig.color }]}>
                  <Text style={styles.bannerCtaText}>
                    {stats?.verificationStatus === 'pending' ? 'Track' : 'Verify'}
                  </Text>
                </View>
              ) : (
                <View style={styles.bannerVerifiedCheck}>
                  <ShieldCheck size={rw(16)} color="#22C55E" strokeWidth={2.5} />
                </View>
              )}
            </View>
            <View style={styles.bannerDivider} />
            <View style={styles.bannerProgressRow}>
              <Text style={styles.bannerProgressLabel}>Profile Completion</Text>
              <Text style={[styles.bannerProgressPct, { color: vConfig.color }]}>
                {stats?.profileCompletion ?? 0}%
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${stats?.profileCompletion ?? 0}%` as `${number}%`,
                    backgroundColor: vConfig.color,
                  },
                ]}
              />
            </View>
          </View>
        </Pressable>

        {/* Quick Actions */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.qaScroll}
          contentContainerStyle={styles.qaContent}
        >
          {QUICK_ACTIONS.map((action, idx) => (
            <Pressable
              key={action.label}
              onPress={() => router.push(action.route as any)}
              style={({ pressed }) => [
                styles.qaCard,
                { borderLeftColor: action.color },
                idx > 0 && { marginLeft: rw(10) },
                pressed && { opacity: 0.82 },
              ]}
            >
              <View style={[styles.qaIconWrap, { backgroundColor: action.bg }]}>
                <action.icon size={rw(18)} color={action.color} strokeWidth={2} />
              </View>
              <Text style={[styles.qaLabel, { color: action.color }]}>{action.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Stats Grid */}
        {isLoading ? (
          <ListSkeleton count={3} />
        ) : (
          <View style={[styles.statsGrid, { marginTop: rh(20) }]}>
            {statCards.map((stat, idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              return (
                <View
                  key={stat.label}
                  style={[
                    styles.statCard,
                    col < 2 && { marginRight: STAT_GAP },
                    row > 0 && { marginTop: STAT_GAP },
                  ]}
                >
                  <View style={[styles.statIconWrap, { backgroundColor: stat.bg }]}>
                    <stat.icon size={rw(20)} color={stat.color} strokeWidth={2} />
                  </View>
                  <Text style={[styles.statNumber, { color: stat.color }]}>{stat.value}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                  <View style={[styles.statAccentBar, { backgroundColor: stat.color }]} />
                </View>
              );
            })}
          </View>
        )}

        {/* Analytics */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Analytics</Text>
          </View>
          <Card style={styles.analyticsCard}>
            {[
              { icon: Eye,        value: stats?.totalViews ?? 0,       label: 'Total Views',  color: '#2563EB', bg: '#EFF6FF' },
              { icon: TrendingUp, value: `${stats?.hiringRate ?? 0}%`, label: 'Hire Rate',    color: '#22C55E', bg: '#F0FDF4' },
              { icon: Users,      value: stats?.totalApplicants ?? 0,  label: 'Candidates',   color: '#14B8A6', bg: '#F0FDFA' },
            ].map((item, idx) => (
              <View key={item.label} style={styles.analyticsItem}>
                {idx > 0 ? <View style={styles.analyticsDivider} /> : null}
                <View style={styles.analyticsCell}>
                  <View style={[styles.analyticsIconWrap, { backgroundColor: item.bg }]}>
                    <item.icon size={rw(16)} color={item.color} strokeWidth={2} />
                  </View>
                  <Text style={[styles.analyticsValue, { color: item.color }]}>{item.value}</Text>
                  <Text style={styles.analyticsLabel}>{item.label}</Text>
                </View>
              </View>
            ))}
          </Card>
        </View>

        {/* Recent Applications */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>Recent Applications</Text>
            {recentApps && recentApps.length > 0 ? (
              <Pressable
                onPress={() => router.push('/employer/applicants')}
                style={styles.seeAllBtn}
                hitSlop={8}
              >
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            ) : null}
          </View>
          {appsLoading ? (
            <ListSkeleton count={3} />
          ) : recentApps && recentApps.length > 0 ? (
            recentApps.map((app) => {
              const applicant = app.applicant;
              const job       = app.job;
              const sc        = APP_STATUS_CONFIG[app.status] ?? APP_STATUS_CONFIG.applied;
              return (
                <Pressable
                  key={app.id}
                  onPress={() => router.push(`/employer/applicants?job=${job?.id ?? ''}`)}
                  style={({ pressed }) => [styles.appCard, pressed && { opacity: 0.88 }]}
                >
                  <Avatar
                    name={applicant?.full_name ?? 'Applicant'}
                    uri={applicant?.avatar_url}
                    size={rw(46)}
                  />
                  <View style={styles.appInfo}>
                    <Text style={styles.appJobTitle} numberOfLines={1}>
                      {job?.title ?? 'Unknown Job'}
                    </Text>
                    <Text style={styles.appApplicantName} numberOfLines={1}>
                      {applicant?.full_name ?? 'Unknown'}
                    </Text>
                  </View>
                  <View style={[styles.appStatusPill, { backgroundColor: sc.bg }]}>
                    <View style={[styles.appStatusDot, { backgroundColor: sc.color }]} />
                    <Text style={[styles.appStatusText, { color: sc.color }]}>{sc.label}</Text>
                  </View>
                </Pressable>
              );
            })
          ) : (
            <View style={styles.appEmpty}>
              <Clock size={rw(32)} color="#CBD5E1" strokeWidth={1.5} />
              <Text style={styles.appEmptyText}>No recent applications yet.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#F8FAFC' },
  scrollView:       { flex: 1 },
  scroll:           { paddingBottom: rh(32) },

  // ── Hero ──
  heroBg: {
    backgroundColor: '#0F172A',
    paddingBottom: rh(24),
  },
  heroBgImg:        { resizeMode: 'cover' },
  hero:             { paddingHorizontal: hp() },
  heroTopBar:       { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  heroGreetingWrap: { flex: 1, marginRight: rw(12) },
  heroGreeting:     { fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: '400', letterSpacing: 0.2 },
  heroName:         { fontSize: 22, color: '#fff', fontWeight: '700', letterSpacing: -0.4, marginTop: 2 },
  heroActions:      { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  heroIconBtn: {
    width: rw(36), height: rw(36), borderRadius: rw(12),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroCompanyRow:   { flexDirection: 'row', alignItems: 'center', marginTop: rh(20) },
  heroLogoWrap: {
    width: rw(52), height: rw(52), borderRadius: rw(14),
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)',
    overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 6 },
      web:     { boxShadow: '0 3px 8px rgba(0,0,0,0.25)' },
    }),
  },
  heroCompanyInfo:  { flex: 1, marginLeft: rw(12) },
  heroCompanyName:  { fontSize: 16, color: '#fff', fontWeight: '700', letterSpacing: -0.2 },
  heroCompanyIndustry: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2, fontWeight: '400' },
  heroVerifiedBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(37,99,235,0.75)',
    borderRadius: 20, paddingHorizontal: rw(10), paddingVertical: rh(4),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
    marginLeft: rw(8),
  },
  heroVerifiedText: { color: '#fff', fontSize: 11, fontWeight: '600', marginLeft: 4 },

  // ── No Company ──
  noCompanyCard:    { alignItems: 'center', marginTop: rh(20) },
  noCompanyIcon:    { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  noCompanyTitle:   { color: '#0F172A', marginTop: rh(16) },
  noCompanyDesc:    { color: '#64748B', textAlign: 'center', marginTop: rh(8) },
  ctaButton:        { marginTop: rh(16), borderRadius: rw(14), overflow: 'hidden', alignSelf: 'stretch' },
  ctaGradient:      { paddingVertical: rh(14), alignItems: 'center', justifyContent: 'center' },
  ctaText:          { color: '#fff' },

  // ── Banner ──
  bannerCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: rw(16),
    marginTop: rh(12),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.06)' },
    }),
  },
  bannerAccent:     { width: rw(4), borderRadius: 0 },
  bannerBody:       { flex: 1, padding: rw(14) },
  bannerTopRow:     { flexDirection: 'row', alignItems: 'center' },
  bannerIconWrap:   {
    width: rw(38), height: rw(38), borderRadius: rw(12),
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  bannerTextWrap:   { flex: 1 },
  bannerTitle:      { fontSize: 13, fontWeight: '600', color: '#0F172A', letterSpacing: -0.1 },
  bannerStatus:     { fontSize: 12, fontWeight: '500', marginTop: 2 },
  bannerCta: {
    paddingHorizontal: rw(12), paddingVertical: rh(6),
    borderRadius: rw(8),
  },
  bannerCtaText:    { fontSize: 12, fontWeight: '700', color: '#fff', letterSpacing: 0.1 },
  bannerVerifiedCheck: {
    width: rw(32), height: rw(32), borderRadius: rw(10),
    backgroundColor: '#F0FDF4',
    alignItems: 'center', justifyContent: 'center',
  },
  bannerDivider:    { height: 1, backgroundColor: '#F8FAFC', marginVertical: rh(12) },
  bannerProgressRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(8) },
  bannerProgressLabel: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  bannerProgressPct:   { fontSize: 13, fontWeight: '700' },
  progressBar:      { height: rh(6), backgroundColor: '#E2E8F0', borderRadius: rw(3), overflow: 'hidden' },
  progressFill:     { height: '100%', borderRadius: rw(3) },

  // ── Quick Actions ──
  qaScroll:         { marginTop: rh(20), marginBottom: rh(4) },
  qaContent:        { paddingHorizontal: hp(), paddingBottom: rh(4) },
  qaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: rw(14),
    paddingVertical: rh(12),
    paddingRight: rw(16),
    paddingLeft: rw(12),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderLeftWidth: 3,
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.06)' },
    }),
  },
  qaIconWrap: {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(9),
  },
  qaLabel: {
    fontSize: 13, fontWeight: '600', letterSpacing: -0.1,
  },

  statsGrid:        { flexDirection: 'row', flexWrap: 'wrap' },
  statCard: {
    width: col3(STAT_GAP),
    backgroundColor: '#fff',
    borderRadius: rw(16),
    paddingTop: rh(16),
    paddingBottom: rh(12),
    paddingHorizontal: rw(10),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.06)' },
    }),
  },
  statIconWrap: {
    width: rw(44), height: rw(44), borderRadius: rw(14),
    alignItems: 'center', justifyContent: 'center',
  },
  statNumber: {
    fontSize: rw(26), fontWeight: '800',
    letterSpacing: -0.8, marginTop: rh(10),
    lineHeight: rw(30),
  },
  statLabel: {
    fontSize: 11, color: '#94A3B8', fontWeight: '500',
    letterSpacing: 0.2, marginTop: rh(4), textAlign: 'center',
  },
  statAccentBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: rh(3), borderBottomLeftRadius: rw(16), borderBottomRightRadius: rw(16),
    opacity: 0.35,
  },

  // ── Sections ──
  section:          { marginTop: rh(24) },
  sectionHeader:    { flexDirection: 'row', alignItems: 'center', marginBottom: rh(14) },
  sectionAccent:    { width: 4, height: rw(18), borderRadius: 2, backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:     { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },

  // ── Analytics ──
  analyticsCard:    { flexDirection: 'row', alignItems: 'stretch', paddingVertical: rh(20) },
  analyticsItem:    { flex: 1, flexDirection: 'row', alignItems: 'center' },
  analyticsDivider: { width: 1, backgroundColor: '#F1F5F9' },
  analyticsCell:    { flex: 1, alignItems: 'center' },
  analyticsIconWrap: {
    width: rw(36), height: rw(36), borderRadius: rw(11),
    alignItems: 'center', justifyContent: 'center',
    marginBottom: rh(8),
  },
  analyticsValue:   {
    fontSize: rw(22), fontWeight: '800',
    letterSpacing: -0.6, lineHeight: rw(26),
  },
  analyticsLabel:   {
    fontSize: 11, color: '#94A3B8', fontWeight: '500',
    letterSpacing: 0.2, marginTop: rh(3), textAlign: 'center',
  },

  // ── Recent Applications ──
  appCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: rw(16),
    padding: rw(14),
    marginBottom: rh(10),
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.05)' },
    }),
  },
  appInfo: {
    flex: 1,
    marginLeft: rw(12),
    marginRight: rw(10),
  },
  appJobTitle: {
    fontSize: 14, fontWeight: '700', color: '#0F172A',
    letterSpacing: -0.1,
  },
  appApplicantName: {
    fontSize: 12, color: '#64748B', fontWeight: '500',
    marginTop: rh(3),
  },
  appStatusPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rw(10), paddingVertical: rh(5),
    borderRadius: rw(20),
  },
  appStatusDot: {
    width: rw(6), height: rw(6), borderRadius: rw(3),
    marginRight: rw(5),
  },
  appStatusText: {
    fontSize: 11, fontWeight: '700', letterSpacing: 0.1,
  },
  seeAllBtn:    { marginLeft: 'auto' },
  seeAllText:   { fontSize: 13, fontWeight: '600', color: '#2563EB' },
  appEmpty: {
    alignItems: 'center', paddingVertical: rh(28),
    backgroundColor: '#fff', borderRadius: rw(16),
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  appEmptyText: {
    fontSize: 13, color: '#94A3B8', fontWeight: '500',
    marginTop: rh(10),
  },
});
