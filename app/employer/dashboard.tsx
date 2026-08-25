import { useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, RefreshControl,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import {
  Briefcase, Users, Calendar, UserCheck, Plus, Building2,
  Bell, Search, ChevronRight, ShieldCheck, Clock,
  FileText, Sparkles, ArrowUpRight, TrendingUp, Eye,
  CircleDot, Zap, Video, Phone, MapPin,
} from 'lucide-react-native';
import {
  useEmployerDashboard, useRecentApplications, useMyCompany, useInterviews,
} from '@/src/hooks/useEmployer';
import { useAuthStore } from '@/src/store/authStore';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';

// ── Config ──

const PIPELINE_STAGES = [
  { key: 'submitted',   label: 'New',       color: '#2563EB', bg: '#EFF6FF' },
  { key: 'reviewed',    label: 'Review',    color: '#F59E0B', bg: '#FFFBEB' },
  { key: 'shortlisted', label: 'Shortlist', color: '#8B5CF6', bg: '#F5F3FF' },
  { key: 'interview',   label: 'Interview', color: '#0D9488', bg: '#F0FDFA' },
  { key: 'offered',     label: 'Offer',     color: '#22C55E', bg: '#F0FDF4' },
] as const;

const APP_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  submitted:   { label: 'New',       color: '#2563EB', bg: '#EFF6FF' },
  reviewed:    { label: 'Reviewing', color: '#F59E0B', bg: '#FFFBEB' },
  shortlisted: { label: 'Shortlisted', color: '#8B5CF6', bg: '#F5F3FF' },
  interview:   { label: 'Interview', color: '#0D9488', bg: '#F0FDFA' },
  offered:     { label: 'Offered',   color: '#22C55E', bg: '#F0FDF4' },
  rejected:    { label: 'Rejected',  color: '#EF4444', bg: '#FEF2F2' },
};

const NAV_ITEMS = [
  { label: 'Jobs',       icon: Briefcase,   route: '/employer/jobs',           color: '#2563EB', bg: '#EFF6FF' },
  { label: 'Applicants', icon: Users,       route: '/employer/applicants',     color: '#0D9488', bg: '#F0FDFA' },
  { label: 'Interviews', icon: Calendar,    route: '/employer/interviews',     color: '#8B5CF6', bg: '#F5F3FF' },
  { label: 'Company',    icon: Building2,   route: '/company-setup',           color: '#F59E0B', bg: '#FFFBEB' },
] as const;

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ── Component ──

