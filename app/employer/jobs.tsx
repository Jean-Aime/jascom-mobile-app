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
  Calendar, ChevronRight, FileText,
} from 'lucide-react-native';
import { useEmployerJobs, useDeleteJob, useUpdateJob, useDuplicateJob } from '@/src/hooks/useEmployer';
import type { JobStatus } from '@/src/types';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';

// ── Config ──

const STATUS_TABS = ['All', 'Open', 'Draft', 'Closed'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const JOB_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  open:   { label: 'Open',   color: '#22C55E', bg: '#F0FDF4' },
  draft:  { label: 'Draft',  color: '#64748B', bg: '#F1F5F9' },
  closed: { label: 'Closed', color: '#EF4444', bg: '#FEF2F2' },
  filled: { label: 'Filled', color: '#F59E0B', bg: '#FFFBEB' },
};

const SHADOW = Platform.select({
  ios:     { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  android: { elevation: 2 },
  web:     { boxShadow: '0 2px 10px rgba(15,23,42,0.05)' },
}) ?? {};

// ── Component ──

export default function EmployerJobsScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<StatusTab>('All');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: jobs, isLoading, error, isFetching } = useEmployerJobs();
  const deleteJob = useDeleteJob();
  const updateJob = useUpdateJob();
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

  // ── Error ──
  if (error) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <Text style={s.pageTitle}>My Jobs</Text>
        </View>
        <EmptyState
          icon={<AlertCircle size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your jobs. Pull down to retry."
        />
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <View style={s.headerLeft}>
            <Text style={s.pageTitle}>My Jobs</Text>
            <View style={s.countBadge}>
              <Text style={s.countBadgeText}>{tabCounts.All}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push('/employer/job-create')}
            style={({ pressed }) => [s.postBtn, pressed && { opacity: 0.8 }]}
          >
            <LinearGradient
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={s.postBtnGradient}
            >
              <Plus size={rw(15)} color="#fff" strokeWidth={2.5} />
              <Text style={s.postBtnText}>Post Job</Text>
            </LinearGradient>
          </Pressable>
        </View>

        {/* Search */}
        <View style={s.searchBox}>
          <Search size={rw(16)} color="#94A3B8" strokeWidth={2} />
          <TextInput
            style={s.searchInput}
            placeholder="Search by title or department..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
              <X size={rw(16)} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          )}
        </View>
      </View>

      {/* ═══ TABS ═══ */}
      <View style={s.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabsContent}>
          {STATUS_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[s.tab, active && s.tabActive]}
              >
                <Text style={[s.tabText, active && s.tabTextActive]}>{tab}</Text>
                {tabCounts[tab] > 0 && (
                  <View style={[s.tabCount, active && s.tabCountActive]}>
                    <Text style={[s.tabCountText, active && s.tabCountTextActive]}>{tabCounts[tab]}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ═══ JOB LIST ═══ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
        onStartShouldSetResponder={() => { setMenuOpenId(null); return false; }}
      >
        {isLoading ? (
          <ListSkeleton count={4} />
        ) : filtered.length > 0 ? (
          filtered.map((job) => {
            const sc = JOB_STATUS_CONFIG[job.status] ?? JOB_STATUS_CONFIG.draft;
            const isMenuOpen = menuOpenId === job.id;
            const isExpired = job.deadline ? new Date(job.deadline) < new Date() : false;
            const deadlineLabel = job.deadline
              ? isExpired
                ? 'Expired'
                : `Due ${new Date(job.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
              : null;

            return (
              <View key={job.id} style={s.jobCard}>
                {/* Status indicator top bar */}
                <View style={[s.jobStatusBar, { backgroundColor: sc.color }]} />

                <View style={s.jobBody}>
                  {/* Title + status */}
                  <View style={s.jobTitleRow}>
                    <Text style={s.jobTitle} numberOfLines={1}>{job.title}</Text>
                    <View style={[s.statusPill, { backgroundColor: sc.bg }]}>
                      <View style={[s.statusDot, { backgroundColor: sc.color }]} />
                      <Text style={[s.statusPillText, { color: sc.color }]}>{sc.label}</Text>
                    </View>
                  </View>

                  {job.department && (
                    <Text style={s.jobDept} numberOfLines={1}>{job.department}</Text>
                  )}

                  {/* Meta chips */}
                  <View style={s.metaRow}>
                    <View style={s.metaChip}>
                      <Eye size={rw(11)} color="#64748B" strokeWidth={2} />
                      <Text style={s.metaChipText}>{job.view_count}</Text>
                    </View>
                    <View style={s.metaChip}>
                      <Users size={rw(11)} color="#64748B" strokeWidth={2} />
                      <Text style={s.metaChipText}>{job.application_count}</Text>
                    </View>
                    {deadlineLabel && (
                      <View style={[s.metaChip, isExpired && s.metaChipExpired]}>
                        <Calendar size={rw(11)} color={isExpired ? '#EF4444' : '#64748B'} strokeWidth={2} />
                        <Text style={[s.metaChipText, isExpired && s.metaChipTextExpired]}>{deadlineLabel}</Text>
                      </View>
                    )}
                  </View>

                  {/* Actions */}
                  <View style={s.jobActions}>
                    <Pressable onPress={() => router.push(`/employer/job-create?id=${job.id}`)} style={s.actionChip}>
                      <Edit3 size={rw(12)} color="#2563EB" strokeWidth={2} />
                      <Text style={s.actionChipText}>Edit</Text>
                    </Pressable>
                    <Pressable onPress={() => router.push(`/employer/applicants?job=${job.id}`)} style={[s.actionChip, s.actionChipTeal]}>
                      <Users size={rw(12)} color="#0D9488" strokeWidth={2} />
                      <Text style={[s.actionChipText, { color: '#0D9488' }]}>Applicants</Text>
                    </Pressable>
                    <View style={{ flex: 1 }} />
                    <Pressable
                      onPress={() => setMenuOpenId(isMenuOpen ? null : job.id)}
                      style={s.moreBtn}
                      hitSlop={8}
                    >
                      <MoreVertical size={rw(16)} color="#94A3B8" strokeWidth={2} />
                    </Pressable>
                  </View>

                  {/* Overflow menu */}
                  {isMenuOpen && (
                    <View style={s.overflowMenu}>
                      <Pressable onPress={() => { router.push(`/job/${job.id}`); setMenuOpenId(null); }} style={s.overflowItem}>
                        <Eye size={rw(14)} color="#2563EB" strokeWidth={2} />
                        <Text style={s.overflowText}>View Listing</Text>
                        <ChevronRight size={rw(13)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>
                      <Pressable onPress={() => handleDuplicate(job.id)} style={s.overflowItem}>
                        <Copy size={rw(14)} color="#64748B" strokeWidth={2} />
                        <Text style={s.overflowText}>Duplicate</Text>
                        <ChevronRight size={rw(13)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>
                      {job.status === 'open' ? (
                        <Pressable onPress={() => handleStatusChange(job.id, 'closed')} style={s.overflowItem}>
                          <Pause size={rw(14)} color="#F59E0B" strokeWidth={2} />
                          <Text style={s.overflowText}>Close Job</Text>
                          <ChevronRight size={rw(13)} color="#CBD5E1" strokeWidth={2} />
                        </Pressable>
                      ) : (
                        <Pressable onPress={() => handleStatusChange(job.id, 'open')} style={s.overflowItem}>
                          <Play size={rw(14)} color="#22C55E" strokeWidth={2} />
                          <Text style={s.overflowText}>{job.status === 'draft' ? 'Publish' : 'Reopen'}</Text>
                          <ChevronRight size={rw(13)} color="#CBD5E1" strokeWidth={2} />
                        </Pressable>
                      )}
                      <Pressable onPress={() => handleDelete(job.id, job.title)} style={[s.overflowItem, s.overflowItemLast]}>
                        <Trash2 size={rw(14)} color="#EF4444" strokeWidth={2} />
                        <Text style={[s.overflowText, { color: '#EF4444' }]}>Delete</Text>
                        <ChevronRight size={rw(13)} color="#CBD5E1" strokeWidth={2} />
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={s.emptyState}>
            <View style={s.emptyIconWrap}>
              <Briefcase size={rw(36)} color="#2563EB" strokeWidth={1.5} />
            </View>
            <Text style={s.emptyTitle}>{searchQuery ? 'No jobs match your search' : 'No jobs yet'}</Text>
            <Text style={s.emptyDesc}>
              {searchQuery ? 'Try a different search term.' : 'Create your first job posting to start receiving applications.'}
            </Text>
            {!searchQuery && (
              <Pressable onPress={() => router.push('/employer/job-create')} style={s.emptyCta}>
                <LinearGradient
                  colors={['#2563EB', '#1D4ED8']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={s.emptyCtaGradient}
                >
                  <Plus size={rw(15)} color="#fff" strokeWidth={2.5} />
                  <Text style={s.emptyCtaText}>Post Your First Job</Text>
                </LinearGradient>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  headerArea:  { paddingHorizontal: hp(), marginBottom: rh(8) },
  headerRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(12) },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: rw(8) },
  pageTitle:   { fontSize: rf(24, 20, 28), fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  countBadge:  { backgroundColor: '#EFF6FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(3) },
  countBadgeText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  postBtn:     { borderRadius: rw(12), overflow: 'hidden' },
  postBtnGradient: { flexDirection: 'row', alignItems: 'center', gap: rw(6), paddingHorizontal: rw(14), paddingVertical: rh(10) },
  postBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },

  // ── Search ──
  searchBox:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: rw(14), borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: rw(14), height: rh(48) },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A', marginLeft: rw(8) },

  // ── Tabs ──
  tabsWrap:     { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9', marginBottom: rh(4) },
  tabsContent:  { paddingHorizontal: hp(), paddingVertical: rh(8) },
  tab:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(14), paddingVertical: rh(8), borderRadius: rw(20), marginRight: rw(6) },
  tabActive:    { backgroundColor: '#0F172A' },
  tabText:      { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive:{ color: '#fff' },
  tabCount:     { marginLeft: rw(6), backgroundColor: '#F1F5F9', borderRadius: rw(8), paddingHorizontal: rw(6), paddingVertical: rh(2) },
  tabCountActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  tabCountText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  tabCountTextActive: { color: '#fff' },

  // ── List ──
  scroll:       { paddingTop: rh(12), paddingBottom: rh(40) },

  // ── Job Card ──
  jobCard:      { backgroundColor: '#fff', borderRadius: rw(16), marginBottom: rh(12), overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9', ...SHADOW },
  jobStatusBar: { height: rh(3) },
  jobBody:      { padding: rw(16) },
  jobTitleRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  jobTitle:     { flex: 1, fontSize: 15, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2, marginRight: rw(8) },
  jobDept:      { fontSize: 12, color: '#64748B', fontWeight: '500', marginTop: rh(4) },

  statusPill:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(4), borderRadius: rw(20) },
  statusDot:    { width: rw(5), height: rw(5), borderRadius: rw(2.5), marginRight: rw(4) },
  statusPillText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.1 },

  // Meta chips
  metaRow:      { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), gap: rw(6), flexWrap: 'wrap' },
  metaChip:     { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(4), borderWidth: 1, borderColor: '#F1F5F9', gap: rw(4) },
  metaChipText: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  metaChipExpired: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  metaChipTextExpired: { color: '#EF4444' },

  // Actions
  jobActions:   { flexDirection: 'row', alignItems: 'center', marginTop: rh(12), paddingTop: rh(12), borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  actionChip:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(10), paddingVertical: rh(6), borderRadius: rw(8), backgroundColor: '#EFF6FF', gap: rw(4) },
  actionChipTeal: { backgroundColor: '#F0FDFA' },
  actionChipText: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  moreBtn:      { width: rw(32), height: rw(32), borderRadius: rw(8), backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1F5F9' },

  // Overflow menu
  overflowMenu: { marginTop: rh(8), backgroundColor: '#F8FAFC', borderRadius: rw(12), borderWidth: 1, borderColor: '#F1F5F9', overflow: 'hidden' },
  overflowItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(11), paddingHorizontal: rw(14), borderBottomWidth: 1, borderBottomColor: '#F1F5F9', backgroundColor: '#fff', gap: rw(10) },
  overflowItemLast: { borderBottomWidth: 0 },
  overflowText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#374151' },

  // Empty
  emptyState:   { alignItems: 'center', paddingVertical: rh(48), paddingHorizontal: hp() },
  emptyIconWrap: { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginBottom: rh(16) },
  emptyTitle:   { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  emptyDesc:    { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: rh(8), lineHeight: 20 },
  emptyCta:     { marginTop: rh(20), borderRadius: rw(14), overflow: 'hidden', alignSelf: 'stretch' },
  emptyCtaGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8), paddingVertical: rh(14) },
  emptyCtaText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
