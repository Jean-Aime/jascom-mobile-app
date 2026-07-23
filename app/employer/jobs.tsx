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
import {
  Plus, MoreVertical, Eye, Users, Copy, Trash2, Pause, Play, Edit3,
  Briefcase, AlertCircle,
} from 'lucide-react-native';
import { useEmployerJobs, useDeleteJob, useUpdateJob, useDuplicateJob } from '@/src/hooks/useEmployer';
import type { JobStatus } from '@/src/types';

const statusTabs = ['All', 'Open', 'Draft', 'Closed'] as const;
type StatusTab = typeof statusTabs[number];

const statusBadge: Record<string, 'primary' | 'neutral' | 'success' | 'warning' | 'danger'> = {
  open: 'success',
  draft: 'neutral',
  closed: 'danger',
  filled: 'warning',
};

export default function EmployerJobsScreen() {
  const [activeTab, setActiveTab] = useState<StatusTab>('All');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const { data: jobs, isLoading, error } = useEmployerJobs();
  const deleteJob = useDeleteJob();
  const updateJob = useUpdateJob();
  const duplicateJob = useDuplicateJob();

  const filtered = (jobs ?? []).filter((j) => {
    if (activeTab === 'Open') return j.status === 'open';
    if (activeTab === 'Draft') return j.status === 'draft';
    if (activeTab === 'Closed') return j.status === 'closed' || j.status === 'filled';
    return true;
  });

  const handleDelete = (jobId: string, title: string) => {
    Alert.alert('Delete Job', `Are you sure you want to delete "${title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteJob.mutate(jobId) },
    ]);
    setMenuOpenId(null);
  };

  const handleStatusChange = (jobId: string, status: JobStatus) => {
    updateJob.mutate({ id: jobId, status });
    setMenuOpenId(null);
  };

  const handleDuplicate = (jobId: string) => {
    duplicateJob.mutate(jobId);
    setMenuOpenId(null);
  };

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="My Jobs" subtitle="Manage your job postings" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your jobs." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="My Jobs" subtitle="Manage your postings" showActions />

      <View style={styles.tabs}>
        {statusTabs.map((tab) => (
          <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tab, activeTab === tab && styles.tabActive]}>
            <Text variant="label" weight="medium" className={activeTab === tab ? 'text-primary-600' : 'text-neutral-500'}>{tab}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <ListSkeleton count={3} />
        ) : filtered.length > 0 ? (
          filtered.map((job) => (
            <Card key={job.id} className="mb-3" >
              <View style={styles.jobHeader}>
                <View style={{ flex: 1 }}>
                  <View style={styles.jobTitleRow}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900 flex-1" numberOfLines={1}>{job.title}</Text>
                    <Badge variant={statusBadge[job.status] ?? 'neutral'}>{job.status.replace(/\b\w/g, c => c.toUpperCase())}</Badge>
                  </View>
                  <Text variant="caption" className="text-neutral-500">{job.company?.name}</Text>
                  <View style={styles.jobMeta}>
                    <View style={styles.metaItem}><Eye size={13} color="#94A3B8" strokeWidth={2} /><Text variant="caption" className="text-neutral-500 ml-1">{job.view_count} views</Text></View>
                    <View style={styles.metaItem}><Users size={13} color="#94A3B8" strokeWidth={2} /><Text variant="caption" className="text-neutral-500 ml-1">{job.application_count} applicants</Text></View>
                  </View>
                </View>
                <Pressable onPress={() => setMenuOpenId(menuOpenId === job.id ? null : job.id)} hitSlop={8}>
                  <MoreVertical size={20} color="#94A3B8" strokeWidth={2} />
                </Pressable>
              </View>

              {menuOpenId === job.id ? (
                <View style={styles.menu}>
                  <Pressable onPress={() => { router.push(`/employer/job-create?id=${job.id}`); setMenuOpenId(null); }} style={styles.menuItem}>
                    <Edit3 size={16} color="#2563EB" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => router.push(`/job/${job.id}`)} style={styles.menuItem}>
                    <Eye size={16} color="#14B8A6" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">View</Text>
                  </Pressable>
                  <Pressable onPress={() => handleDuplicate(job.id)} style={styles.menuItem}>
                    <Copy size={16} color="#64748B" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Duplicate</Text>
                  </Pressable>
                  {job.status === 'open' ? (
                    <Pressable onPress={() => handleStatusChange(job.id, 'closed')} style={styles.menuItem}>
                      <Pause size={16} color="#F59E0B" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Close Job</Text>
                    </Pressable>
                  ) : job.status === 'draft' ? (
                    <Pressable onPress={() => handleStatusChange(job.id, 'open')} style={styles.menuItem}>
                      <Play size={16} color="#22C55E" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Publish</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => handleStatusChange(job.id, 'open')} style={styles.menuItem}>
                      <Play size={16} color="#22C55E" strokeWidth={2} /><Text variant="label" className="text-neutral-700 ml-3">Reopen</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => handleDelete(job.id, job.title)} style={[styles.menuItem, { borderBottomWidth: 0 }]}>
                    <Trash2 size={16} color="#EF4444" strokeWidth={2} /><Text variant="label" className="text-danger-500 ml-3">Delete</Text>
                  </Pressable>
                </View>
              ) : null}
            </Card>
          ))
        ) : (
          <EmptyState
            icon={<Briefcase size={56} color="#2563EB" strokeWidth={1.5} />}
            title="No jobs yet"
            description="Create your first job posting to start receiving applications."
            action={<Pressable onPress={() => router.push('/employer/job-create')} style={styles.createBtn}><Plus size={18} color="#fff" strokeWidth={2} /><Text variant="label" weight="medium" className="text-white ml-2">Create Job</Text></Pressable>}
          />
        )}
      </ScrollView>

      <Pressable onPress={() => router.push('/employer/job-create')} style={styles.fab}>
        <Plus size={24} color="#fff" strokeWidth={2.4} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  tab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  jobHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  jobTitleRow: { flexDirection: 'row', alignItems: 'center' },
  jobMeta: { flexDirection: 'row', gap: 16, marginTop: 8 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  menu: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  createBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  fab: { position: 'absolute', bottom: 20, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center', shadowColor: '#2563EB', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
});
