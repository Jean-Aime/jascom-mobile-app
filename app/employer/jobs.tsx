import { useState, useCallback, useMemo } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Alert,
  RefreshControl, TextInput, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Plus, MoreVertical, Eye, Users, Copy, Trash2,
  Pause, Play, Edit3, Briefcase, AlertCircle, Search, X,
  Calendar, ChevronRight,
} from 'lucide-react-native';
import { useEmployerJobs, useDeleteJob, useUpdateJob, useDuplicateJob } from '@/src/hooks/useEmployer';
import type { JobStatus } from '@/src/types';
import { rw, rh, hp } from '@/src/utils/responsive';

// ── Constants ────────────────────────────────────────────────────────────────

const STATUS_TABS = ['All', 'Open', 'Draft', 'Closed'] as const;
type StatusTab = typeof STATUS_TABS[number];

const JOB_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  open:   { label: 'Open',   color: '#22C55E', bg: '#F0FDF4' },
  draft:  { label: 'Draft',  color: '#64748B', bg: '#F1F5F9' },
  closed: { label: 'Closed', color: '#EF4444', bg: '#FEF2F2' },
  filled: { label: 'Filled', color: '#F59E0B', bg: '#FFFBEB' },
};

const BORDER_COLOR: Record<string, string> = {
  open:   '#22C55E',
  draft:  '#94A3B8',
  closed: '#EF4444',
  filled: '#F59E0B',
};

// ── Component ─────────────────────────────────────────────────────────────────

