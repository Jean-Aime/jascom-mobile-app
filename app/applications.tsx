import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Briefcase, ChevronRight, Clock, AlertCircle } from 'lucide-react-native';
import { useMyApplications, useWithdrawApplication } from '@/src/hooks/useJobSeeker';
import type { ApplicationStatus } from '@/src/types';

const statusVariants: Record<ApplicationStatus, 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral'> = {
  submitted: 'primary',
  reviewed: 'neutral',
  shortlisted: 'success',
  interview: 'accent',
  offered: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
};

const tabs = ['All', 'Active', 'Interviews', 'Offers'] as const;
type Tab = typeof tabs[number];

export default function ApplicationsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('All');
  const { data: applications, isLoading, error } = useMyApplications();
  const withdrawApplication = useWithdrawApplication();

  const filtered = (applications ?? []).filter((a) => {
    if (activeTab === 'Active') return a.status === 'submitted' || a.status === 'reviewed' || a.status === 'shortlisted';
    if (activeTab === 'Interviews') return a.status === 'interview';
    if (activeTab === 'Offers') return a.status === 'offered';
    return true;
  });

  const handleWithdraw = (applicationId: string) => {
    Alert.alert('Withdraw Application', 'Are you sure you want to withdraw this application?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Withdraw', style: 'destructive', onPress: () => withdrawApplication.mutate(applicationId) },
    ]);
  };

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Applications" subtitle="Track your job applications" showActions />
        <EmptyState
          icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your applications. Pull down to retry."
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Applications" subtitle="Track your job applications" showActions />

      <View style={styles.tabs}>
        {tabs.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, activeTab === tab && styles.tabActive]}>
            <Text variant="label" weight="medium" className={activeTab === tab ? 'text-primary-600' : 'text-neutral-500'}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <ListSkeleton count={3} />
        </ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {filtered.map((app) => {
            const variant = statusVariants[app.status] ?? 'neutral';
            const job = app.job;
            const company = job?.company;
            return (
              <Pressable key={app.id} onPress={() => job ? router.push(`/job/${job.id}`) : undefined}>
                <Card className="mb-3">
                  <View style={styles.appHeader}>
                    <Avatar name={company?.name ?? 'Company'} uri={company?.logo_url} size={44} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{job?.title ?? 'Unknown Job'}</Text>
                      <Text variant="caption" className="text-neutral-500">{company?.name}</Text>
                    </View>
                    <Badge variant={variant}>{app.status.replace(/\b\w/g, c => c.toUpperCase())}</Badge>
                  </View>
                  <View style={styles.appMeta}>
                    <View style={styles.matchScore}>
                      <Text variant="caption" className="text-neutral-500">Match score</Text>
                      <Text variant="label" weight="bold" className={(app.match_score ?? 0) >= 90 ? 'text-success-600' : 'text-primary-600'}>
                        {app.match_score ? `${Math.round(app.match_score)}%` : '—'}
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Clock size={14} color="#94A3B8" strokeWidth={2} />
                      <Text variant="caption" className="text-neutral-500 ml-1">
                        Applied {new Date(app.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </Text>
                    </View>
                    <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
                  </View>
                  {(app.status === 'submitted' || app.status === 'reviewed' || app.status === 'shortlisted') ? (
                    <Pressable onPress={() => handleWithdraw(app.id)} style={styles.withdrawBtn}>
                      <Text variant="caption" className="text-danger-500">Withdraw</Text>
                    </Pressable>
                  ) : null}
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Briefcase size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No applications yet"
          description="Browse jobs and apply to see your applications tracked here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  appHeader: { flexDirection: 'row', alignItems: 'center' },
  appMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  matchScore: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  withdrawBtn: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#FEF2F2' },
});
