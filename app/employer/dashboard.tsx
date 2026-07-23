import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import {
  Briefcase, FileEdit, FolderClosed, Users, Calendar, UserCheck,
  ShieldCheck, BarChart3, Eye, TrendingUp, Plus, Building2, ChevronRight,
  AlertCircle, Clock,
} from 'lucide-react-native';
import { useEmployerDashboard, useRecentApplications, useMyCompany } from '@/src/hooks/useEmployer';
import { useAuthStore } from '@/src/store/authStore';

export default function EmployerDashboardScreen() {
  const profile = useAuthStore((s) => s.profile);
  const { data: company } = useMyCompany();
  const { data: stats, isLoading, error } = useEmployerDashboard();
  const { data: recentApps } = useRecentApplications();

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Dashboard" subtitle="Employer overview" showActions />
        <EmptyState
          icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your dashboard. Try again later."
        />
      </View>
    );
  }

  if (!company) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Dashboard" subtitle="Employer overview" showActions />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20 }}>
          <Card className="items-center" >
            <View style={styles.noCompanyIcon}><Building2 size={48} color="#2563EB" strokeWidth={1.5} /></View>
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">Create Your Company</Text>
            <Text variant="body" className="text-neutral-500 text-center mt-2">Set up your company profile to start posting jobs and managing applications.</Text>
            <Pressable onPress={() => router.push('/company-setup')} style={styles.ctaButton}>
              <Text variant="label" weight="semiBold" className="text-white">Create Company Profile</Text>
            </Pressable>
          </Card>
        </ScrollView>
      </View>
    );
  }

  const statCards = [
    { icon: Briefcase, label: 'Active Jobs', value: stats?.activeJobs ?? 0, color: '#2563EB', bgColor: '#EFF6FF' },
    { icon: FileEdit, label: 'Drafts', value: stats?.draftJobs ?? 0, color: '#64748B', bgColor: '#F1F5F9' },
    { icon: FolderClosed, label: 'Closed', value: stats?.closedJobs ?? 0, color: '#94A3B8', bgColor: '#F8FAFC' },
    { icon: Users, label: 'Applicants', value: stats?.totalApplicants ?? 0, color: '#14B8A6', bgColor: '#F0FDFA' },
    { icon: Calendar, label: 'Interviews', value: stats?.interviewsScheduled ?? 0, color: '#F59E0B', bgColor: '#FFFBEB' },
    { icon: UserCheck, label: 'Hires', value: stats?.hiresMade ?? 0, color: '#22C55E', bgColor: '#F0FDF4' },
  ];

  const verificationConfig: Record<string, { variant: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'; label: string }> = {
    unverified: { variant: 'neutral', label: 'Not Verified' },
    pending: { variant: 'warning', label: 'Under Review' },
    verified: { variant: 'success', label: 'Verified' },
    rejected: { variant: 'danger', label: 'Rejected' },
  };
  const vConfig = verificationConfig[stats?.verificationStatus ?? 'unverified'];

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Dashboard" subtitle={company.name} showAvatar avatarName={company.name} avatarUri={company.logo_url} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Verification & Completion Banner */}
        <Card className="flex-row items-center justify-between mb-4 mt-2">
          <View style={{ flex: 1 }}>
            <View style={styles.verificationRow}>
              <ShieldCheck size={16} color={vConfig.variant === 'success' ? '#22C55E' : vConfig.variant === 'warning' ? '#F59E0B' : '#64748B'} strokeWidth={2} />
              <Badge variant={vConfig.variant}>{vConfig.label}</Badge>
            </View>
            <View style={styles.completionRow}>
              <Text variant="caption" className="text-neutral-500">Profile Completion</Text>
              <Text variant="label" weight="bold" className="text-primary-600">{stats?.profileCompletion ?? 0}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${stats?.profileCompletion ?? 0}%` }]} />
            </View>
          </View>
          {stats?.verificationStatus !== 'verified' ? (
            <Pressable onPress={() => router.push('/company-verification')} hitSlop={8}>
              <ChevronRight size={20} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          ) : null}
        </Card>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Pressable onPress={() => router.push('/employer/job-create')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#EFF6FF' }]}><Plus size={20} color="#2563EB" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">Post Job</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/employer/jobs')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#F0FDFA' }]}><Briefcase size={20} color="#14B8A6" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">My Jobs</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/employer/applicants')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FFFBEB' }]}><Users size={20} color="#F59E0B" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">Applicants</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/company-setup')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#F0FDF4' }]}><Building2 size={20} color="#22C55E" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">Company</Text>
          </Pressable>
        </View>

        {/* Stats Grid */}
        {isLoading ? (
          <Text variant="body" className="text-neutral-400 text-center mt-8">Loading stats...</Text>
        ) : (
          <View style={styles.statsGrid}>
            {statCards.map((stat) => (
              <Card key={stat.label} className="flex-1 items-center" padded={false}>
                <View style={[styles.statIcon, { backgroundColor: stat.bgColor }]}>
                  <stat.icon size={20} color={stat.color} strokeWidth={2} />
                </View>
                <Text variant="h3" weight="bold" className="text-neutral-900 mt-2">{stat.value}</Text>
                <Text variant="caption" className="text-neutral-500">{stat.label}</Text>
              </Card>
            ))}
          </View>
        )}

        {/* Analytics */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <BarChart3 size={18} color="#2563EB" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Analytics</Text>
          </View>
          <Card>
            <View style={styles.analyticsRow}>
              <View style={styles.analyticsItem}>
                <Eye size={18} color="#2563EB" strokeWidth={2} />
                <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{stats?.totalViews ?? 0}</Text>
                <Text variant="caption" className="text-neutral-500">Total Views</Text>
              </View>
              <View style={styles.analyticsDivider} />
              <View style={styles.analyticsItem}>
                <TrendingUp size={18} color="#22C55E" strokeWidth={2} />
                <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{stats?.hiringRate ?? 0}%</Text>
                <Text variant="caption" className="text-neutral-500">Hiring Rate</Text>
              </View>
              <View style={styles.analyticsDivider} />
              <View style={styles.analyticsItem}>
                <Users size={18} color="#14B8A6" strokeWidth={2} />
                <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{stats?.totalApplicants ?? 0}</Text>
                <Text variant="caption" className="text-neutral-500">Candidates</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={18} color="#14B8A6" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Recent Applications</Text>
          </View>
          {recentApps && recentApps.length > 0 ? (
            recentApps.map((app) => {
              const applicant = app.applicant;
              const job = app.job;
              return (
                <Pressable key={app.id} onPress={() => router.push(`/employer/applicants?job=${job?.id ?? ''}`)}>
                  <Card className="mb-3">
                    <View style={styles.appRow}>
                      <Avatar name={applicant?.full_name ?? 'Applicant'} uri={applicant?.avatar_url} size={40} />
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{applicant?.full_name ?? 'Unknown'}</Text>
                        <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{job?.title ?? 'Unknown Job'}</Text>
                      </View>
                      <Badge variant="primary">{app.status}</Badge>
                    </View>
                  </Card>
                </Pressable>
              );
            })
          ) : (
            <Text variant="body" className="text-neutral-400 text-center mt-4">No recent applications.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  noCompanyIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  ctaButton: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  verificationRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  completionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  progressBar: { height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#2563EB', borderRadius: 3 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 20 },
  quickActionBtn: { alignItems: 'center', gap: 6 },
  quickActionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  analyticsRow: { flexDirection: 'row', alignItems: 'center' },
  analyticsItem: { flex: 1, alignItems: 'center' },
  analyticsDivider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  appRow: { flexDirection: 'row', alignItems: 'center' },
});