export default function EmployerJobsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab,   setActiveTab]   = useState<StatusTab>('All');
  const [menuOpenId,  setMenuOpenId]  = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: jobs, isLoading, error, isFetching } = useEmployerJobs();
  const deleteJob    = useDeleteJob();
  const updateJob    = useUpdateJob();
  const duplicateJob = useDuplicateJob();

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
  }, [queryClient]);

  const tabCounts = useMemo(() => ({
    All:    jobs?.length ?? 0,
    Open:   jobs?.filter((j) => j.status === 'open').length ?? 0,
    Draft:  jobs?.filter((j) => j.status === 'draft').length ?? 0,
    Closed: jobs?.filter((j) => j.status === 'closed' || j.status === 'filled').length ?? 0,
  }), [jobs]);

  const filtered = useMemo(() => {
    let list = jobs ?? [];
    if (activeTab === 'Open')   list = list.filter((j) => j.status === 'open');
    if (activeTab === 'Draft')  list = list.filter((j) => j.status === 'draft');
    if (activeTab === 'Closed') list = list.filter((j) => j.status === 'closed' || j.status === 'filled');
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter((j) =>
        j.title.toLowerCase().includes(q) ||
        (j.department ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [jobs, activeTab, searchQuery]);

  const handleDelete = (jobId: string, title: string) => {
    Alert.alert('Delete Job', `Delete "${title}"? This cannot be undone.`, [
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

  // ── Error state ──
  if (error) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#0F172A', '#1E3A8A']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.header, { paddingTop: insets.top + rh(12) }]}
        >
          <Text style={styles.headerTitle}>My Jobs</Text>
        </LinearGradient>
        <EmptyState
          icon={<AlertCircle size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your jobs. Pull down to retry."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* ── Step 1: Header ── */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.header, { paddingTop: insets.top + rh(12) }]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>My Jobs</Text>
            <View style={styles.headerCountPill}>
              <Text style={styles.headerCountText}>{tabCounts.All}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/employer/job-create')}
            style={({ pressed }) => [styles.headerPostBtn, pressed && { opacity: 0.85 }]}
          >
            <Plus size={rw(15)} color="#2563EB" strokeWidth={2.5} />
            <Text style={styles.headerPostText}>Post Job</Text>
          </Pressable>
        </View>

        {/* ── Step 2: Search Bar ── */}
        <View style={styles.searchBox}>
          <Search size={rw(16)} color="#94A3B8" strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by title or department…"
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <X size={rw(16)} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>

      {/* ── Step 3: Status Tabs ── */}
      <View style={styles.tabsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {STATUS_TABS.map((tab, idx) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tab, idx > 0 && { marginLeft: rw(4) }]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab}
                </Text>
                {tabCounts[tab] > 0 ? (
                  <View style={[styles.tabCount, active && styles.tabCountActive]}>
                    <Text style={[styles.tabCountText, active && styles.tabCountTextActive]}>
                      {tabCounts[tab]}
                    </Text>
                  </View>
                ) : null}
                {active ? <View style={styles.tabUnderline} /> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ── Job List ── */}
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
        }
        onStartShouldSetResponder={() => { setMenuOpenId(null); return false; }}
      >
        {isLoading ? (
          <ListSkeleton count={4} />
        ) : filtered.length > 0 ? (
          filtered.map((job) => {
            const sc       = JOB_STATUS_CONFIG[job.status] ?? JOB_STATUS_CONFIG.draft;
            const isMenuOpen = menuOpenId === job.id;
            const isExpired  = job.deadline ? new Date(job.deadline) < new Date() : false;
            const deadlineLabel = job.deadline
              ? isExpired
                ? 'Expired'
                : `Due ${new Date(job.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
              : null;

            return (
              <View key={job.id} style={styles.jobCard}>
                {/* ── Step 4: Left accent bar ── */}
                <View style={[styles.jobAccent, { backgroundColor: BORDER_COLOR[job.status] ?? '#94A3B8' }]} />

                <View style={styles.jobBody}>
                  {/* Title row */}
                  <View style={styles.jobTitleRow}>
                    <Text style={styles.jobTitle} numberOfLines={1}>{job.title}</Text>
                    <View style={[styles.jobStatusPill, { backgroundColor: sc.bg }]}>
                      <View style={[styles.jobStatusDot, { backgroundColor: sc.color }]} />
                      <Text style={[styles.jobStatusText, { color: sc.color }]}>{sc.label}</Text>
                    </View>
                  </View>

                  {/* Department */}
                  {job.department ? (
                    <Text style={styles.jobDept} numberOfLines={1}>{job.department}</Text>
                  ) : null}

                  {/* Meta chips */}
                  <View style={styles.jobMetaRow}>
                    <View style={styles.metaChip}>
                      <Eye size={rw(12)} color="#64748B" strokeWidth={2} />
                      <Text style={styles.metaChipText}>{job.view_count} views</Text>
                    </View>
                    <View style={[styles.metaChip, { marginLeft: rw(8) }]}>
                      <Users size={rw(12)} color="#64748B" strokeWidth={2} />
                      <Text style={styles.metaChipText}>{job.application_count} applicants</Text>
                    </View>
                    {deadlineLabel ? (
                      <View style={[
                        styles.metaChip,
                        { marginLeft: rw(8) },
                        isExpired && styles.metaChipExpired,
                      ]}>
                        <Calendar size={rw(12)} color={isExpired ? '#EF4444' : '#64748B'} strokeWidth={2} />
                        <Text style={[styles.metaChipText, isExpired && styles.metaChipTextExpired]}>
                          {deadlineLabel}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* ── Step 5: Action row ── */}
                  <View style={styles.jobActions}>
                    <Pressable
                      onPress={() => router.push(`/employer/job-create?id=${job.id}`)}
                      style={styles.jobActionBtn}
                    >
                      <Edit3 size={rw(14)} color="#2563EB" strokeWidth={2} />
                      <Text style={styles.jobActionText}>Edit</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => router.push(`/employer/applicants?job=${job.id}`)}
                      style={[styles.jobActionBtn, { marginLeft: rw(8) }]}
                    >
                      <Users size={rw(14)} color="#14B8A6" strokeWidth={2} />
                      <Text style={[styles.jobActionText, { color: '#14B8A6' }]}>
                        Applicants
                      </Text>
                    </Pressable>

                    <View style={styles.jobActionSpacer} />

                    <Pressable
                      onPress={() => setMenuOpenId(isMenuOpen ? null : job.id)}
                      style={styles.jobMoreBtn}
                      hitSlop={8}
                    >
                      <MoreVertical size={rw(18)} color="#94A3B8" strokeWidth={2} />
                    </Pressable>
                  </View>

                  {/* Overflow menu */}
                  {isMenuOpen ? (
                    <View style={styles.overflowMenu}>
                      <Pressable
                        onPress={() => { router.push(`/job/${job.id}`); setMenuOpenId(null); }}
                        style={styles.overflowItem}
                      >
                        <Eye size={rw(15)} color="#2563EB" strokeWidth={2} />
                        <Text style={styles.overflowText}>View Listing</Text>
                        <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>

                      <Pressable
                        onPress={() => handleDuplicate(job.id)}
                        style={styles.overflowItem}
                      >
                        <Copy size={rw(15)} color="#64748B" strokeWidth={2} />
                        <Text style={styles.overflowText}>Duplicate</Text>
                        <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>

                      {job.status === 'open' ? (
                        <Pressable
                          onPress={() => handleStatusChange(job.id, 'closed')}
                          style={styles.overflowItem}
                        >
                          <Pause size={rw(15)} color="#F59E0B" strokeWidth={2} />
                          <Text style={styles.overflowText}>Close Job</Text>
                          <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() => handleStatusChange(job.id, 'open')}
                          style={styles.overflowItem}
                        >
                          <Play size={rw(15)} color="#22C55E" strokeWidth={2} />
                          <Text style={styles.overflowText}>
                            {job.status === 'draft' ? 'Publish' : 'Reopen'}
                          </Text>
                          <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                        </Pressable>
                      )}

                      <Pressable
                        onPress={() => handleDelete(job.id, job.title)}
                        style={[styles.overflowItem, styles.overflowItemLast]}
                      >
                        <Trash2 size={rw(15)} color="#EF4444" strokeWidth={2} />
                        <Text style={[styles.overflowText, styles.overflowTextDanger]}>Delete</Text>
                        <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })
        ) : (
          <EmptyState
            icon={<Briefcase size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
            title={searchQuery ? 'No jobs match your search' : 'No jobs yet'}
            description={
              searchQuery
                ? 'Try a different search term.'
                : 'Create your first job posting to start receiving applications.'
            }
            action={
              !searchQuery ? (
                <Pressable
                  onPress={() => router.push('/employer/job-create')}
                  style={styles.emptyBtn}
                >
                  <LinearGradient
                    colors={['#3B82F6', '#2563EB', '#1D4ED8']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.emptyBtnGradient}
                  >
                    <Plus size={rw(16)} color="#fff" strokeWidth={2.5} />
                    <Text style={styles.emptyBtnText}>Post Your First Job</Text>
                  </LinearGradient>
                </Pressable>
              ) : undefined
            }
          />
        )}
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header: {
    paddingHorizontal: hp(),
    paddingBottom: rh(16),
  },
  headerRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rh(14),
  },
  headerLeft:      { flexDirection: 'row', alignItems: 'center' },
  headerTitle:     { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },
  headerCountPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: rw(10), paddingHorizontal: rw(8), paddingVertical: rh(2),
    marginLeft: rw(8),
  },
  headerCountText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  headerPostBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: rw(10), paddingHorizontal: rw(12), paddingVertical: rh(8),
  },
  headerPostText: { fontSize: 13, fontWeight: '700', color: '#2563EB', marginLeft: rw(5) },

  // ── Search ──
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: rw(12), borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: rw(12), height: rh(44),
  },
  searchInput: {
    flex: 1, fontSize: rw(14), color: '#fff',
    marginLeft: rw(8),
  },

  // ── Tabs ──
  tabsWrap: {
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
      web:     { boxShadow: '0 2px 4px rgba(15,23,42,0.04)' },
    }),
  },
  tabsContent: { paddingHorizontal: hp(), paddingVertical: rh(4) },
  tab: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rw(4), paddingVertical: rh(10),
    position: 'relative',
  },
  tabText:          { fontSize: 14, fontWeight: '500', color: '#94A3B8' },
  tabTextActive:    { fontWeight: '700', color: '#0F172A' },
  tabCount: {
    marginLeft: rw(5),
    backgroundColor: '#F1F5F9', borderRadius: rw(8),
    paddingHorizontal: rw(6), paddingVertical: rh(1),
  },
  tabCountActive:     { backgroundColor: '#EFF6FF' },
  tabCountText:       { fontSize: 11, fontWeight: '600', color: '#94A3B8' },
  tabCountTextActive: { color: '#2563EB' },
  tabUnderline: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: rh(2), backgroundColor: '#2563EB', borderRadius: 1,
  },

  // ── List ──
  scroll: { paddingTop: rh(14), paddingBottom: rh(40) },

  // ── Job Card ──
  jobCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: rw(16),
    marginBottom: rh(12),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 3px 10px rgba(15,23,42,0.06)' },
    }),
  },
  jobAccent: { width: rw(4) },
  jobBody:   { flex: 1, padding: rw(14) },

  jobTitleRow: { flexDirection: 'row', alignItems: 'center' },
  jobTitle: {
    flex: 1, fontSize: 15, fontWeight: '700',
    color: '#0F172A', letterSpacing: -0.2,
    marginRight: rw(8),
  },
  jobStatusPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rw(8), paddingVertical: rh(3),
    borderRadius: rw(20),
  },
  jobStatusDot: {
    width: rw(6), height: rw(6), borderRadius: rw(3),
    marginRight: rw(4),
  },
  jobStatusText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },

  jobDept: {
    fontSize: 12, color: '#64748B', fontWeight: '500',
    marginTop: rh(3),
  },

  // Meta chips
  jobMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), flexWrap: 'wrap' },
  metaChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(4),
    borderWidth: 1, borderColor: '#F1F5F9',
  },
  metaChipText:        { fontSize: 11, color: '#64748B', fontWeight: '500', marginLeft: rw(4) },
  metaChipExpired:     { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  metaChipTextExpired: { color: '#EF4444' },

  // Action row
  jobActions: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: rh(12), paddingTop: rh(10),
    borderTopWidth: 1, borderTopColor: '#F8FAFC',
  },
  jobActionBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rw(10), paddingVertical: rh(6),
    borderRadius: rw(8), backgroundColor: '#EFF6FF',
  },
  jobActionText: {
    fontSize: 12, fontWeight: '600', color: '#2563EB',
    marginLeft: rw(4),
  },
  jobActionSpacer: { flex: 1 },
  jobMoreBtn: {
    width: rw(32), height: rw(32), borderRadius: rw(8),
    backgroundColor: '#F8FAFC',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#F1F5F9',
  },

  // Overflow menu
  overflowMenu: {
    marginTop: rh(8),
    backgroundColor: '#F8FAFC',
    borderRadius: rw(12),
    borderWidth: 1, borderColor: '#F1F5F9',
    overflow: 'hidden',
  },
  overflowItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rh(11), paddingHorizontal: rw(12),
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
    backgroundColor: '#fff',
  },
  overflowItemLast:  { borderBottomWidth: 0 },
  overflowText: {
    flex: 1, fontSize: 13, fontWeight: '600',
    color: '#374151', marginLeft: rw(10),
  },
  overflowTextDanger: { color: '#EF4444' },

  // Empty state
  emptyBtn:         { borderRadius: rw(14), overflow: 'hidden' },
  emptyBtnGradient: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rw(20), paddingVertical: rh(13),
  },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#fff', marginLeft: rw(8) },
});