export default function EmployerDashboardScreen() {
  const insets      = useSafeAreaInsets();
  const profile     = useAuthStore((s) => s.profile);
  const queryClient = useQueryClient();
  const { data: company } = useMyCompany();
  const { data: stats, isLoading, isFetching } = useEmployerDashboard();
  const { data: recentApps, isLoading: appsLoading } = useRecentApplications();
  const { data: interviews } = useInterviews();

  const upcomingInterviews = (interviews ?? []).filter(
    (i) => i.status === 'scheduled' && new Date(i.scheduled_date) >= new Date()
  ).slice(0, 3);

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['employer-dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['recent-applications'] });
    queryClient.invalidateQueries({ queryKey: ['my-company'] });
  }, [queryClient]);

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';
  const completion = stats?.profileCompletion ?? 0;

  // ── No Company State ──

  if (!company) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            <View>
              <Text style={s.greeting}>{getGreeting()}</Text>
              <Text style={s.userName}>{firstName} 👋</Text>
            </View>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
        >
          <View style={s.emptyCard}>
            <View style={s.emptyIconWrap}>
              <Building2 size={rw(40)} color="#2563EB" strokeWidth={1.5} />
            </View>
            <Text style={s.emptyTitle}>Set Up Your Company</Text>
            <Text style={s.emptyDesc}>
              Create your company profile to start posting jobs and attracting top talent.
            </Text>
            <Pressable onPress={() => router.push('/company-setup')} style={s.emptyCta}>
              <LinearGradient
                colors={['#2563EB', '#1D4ED8']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={s.emptyCtaGradient}
              >
                <Plus size={rw(16)} color="#fff" strokeWidth={2.5} />
                <Text style={s.emptyCtaText}>Create Company</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ── Main Dashboard ──

  const totalApps = stats?.totalApplicants ?? 0;
  const views     = stats?.totalViews ?? 0;
  const hireRate  = stats?.hiringRate ?? 0;

  return (
    <View style={s.container}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp(), paddingBottom: rh(40) }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
        style={{ flex: 1 }}
      >
        {/* ═══ TOP HEADER ═══ */}
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: rw(14) }}>
              <Avatar name={profile?.full_name ?? 'E'} uri={profile?.avatar_url} size={rw(48)} />
              <View style={{ flex: 1 }}>
                <Text style={s.greeting}>{getGreeting()}</Text>
                <Text style={s.userName}>{firstName} 👋</Text>
              </View>
            </View>
            <View style={s.headerActions}>
              <Pressable onPress={() => router.push('/notifications')} style={s.iconBtn} hitSlop={8}>
                <Bell size={rw(18)} color="#475569" strokeWidth={2} />
              </Pressable>
              <Pressable onPress={() => router.push('/search')} style={[s.iconBtn, { marginLeft: rw(8) }]} hitSlop={8}>
                <Search size={rw(18)} color="#475569" strokeWidth={2} />
              </Pressable>
            </View>
          </View>
        </View>

        {/* ═══ COMPANY IDENTITY CARD ═══ */}
        <View style={s.companyCard}>
          <View style={s.companyCardRow}>
            <View style={s.companyLogoWrap}>
              <Avatar name={company.name} uri={company.logo_url} size={rw(52)} />
              <View style={[s.completionBadge, {
                borderColor: completion >= 80 ? '#22C55E' : completion >= 50 ? '#F59E0B' : '#E2E8F0',
              }]}>
                <Text style={[s.completionBadgeText, {
                  color: completion >= 80 ? '#22C55E' : completion >= 50 ? '#F59E0B' : '#94A3B8',
                }]}>{completion}</Text>
              </View>
            </View>
            <View style={s.companyInfo}>
              <View style={s.companyNameRow}>
                <Text style={s.companyName} numberOfLines={1}>{company.name}</Text>
                {stats?.verificationStatus === 'verified' && (
                  <View style={s.verifiedChip}>
                    <ShieldCheck size={rw(11)} color="#22C55E" strokeWidth={2.5} />
                    <Text style={s.verifiedText}>Verified</Text>
                  </View>
                )}
              </View>
              {company.industry && (
                <Text style={s.companyIndustry} numberOfLines={1}>{company.industry}</Text>
              )}
              {company.location && (
                <Text style={s.companyLocation} numberOfLines={1}>{company.location}</Text>
              )}
            </View>
          </View>

          {/* Verification prompt */}
          {stats?.verificationStatus !== 'verified' && (
            <Pressable onPress={() => router.push('/company-verification')} style={s.verifyPrompt}>
              <View style={s.verifyPromptLeft}>
                <ShieldCheck size={rw(14)} color={stats?.verificationStatus === 'pending' ? '#F59E0B' : '#94A3B8'} strokeWidth={2} />
                <Text style={s.verifyPromptText}>
                  {stats?.verificationStatus === 'pending'
                    ? 'Verification under review'
                    : 'Verify your company for more trust'}
                </Text>
              </View>
              <ChevronRight size={rw(14)} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          )}
        </View>

        {/* ═══ PRIMARY STATS ═══ */}
        <View style={s.statsRow}>
          <Pressable onPress={() => router.push('/employer/jobs')} style={[s.statCard, { flex: 1 }]}>
            <LinearGradient
              colors={['#EFF6FF', '#DBEAFE']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={s.statGradient}
            >
              <View style={s.statTop}>
                <Briefcase size={rw(16)} color="#2563EB" strokeWidth={2} />
                <ArrowUpRight size={rw(12)} color="#2563EB80" strokeWidth={2} />
              </View>
              <Text style={[s.statNumber, { color: '#2563EB' }]}>{stats?.activeJobs ?? 0}</Text>
              <Text style={s.statLabel}>Active Jobs</Text>
            </LinearGradient>
          </Pressable>

          <View style={{ width: rw(10) }} />

          <Pressable onPress={() => router.push('/employer/applicants')} style={[s.statCard, { flex: 1 }]}>
            <LinearGradient
              colors={['#F0FDFA', '#CCFBF1']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={s.statGradient}
            >
              <View style={s.statTop}>
                <Users size={rw(16)} color="#0D9488" strokeWidth={2} />
                <ArrowUpRight size={rw(12)} color="#0D948880" strokeWidth={2} />
              </View>
              <Text style={[s.statNumber, { color: '#0D9488' }]}>{totalApps}</Text>
              <Text style={s.statLabel}>Total Applicants</Text>
            </LinearGradient>
          </Pressable>
        </View>

        {/* ═══ SECONDARY STATS ═══ */}
        <View style={s.statsRow}>
          <Pressable onPress={() => router.push('/employer/jobs')} style={[s.miniStat, { flex: 1 }]}>
            <FileText size={rw(14)} color="#64748B" strokeWidth={2} />
            <Text style={s.miniStatValue}>{stats?.draftJobs ?? 0}</Text>
            <Text style={s.miniStatLabel}>Drafts</Text>
          </Pressable>

          <View style={{ width: rw(8) }} />

          <Pressable onPress={() => router.push('/employer/interviews')} style={[s.miniStat, { flex: 1 }]}>
            <Calendar size={rw(14)} color="#8B5CF6" strokeWidth={2} />
            <Text style={s.miniStatValue}>{stats?.interviewsScheduled ?? 0}</Text>
            <Text style={s.miniStatLabel}>Interviews</Text>
          </Pressable>

          <View style={{ width: rw(8) }} />

          <View style={[s.miniStat, { flex: 1 }]}>
            <UserCheck size={rw(14)} color="#22C55E" strokeWidth={2} />
            <Text style={s.miniStatValue}>{stats?.hiresMade ?? 0}</Text>
            <Text style={s.miniStatLabel}>Hires</Text>
          </View>
        </View>

        {/* ═══ POST JOB CTA ═══ */}
        <Pressable
          onPress={() => router.push('/employer/job-create')}
          style={({ pressed }) => [s.postJobCard, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
        >
          <LinearGradient
            colors={['#2563EB', '#1D4ED8', '#1E40AF']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={s.postJobGradient}
          >
            <View style={s.postJobLeft}>
              <View style={s.postJobIconWrap}>
                <Zap size={rw(20)} color="#FCD34D" strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.postJobTitle}>Post a New Job</Text>
                <Text style={s.postJobDesc}>Reach thousands of qualified candidates</Text>
              </View>
            </View>
            <View style={s.postJobArrow}>
              <Plus size={rw(20)} color="#fff" strokeWidth={2.5} />
            </View>
          </LinearGradient>
        </Pressable>

        {/* ═══ HIRING PIPELINE ═══ */}
        {totalApps > 0 && (
          <View style={s.section}>
            <View style={s.sectionRow}>
              <View style={s.sectionDot} />
              <Text style={s.sectionTitle}>Hiring Pipeline</Text>
            </View>
            <View style={s.pipelineCard}>
              <View style={s.pipelineRow}>
                {PIPELINE_STAGES.map((stage, idx) => {
                  const count = (recentApps ?? []).filter(a => a.status === stage.key).length;
                  return (
                    <View key={stage.key} style={s.pipelineStage}>
                      <View style={[s.pipelineNode, { backgroundColor: stage.bg }]}>
                        <CircleDot size={rw(14)} color={stage.color} strokeWidth={2} />
                      </View>
                      <Text style={[s.pipelineCount, { color: stage.color }]}>{count}</Text>
                      <Text style={s.pipelineLabel}>{stage.label}</Text>
                      {idx < PIPELINE_STAGES.length - 1 && (
                        <View style={s.pipelineConnector} />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* ═══ QUICK NAV ═══ */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <View style={[s.sectionDot, { backgroundColor: '#8B5CF6' }]} />
            <Text style={s.sectionTitle}>Quick Actions</Text>
          </View>
          <View style={s.navGrid}>
            {NAV_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route as any)}
                style={({ pressed }) => [s.navCard, pressed && { opacity: 0.75, transform: [{ scale: 0.97 }] }]}
              >
                <View style={[s.navIconWrap, { backgroundColor: item.bg }]}>
                  <item.icon size={rw(20)} color={item.color} strokeWidth={2} />
                </View>
                <Text style={s.navLabel}>{item.label}</Text>
                <ChevronRight size={rw(12)} color="#CBD5E1" strokeWidth={2.5} />
              </Pressable>
            ))}
          </View>
        </View>

        {/* ═══ UPCOMING INTERVIEWS ═══ */}
        {upcomingInterviews.length > 0 && (
          <View style={s.section}>
            <View style={s.sectionRow}>
              <View style={[s.sectionDot, { backgroundColor: '#8B5CF6' }]} />
              <Text style={s.sectionTitle}>Upcoming Interviews</Text>
              <Pressable onPress={() => router.push('/employer/interviews')} style={s.seeAllBtn}>
                <Text style={s.seeAllText}>View all</Text>
                <ChevronRight size={rw(12)} color="#2563EB" strokeWidth={2.5} />
              </Pressable>
            </View>

            <View style={s.interviewCard}>
              {upcomingInterviews.map((interview, idx) => {
                const TypeIcon = interview.interview_type === 'video' ? Video : interview.interview_type === 'phone' ? Phone : MapPin;
                const application = interview.application as any;
                const jobTitle = (application?.job as any)?.title ?? 'Interview';
                const isToday = interview.scheduled_date === new Date().toISOString().split('T')[0];

                return (
                  <Pressable
                    key={interview.id}
                    onPress={() => router.push('/employer/interviews')}
                    style={({ pressed }) => [
                      s.interviewItem,
                      pressed && { opacity: 0.8 },
                      idx < upcomingInterviews.length - 1 && s.interviewItemBorder,
                    ]}
                  >
                    <View style={[s.interviewTypeIcon, { backgroundColor: '#F5F3FF' }]}>
                      <TypeIcon size={rw(16)} color="#8B5CF6" strokeWidth={2} />
                    </View>
                    <View style={s.interviewInfo}>
                      <Text style={s.interviewJob} numberOfLines={1}>{jobTitle}</Text>
                      <View style={s.interviewTime}>
                        <Clock size={rw(11)} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.interviewTimeText}>
                          {isToday ? 'Today' : interview.scheduled_date} · {interview.scheduled_time}
                        </Text>
                      </View>
                    </View>
                    {isToday && (
                      <View style={s.todayBadge}>
                        <Text style={s.todayBadgeText}>Today</Text>
                      </View>
                    )}
                    <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* ═══ RECENT APPLICATIONS ═══ */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <View style={[s.sectionDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={s.sectionTitle}>Recent Applications</Text>
            {recentApps && recentApps.length > 0 && (
              <Pressable onPress={() => router.push('/employer/applicants')} style={s.seeAllBtn}>
                <Text style={s.seeAllText}>View all</Text>
                <ChevronRight size={rw(12)} color="#2563EB" strokeWidth={2.5} />
              </Pressable>
            )}
          </View>

          {appsLoading ? (
            <View style={s.loadingWrap}>
              {[1, 2, 3].map(i => (
                <View key={i} style={s.skeletonCard}>
                  <View style={s.skeletonCircle} />
                  <View style={s.skeletonLines}>
                    <View style={s.skeletonLine1} />
                    <View style={s.skeletonLine2} />
                  </View>
                </View>
              ))}
            </View>
          ) : recentApps && recentApps.length > 0 ? (
            recentApps.slice(0, 5).map((app, idx) => {
              const applicant = app.applicant;
              const job = app.job;
              const sc = APP_STATUS[app.status] ?? APP_STATUS.submitted;
              return (
                <Pressable
                  key={app.id}
                  onPress={() => router.push(`/employer/applicants?job=${job?.id ?? ''}`)}
                  style={({ pressed }) => [
                    s.appCard,
                    pressed && { opacity: 0.8 },
                    idx < (recentApps.length - 1) && { marginBottom: rh(8) },
                  ]}
                >
                  <View style={s.appLeft}>
                    <Avatar
                      name={applicant?.full_name ?? 'A'}
                      uri={applicant?.avatar_url}
                      size={rw(42)}
                    />
                    <View style={s.appInfo}>
                      <Text style={s.appName} numberOfLines={1}>
                        {applicant?.full_name ?? 'Unknown'}
                      </Text>
                      <Text style={s.appJob} numberOfLines={1}>
                        {job?.title ?? 'Unknown Job'}
                      </Text>
                    </View>
                  </View>
                  <View style={[s.appPill, { backgroundColor: sc.bg }]}>
                    <View style={[s.appDot, { backgroundColor: sc.color }]} />
                    <Text style={[s.appPillText, { color: sc.color }]}>{sc.label}</Text>
                  </View>
                </Pressable>
              );
            })
          ) : (
            <View style={s.emptyApps}>
              <Clock size={rw(28)} color="#CBD5E1" strokeWidth={1.5} />
              <Text style={s.emptyAppsText}>No applications yet</Text>
              <Text style={s.emptyAppsSub}>Post a job to start receiving applications</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container:        { flex: 1, backgroundColor: colors.bg },
  scroll:           { paddingBottom: rh(40) },

  // ── Header ──
  headerArea:       { marginBottom: rh(16) },
  headerRow:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting:         { fontSize: 13, color: colors.textPlaceholder, fontWeight: '500', letterSpacing: 0.2 },
  userName:         { fontSize: rf(24, 20, 28), color: colors.textPrimary, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  headerActions:    { flexDirection: 'row', alignItems: 'center' },
  iconBtn:          { width: rw(40), height: rw(40), borderRadius: radii.lg, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },

  // ── Company Card ──
  companyCard:      { backgroundColor: colors.bgCard, borderRadius: radii['3xl'], padding: rw(18), marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  companyCardRow:   { flexDirection: 'row', alignItems: 'center' },
  companyLogoWrap:  { position: 'relative', marginRight: rw(14) },
  completionBadge:  { position: 'absolute', bottom: -2, right: -2, width: rw(26), height: rw(26), borderRadius: rw(13), backgroundColor: colors.bgCard, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  completionBadgeText: { fontSize: 9, fontWeight: '800' },
  companyInfo:      { flex: 1 },
  companyNameRow:   { flexDirection: 'row', alignItems: 'center', gap: rw(6) },
  companyName:      { fontSize: rf(16, 14, 18), fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2, flex: 1 },
  verifiedChip:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0FDF4', borderRadius: rw(8), paddingHorizontal: rw(7), paddingVertical: rh(3), borderWidth: 1, borderColor: '#BBF7D0' },
  verifiedText:     { fontSize: 10, fontWeight: '700', color: '#22C55E', marginLeft: 3 },
  companyIndustry:  { fontSize: 13, color: colors.textMuted, fontWeight: '500', marginTop: 3 },
  companyLocation:  { fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },
  verifyPrompt:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: rh(14), paddingTop: rh(14), borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  verifyPromptLeft: { flexDirection: 'row', alignItems: 'center', gap: rw(8), flex: 1 },
  verifyPromptText: { fontSize: 12, color: colors.textMuted, fontWeight: '500', flex: 1 },

  // ── Primary Stats ──
  statsRow:         { flexDirection: 'row', marginBottom: spacing.sm },
  statCard:         { borderRadius: radii['2xl'], overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  statGradient:     { padding: rw(16) },
  statTop:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(10) },
  statNumber:       { fontSize: rw(32), fontWeight: '800', letterSpacing: -1, lineHeight: rw(36) },
  statLabel:        { fontSize: 12, color: colors.textMuted, fontWeight: '500', marginTop: rh(2) },

  // ── Mini Stats ──
  miniStat:         { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii.xl, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight, gap: rw(8), ...shadows.card },
  miniStatValue:    { fontSize: rf(16, 14, 18), fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.3 },
  miniStatLabel:    { fontSize: 11, color: colors.textPlaceholder, fontWeight: '500', marginLeft: 'auto' },

  // ── Sections ──
  section:          { marginTop: rh(20) },
  sectionRow:       { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionDot:       { width: rw(8), height: rw(8), borderRadius: rw(4), backgroundColor: colors.primary, marginRight: rw(8) },
  sectionTitle:     { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2, flex: 1 },

  // ── Pipeline ──
  pipelineCard:     { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: rw(16), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  pipelineRow:      { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  pipelineStage:    { alignItems: 'center', flex: 1, position: 'relative' },
  pipelineNode:     { width: rw(36), height: rw(36), borderRadius: rw(18), alignItems: 'center', justifyContent: 'center' },
  pipelineCount:    { fontSize: 15, fontWeight: '800', marginTop: rh(6), letterSpacing: -0.3 },
  pipelineLabel:    { fontSize: 10, color: colors.textPlaceholder, fontWeight: '500', marginTop: 2, letterSpacing: 0.2 },
  pipelineConnector: { position: 'absolute', top: rw(18), right: -rw(4), width: rw(8), height: 2, backgroundColor: colors.border },

  // ── Nav Grid ──
  navGrid:          { gap: spacing.sm },
  navCard:          { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii.xl, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  navIconWrap:      { width: rw(40), height: rw(40), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  navLabel:         { flex: 1, fontSize: 14, fontWeight: '600', color: colors.textPrimary, letterSpacing: -0.1 },

  // ── Post Job CTA ──
  postJobCard:      { marginTop: rh(20), borderRadius: radii['3xl'], overflow: 'hidden' },
  postJobGradient:  { flexDirection: 'row', alignItems: 'center', padding: rw(18) },
  postJobLeft:      { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rw(14) },
  postJobIconWrap:  { width: rw(44), height: rw(44), borderRadius: radii.xl, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  postJobTitle:     { fontSize: 15, fontWeight: '700', color: '#fff', letterSpacing: -0.2 },
  postJobDesc:      { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2, fontWeight: '400' },
  postJobArrow:     { width: rw(36), height: rw(36), borderRadius: radii.lg, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },

  // ── Upcoming Interviews ──
  seeAllBtn:        { flexDirection: 'row', alignItems: 'center', gap: rw(2) },
  seeAllText:       { fontSize: 13, fontWeight: '600', color: colors.primary },
  interviewCard:    { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], borderWidth: 1, borderColor: colors.borderLight, overflow: 'hidden', ...shadows.card },
  interviewItem:    { flexDirection: 'row', alignItems: 'center', padding: rw(14) },
  interviewItemBorder: { borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
  interviewTypeIcon: { width: rw(36), height: rw(36), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center' },
  interviewInfo:    { flex: 1, marginLeft: rw(10) },
  interviewJob:     { fontSize: 13, fontWeight: '600', color: colors.textPrimary, letterSpacing: -0.1 },
  interviewTime:    { flexDirection: 'row', alignItems: 'center', gap: rw(4), marginTop: rh(3) },
  interviewTimeText: { fontSize: 11, color: colors.textPlaceholder, fontWeight: '500' },
  todayBadge:       { backgroundColor: '#F5F3FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(3) },
  todayBadgeText:   { fontSize: 10, fontWeight: '700', color: '#8B5CF6' },

  // ── Recent Applications ──
  appCard:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.bgCard, borderRadius: radii.xl, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  appLeft:          { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: rw(10) },
  appInfo:          { flex: 1, marginLeft: rw(12) },
  appName:          { fontSize: 14, fontWeight: '600', color: colors.textPrimary, letterSpacing: -0.1 },
  appJob:           { fontSize: 12, color: colors.textPlaceholder, fontWeight: '400', marginTop: 2 },
  appPill:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(10), paddingVertical: rh(5), borderRadius: radii.pill },
  appDot:           { width: rw(5), height: rw(5), borderRadius: rw(2.5), marginRight: rw(5) },
  appPillText:      { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },
  emptyApps:        { alignItems: 'center', paddingVertical: rh(32), backgroundColor: colors.bgCard, borderRadius: radii['2xl'], borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  emptyAppsText:    { fontSize: 14, fontWeight: '600', color: colors.textMuted, marginTop: rh(10) },
  emptyAppsSub:     { fontSize: 12, color: colors.textPlaceholder, marginTop: rh(4) },

  // ── Empty State ──
  emptyCard:        { backgroundColor: colors.bgCard, borderRadius: radii['3xl'], padding: rw(28), alignItems: 'center', marginTop: rh(32), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  emptyIconWrap:    { width: rw(80), height: rw(80), borderRadius: radii['3xl'], backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  emptyTitle:       { fontSize: rf(18, 16, 20), fontWeight: '700', color: colors.textPrimary, marginTop: rh(16), letterSpacing: -0.3 },
  emptyDesc:        { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginTop: rh(8), lineHeight: 21 },
  emptyCta:         { marginTop: rh(20), borderRadius: radii.xl, overflow: 'hidden', alignSelf: 'stretch' },
  emptyCtaGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8), paddingVertical: rh(14) },
  emptyCtaText:     { fontSize: 15, fontWeight: '700', color: '#fff' },

  // ── Loading Skeletons ──
  loadingWrap:      { gap: spacing.sm },
  skeletonCard:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii.xl, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight, gap: rw(12) },
  skeletonCircle:   { width: rw(42), height: rw(42), borderRadius: rw(21), backgroundColor: colors.bgSubtle },
  skeletonLines:    { flex: 1, gap: rh(8) },
  skeletonLine1:    { height: 12, width: '60%', borderRadius: 6, backgroundColor: colors.bgSubtle },
  skeletonLine2:    { height: 10, width: '40%', borderRadius: 5, backgroundColor: colors.bgMuted },
});
