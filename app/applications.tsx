import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Briefcase, Clock, MapPin, ChevronRight, AlertCircle, TrendingUp } from 'lucide-react-native';
import { useMyApplications, useWithdrawApplication } from '@/src/hooks/useJobSeeker';
import type { ApplicationStatus } from '@/src/types';

const STATUS_CONFIG: Record<ApplicationStatus, { label: string; color: string; bg: string }> = {
  submitted:   { label: 'Submitted',   color: '#2563EB', bg: '#EFF6FF' },
  reviewed:    { label: 'Reviewed',    color: '#64748B', bg: '#F8FAFC' },
  shortlisted: { label: 'Shortlisted', color: '#0F766E', bg: '#F0FDFA' },
  interview:   { label: 'Interview',   color: '#8B5CF6', bg: '#F5F3FF' },
  offered:     { label: 'Offered! 🎉', color: '#16A34A', bg: '#F0FDF4' },
  rejected:    { label: 'Rejected',    color: '#EF4444', bg: '#FEF2F2' },
  withdrawn:   { label: 'Withdrawn',   color: '#94A3B8', bg: '#F8FAFC' },
};

const TABS = ['All', 'Active', 'Interviews', 'Offers'] as const;
type Tab = typeof TABS[number];

export default function ApplicationsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('All');
  const [refreshing, setRefreshing] = useState(false);
  const { data: applications, isLoading, error, refetch } = useMyApplications();
  const withdrawApplication = useWithdrawApplication();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const filtered = (applications ?? []).filter((a) => {
    if (activeTab === 'Active')     return ['submitted', 'reviewed', 'shortlisted'].includes(a.status);
    if (activeTab === 'Interviews') return a.status === 'interview';
    if (activeTab === 'Offers')     return a.status === 'offered';
    return true;
  });

  const handleWithdraw = (id: string) => {
    Alert.alert('Withdraw Application', 'Are you sure you want to withdraw?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Withdraw', style: 'destructive', onPress: () => withdrawApplication.mutate(id, { onError: (e) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed') }) },
    ]);
  };

  if (error) return (
    <View style={s.root}>
      <Header title="Applications" subtitle="Track your job applications" showActions />
      <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your applications." />
    </View>
  );

  const counts = { All: applications?.length ?? 0, Active: (applications ?? []).filter(a => ['submitted','reviewed','shortlisted'].includes(a.status)).length, Interviews: (applications ?? []).filter(a => a.status === 'interview').length, Offers: (applications ?? []).filter(a => a.status === 'offered').length };

  return (
    <View style={s.root}>
      <Header title="Applications" subtitle="Track your job applications" showActions />

      {/* Tabs */}
      <View style={s.tabBar}>
        {TABS.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[s.tab, activeTab === tab && s.tabActive]}>
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>{tab}</Text>
            {counts[tab] > 0 ? <View style={[s.tabBadge, activeTab === tab && s.tabBadgeActive]}><Text style={[s.tabBadgeText, activeTab === tab && s.tabBadgeTextActive]}>{counts[tab]}</Text></View> : null}
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12 }}><ListSkeleton count={3} /></ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          {filtered.map((app) => {
            const cfg = STATUS_CONFIG[app.status] ?? STATUS_CONFIG.submitted;
            const job = app.job;
            const company = job?.company;
            const canWithdraw = ['submitted', 'reviewed', 'shortlisted'].includes(app.status);
            return (
              <Pressable key={app.id} style={({ pressed }) => [s.card, pressed && s.cardPressed]} onPress={() => job ? router.push(`/job/${job.id}`) : undefined}>
                {/* Left accent bar */}
                <View style={[s.cardAccent, { backgroundColor: cfg.color }]} />

                <View style={s.cardBody}>
                  {/* Header row */}
                  <View style={s.cardHeader}>
                    <Avatar name={company?.name ?? 'Co'} uri={company?.logo_url} size={46} />
                    <View style={s.cardHeaderText}>
                      <Text style={s.jobTitle} numberOfLines={1}>{job?.title ?? 'Unknown Job'}</Text>
                      <Text style={s.companyName}>{company?.name ?? '—'}</Text>
                      {job?.location ? (
                        <View style={s.locationRow}>
                          <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                          <Text style={s.locationText}>{job.location}</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
                      <Text style={[s.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                  </View>

                  {/* Footer row */}
                  <View style={s.cardFooter}>
                    <View style={s.footerLeft}>
                      <View style={s.metaChip}>
                        <Clock size={12} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.metaText}>{new Date(app.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                      </View>
                      {app.match_score ? (
                        <View style={s.metaChip}>
                          <TrendingUp size={12} color={(app.match_score ?? 0) >= 80 ? '#16A34A' : '#2563EB'} strokeWidth={2} />
                          <Text style={[s.metaText, { color: (app.match_score ?? 0) >= 80 ? '#16A34A' : '#2563EB', fontWeight: '600' }]}>{Math.round(app.match_score)}% match</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={s.footerRight}>
                      {canWithdraw ? (
                        <Pressable onPress={() => handleWithdraw(app.id)} style={s.withdrawBtn}>
                          <Text style={s.withdrawText}>Withdraw</Text>
                        </Pressable>
                      ) : null}
                      <ChevronRight size={16} color="#CBD5E1" strokeWidth={2} />
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          <EmptyState
            icon={<Briefcase size={56} color="#2563EB" strokeWidth={1.5} />}
            title={activeTab === 'All' ? 'No applications yet' : `No ${activeTab.toLowerCase()} applications`}
            description="Browse jobs and apply to see your applications tracked here."
          />
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  list: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },

  tabBar: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tab:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F8FAFC', gap: 5 },
  tabActive: { backgroundColor: '#EFF6FF' },
  tabText:   { fontSize: 13, fontWeight: '500', color: '#64748B' },
  tabTextActive: { color: '#2563EB', fontWeight: '700' },
  tabBadge:  { backgroundColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeActive: { backgroundColor: '#BFDBFE' },
  tabBadgeText: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  tabBadgeTextActive: { color: '#2563EB' },

  card: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, marginBottom: 10, overflow: 'hidden',
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 6 }, android: { elevation: 2 } }),
  },
  cardPressed: { opacity: 0.95, transform: [{ scale: 0.99 }] },
  cardAccent:  { width: 4 },
  cardBody:    { flex: 1, padding: 14 },
  cardHeader:  { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardHeaderText: { flex: 1 },
  jobTitle:    { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  companyName: { fontSize: 12, color: '#64748B', marginTop: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  locationText:{ fontSize: 11, color: '#94A3B8' },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10 },
  statusText:  { fontSize: 11, fontWeight: '700' },

  cardFooter:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  footerLeft:  { flexDirection: 'row', gap: 10 },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaChip:    { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText:    { fontSize: 11, color: '#94A3B8' },
  withdrawBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: '#FEF2F2' },
  withdrawText:{ fontSize: 11, fontWeight: '600', color: '#EF4444' },
});
