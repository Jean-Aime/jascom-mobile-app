import { useState, useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Modal, Alert, Linking, RefreshControl, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import {
  Users, ChevronRight, Star, Download, FileText, X,
  CheckCircle2, XCircle, Calendar, Briefcase, AlertCircle,
  MapPin, Mail, Clock, ChevronLeft,
} from 'lucide-react-native';
import {
  useAllApplicants, useJobApplicants, useUpdateApplicationStatus,
  useToggleCandidateBookmark, useIsCandidateBookmarked,
} from '@/src/hooks/useEmployer';
import type { ApplicationStatus, JobApplicationWithApplicant } from '@/src/types';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';

const PIPELINE_STATUSES: { id: ApplicationStatus; label: string; dot: string; activeBg: string; activeText: string }[] = [
  { id: 'submitted',   label: 'Submitted',    dot: '#3B82F6', activeBg: '#EFF6FF', activeText: '#1D4ED8' },
  { id: 'reviewed',    label: 'Under Review', dot: '#64748B', activeBg: '#F1F5F9', activeText: '#334155' },
  { id: 'shortlisted', label: 'Shortlisted',  dot: '#8B5CF6', activeBg: '#F5F3FF', activeText: '#6D28D9' },
  { id: 'interview',   label: 'Interview',    dot: '#0EA5E9', activeBg: '#F0F9FF', activeText: '#0369A1' },
  { id: 'offered',     label: 'Offer Sent',   dot: '#22C55E', activeBg: '#F0FDF4', activeText: '#15803D' },
  { id: 'rejected',    label: 'Rejected',     dot: '#EF4444', activeBg: '#FEF2F2', activeText: '#DC2626' },
  { id: 'withdrawn',   label: 'Withdrawn',    dot: '#94A3B8', activeBg: '#F8FAFC', activeText: '#475569' },
];

const SHADOW = Platform.select({
  ios:     { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  android: { elevation: 2 },
  web:     { boxShadow: '0 2px 10px rgba(15,23,42,0.05)' },
}) ?? {};

export default function EmployerApplicantsScreen() {
  const insets = useSafeAreaInsets();
  const { job: jobId } = useLocalSearchParams<{ job?: string }>();
  const [activeStatus, setActiveStatus] = useState<ApplicationStatus | 'all'>('all');
  const [selectedApp, setSelectedApp] = useState<JobApplicationWithApplicant | null>(null);
  const queryClient = useQueryClient();

  const { data: allApplicants, isLoading: allLoading, error: allError, isFetching: allFetching } = useAllApplicants();
  const { data: jobApplicants, isLoading: jobLoading, error: jobError, isFetching: jobFetching } = useJobApplicants(jobId ?? '');

  const applicants = jobId ? (jobApplicants ?? []) : (allApplicants ?? []);
  const isLoading = jobId ? jobLoading : allLoading;
  const error = jobId ? jobError : allError;
  const isFetching = jobId ? jobFetching : allFetching;

  const filtered = activeStatus === 'all' ? applicants : applicants.filter((a) => a.status === activeStatus);

  const statusCounts = applicants.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['all-applicants'] });
    queryClient.invalidateQueries({ queryKey: ['job-applicants', jobId] });
  }, [queryClient, jobId]);

  if (error) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            {jobId && (
              <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
                <ChevronLeft size={rw(22)} color="#0F172A" strokeWidth={2.5} />
              </Pressable>
            )}
            <Text style={s.pageTitle}>Applicants</Text>
          </View>
        </View>
        <View style={s.emptyState}>
          <AlertCircle size={rw(40)} color="#EF4444" strokeWidth={1.5} />
          <Text style={s.emptyTitle}>Something went wrong</Text>
          <Text style={s.emptyDesc}>We couldn't load applicants. Pull down to retry.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <View style={s.headerLeft}>
            {jobId && (
              <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
                <ChevronLeft size={rw(22)} color="#0F172A" strokeWidth={2.5} />
              </Pressable>
            )}
            <Text style={s.pageTitle}>Applicants</Text>
            <View style={s.countBadge}>
              <Text style={s.countBadgeText}>{applicants.length}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ═══ PIPELINE FILTER ═══ */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[s.filterRow, { paddingHorizontal: hp() }]}
      >
        <Pressable
          onPress={() => setActiveStatus('all')}
          style={[s.filterChip, activeStatus === 'all' && s.filterChipAllActive]}
        >
          <Text style={[s.filterText, activeStatus === 'all' && s.filterTextAllActive]}>All</Text>
          <View style={[s.filterCount, activeStatus === 'all' && s.filterCountAllActive]}>
            <Text style={[s.filterCountText, activeStatus === 'all' && s.filterCountTextActive]}>{applicants.length}</Text>
          </View>
        </Pressable>
        {PIPELINE_STATUSES.map((st) => {
          const isActive = activeStatus === st.id;
          const count = statusCounts[st.id] ?? 0;
          return (
            <Pressable
              key={st.id}
              onPress={() => setActiveStatus(st.id)}
              style={[s.filterChip, isActive && { backgroundColor: st.activeBg, borderColor: st.dot }]}
            >
              <View style={[s.filterDot, { backgroundColor: st.dot }]} />
              <Text style={[s.filterText, isActive && { color: st.activeText }]}>{st.label}</Text>
              <View style={[s.filterCount, isActive && { backgroundColor: st.dot }]}>
                <Text style={[s.filterCountText, isActive && s.filterCountTextActive]}>{count}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* ═══ LIST ═══ */}
      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: hp(), paddingTop: rh(12) }}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={s.skeletonCard}>
              <View style={s.skeletonCircle} />
              <View style={s.skeletonLines}>
                <View style={s.skeletonLine1} />
                <View style={s.skeletonLine2} />
              </View>
            </View>
          ))}
        </ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
        >
          {filtered.map((app) => {
            const applicant = app.applicant;
            const cfg = PIPELINE_STATUSES.find((st) => st.id === app.status);
            return (
              <Pressable
                key={app.id}
                onPress={() => setSelectedApp(app)}
                style={({ pressed }) => [s.appCard, pressed && { opacity: 0.85 }]}
              >
                <View style={s.appRow}>
                  <Avatar name={applicant?.full_name ?? 'Applicant'} uri={applicant?.avatar_url} size={rw(46)} />
                  <View style={s.appInfo}>
                    <Text style={s.appName} numberOfLines={1}>{applicant?.full_name ?? 'Unknown'}</Text>
                    <Text style={s.appJob} numberOfLines={1}>{app.job?.title ?? 'Unknown Job'}</Text>
                    {applicant?.professional_title && (
                      <Text style={s.appRole} numberOfLines={1}>{applicant.professional_title}</Text>
                    )}
                  </View>
                  <View style={s.appRight}>
                    {app.match_score && (
                      <View style={s.matchBadge}>
                        <Star size={rw(11)} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                        <Text style={s.matchText}>{Math.round(app.match_score)}%</Text>
                      </View>
                    )}
                    <View style={[s.statusPill, { backgroundColor: cfg?.activeBg ?? '#F1F5F9' }]}>
                      <View style={[s.statusDot, { backgroundColor: cfg?.dot ?? '#94A3B8' }]} />
                      <Text style={[s.statusPillText, { color: cfg?.activeText ?? '#475569' }]}>{cfg?.label ?? app.status}</Text>
                    </View>
                  </View>
                </View>
                <View style={s.appFooter}>
                  <Clock size={rw(11)} color="#CBD5E1" strokeWidth={2} />
                  <Text style={s.appFooterText}>
                    Applied {new Date(app.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Text>
                  <View style={{ flex: 1 }} />
                  <ChevronRight size={rw(14)} color="#CBD5E1" strokeWidth={2} />
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View style={s.emptyState}>
          <View style={s.emptyIconWrap}>
            <Users size={rw(36)} color="#2563EB" strokeWidth={1.5} />
          </View>
          <Text style={s.emptyTitle}>No applicants yet</Text>
          <Text style={s.emptyDesc}>When candidates apply to your jobs, they'll appear here.</Text>
        </View>
      )}

      {/* ═══ DETAIL MODAL ═══ */}
      <ApplicantDetailModal
        applicant={selectedApp}
        onClose={() => setSelectedApp(null)}
        onScheduleInterview={(app) => {
          setSelectedApp(null);
          router.push(`/employer/interview-schedule?appId=${app.id}&candidateId=${app.applicant_id}&jobTitle=${encodeURIComponent(app.job?.title ?? '')}`);
        }}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETAIL MODAL
// ═══════════════════════════════════════════════════════════════════════════════

function ApplicantDetailModal({
  applicant, onClose, onScheduleInterview,
}: {
  applicant: JobApplicationWithApplicant | null;
  onClose: () => void;
  onScheduleInterview: (app: JobApplicationWithApplicant) => void;
}) {
  const updateStatus = useUpdateApplicationStatus();
  const toggleBookmark = useToggleCandidateBookmark();
  const [downloadingCv, setDownloadingCv] = useState(false);

  if (!applicant) return null;
  const profile = applicant.applicant;
  const { data: isBookmarked } = useIsCandidateBookmarked(applicant.applicant_id);

  const handleStatusChange = async (status: ApplicationStatus) => {
    try {
      await updateStatus.mutateAsync({
        applicationId: applicant.id, status,
        jobTitle: applicant.job?.title, applicantId: applicant.applicant_id,
      });
      Alert.alert('Updated', `Status changed to ${status}.`);
      onClose();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to update');
    }
  };

  const handleBookmark = async () => {
    try {
      await toggleBookmark.mutateAsync({ candidateId: applicant.applicant_id, isBookmarked: !!isBookmarked });
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to bookmark');
    }
  };

  const handleDownloadCv = async () => {
    const cvUrl = applicant.resume_url ?? profile?.cv_url;
    if (!cvUrl) { Alert.alert('No CV', 'This candidate has not uploaded a CV.'); return; }
    setDownloadingCv(true);
    try {
      const canOpen = await Linking.canOpenURL(cvUrl);
      if (canOpen) await Linking.openURL(cvUrl);
      else Alert.alert('Cannot Open', 'Unable to open the CV. The link may have expired.');
    } catch { Alert.alert('Error', 'Failed to open CV.'); }
    finally { setDownloadingCv(false); }
  };

  const hasCv = !!(applicant.resume_url ?? profile?.cv_url);

  return (
    <Modal visible={!!applicant} animationType="slide" transparent>
      <View style={m.overlay}>
        <View style={m.sheet}>
          {/* Header */}
          <View style={m.sheetHeader}>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={rw(24)} color="#94A3B8" strokeWidth={2} />
            </Pressable>
            <Text style={m.sheetTitle}>Candidate Profile</Text>
            <Pressable onPress={handleBookmark} hitSlop={8}>
              <Star size={rw(22)} color={isBookmarked ? '#F59E0B' : '#94A3B8'} strokeWidth={2} fill={isBookmarked ? '#F59E0B' : 'transparent'} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={m.scrollContent}>
            {/* Profile Header */}
            <View style={m.profileHeader}>
              <Avatar name={profile?.full_name ?? 'Applicant'} uri={profile?.avatar_url} size={rw(72)} />
              <Text style={m.profileName}>{profile?.full_name ?? 'Unknown'}</Text>
              {profile?.professional_title && (
                <Text style={m.profileTitle}>{profile.professional_title}</Text>
              )}
              <View style={m.profileMeta}>
                {profile?.email && (
                  <View style={m.metaRow}>
                    <Mail size={rw(13)} color="#94A3B8" strokeWidth={2} />
                    <Text style={m.metaText}>{profile.email}</Text>
                  </View>
                )}
                {profile?.location && (
                  <View style={m.metaRow}>
                    <MapPin size={rw(13)} color="#94A3B8" strokeWidth={2} />
                    <Text style={m.metaText}>{profile.location}</Text>
                  </View>
                )}
              </View>
              {applicant.match_score && (
                <View style={m.matchBadge}>
                  <Star size={rw(14)} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                  <Text style={m.matchBadgeText}>{Math.round(applicant.match_score)}% Match</Text>
                </View>
              )}
            </View>

            {/* About */}
            {profile?.bio && (
              <View style={m.section}>
                <Text style={m.sectionTitle}>About</Text>
                <Text style={m.bodyText}>{profile.bio}</Text>
              </View>
            )}

            {/* Experience */}
            {profile?.years_of_experience != null && (
              <View style={m.infoRow}>
                <Briefcase size={rw(16)} color="#94A3B8" strokeWidth={2} />
                <Text style={m.infoText}>{profile.years_of_experience} year{profile.years_of_experience !== 1 ? 's' : ''} of experience</Text>
              </View>
            )}

            {/* Application Info */}
            <View style={m.section}>
              <Text style={m.sectionTitle}>Application</Text>
              <View style={m.infoBox}>
                <View style={m.infoRow2}>
                  <Text style={m.infoLabel}>Position</Text>
                  <Text style={m.infoValue} numberOfLines={1}>{applicant.job?.title ?? '—'}</Text>
                </View>
                <View style={m.infoRow2}>
                  <Text style={m.infoLabel}>Applied</Text>
                  <Text style={m.infoValue}>{new Date(applicant.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</Text>
                </View>
                <View style={m.infoRow2}>
                  <Text style={m.infoLabel}>Status</Text>
                  {(() => { const cfg = PIPELINE_STATUSES.find((st) => st.id === applicant.status); return (
                    <View style={[m.statusPill, { backgroundColor: cfg?.activeBg ?? '#F1F5F9' }]}>
                      <View style={[m.statusDot, { backgroundColor: cfg?.dot ?? '#94A3B8' }]} />
                      <Text style={[m.statusText, { color: cfg?.activeText ?? '#475569' }]}>{cfg?.label ?? applicant.status}</Text>
                    </View>
                  ); })()}
                </View>
              </View>
            </View>

            {/* Cover Letter */}
            {applicant.cover_letter && (
              <View style={m.section}>
                <Text style={m.sectionTitle}>Cover Letter</Text>
                <Text style={m.bodyText}>{applicant.cover_letter}</Text>
              </View>
            )}

            {/* CV */}
            <Pressable onPress={handleDownloadCv} disabled={!hasCv || downloadingCv}>
              {hasCv ? (
                <View style={m.cvBtn}>
                  <Download size={rw(16)} color="#fff" strokeWidth={2} />
                  <Text style={m.cvBtnText}>{downloadingCv ? 'Opening...' : 'View / Download CV'}</Text>
                </View>
              ) : (
                <View style={[m.cvBtn, m.cvBtnDisabled]}>
                  <Download size={rw(16)} color="#94A3B8" strokeWidth={2} />
                  <Text style={m.cvBtnTextDisabled}>No CV uploaded</Text>
                </View>
              )}
            </Pressable>

            {/* Actions */}
            <View style={m.section}>
              <Text style={m.sectionTitle}>Actions</Text>
              <View style={m.actionGrid}>
                {([
                  { onPress: () => handleStatusChange('shortlisted'), bg: '#FFFBEB', icon: <CheckCircle2 size={rw(18)} color="#F59E0B" strokeWidth={2} />, label: 'Shortlist', color: '#B45309' },
                  { onPress: () => handleStatusChange('reviewed'),    bg: '#F1F5F9', icon: <FileText    size={rw(18)} color="#64748B" strokeWidth={2} />, label: 'Review',   color: '#475569' },
                  { onPress: () => onScheduleInterview(applicant),    bg: '#EFF6FF', icon: <Calendar    size={rw(18)} color="#2563EB" strokeWidth={2} />, label: 'Interview',color: '#1D4ED8' },
                  { onPress: () => handleStatusChange('offered'),     bg: '#F0FDF4', icon: <CheckCircle2 size={rw(18)} color="#22C55E" strokeWidth={2} />, label: 'Offer',    color: '#15803D' },
                  { onPress: () => handleStatusChange('rejected'),    bg: '#FEF2F2', icon: <XCircle     size={rw(18)} color="#EF4444" strokeWidth={2} />, label: 'Reject',   color: '#DC2626' },
                  { onPress: () => router.push(`/profile/${applicant.applicant_id}`), bg: '#F8FAFC', icon: <Users size={rw(18)} color="#64748B" strokeWidth={2} />, label: 'Profile', color: '#475569' },
                ] as const).map((item, i) => (
                  <Pressable key={i} onPress={item.onPress} style={[m.actionBtn, { backgroundColor: item.bg }]}>
                    {item.icon}
                    <Text style={[m.actionLabel, { color: item.color }]}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  headerArea:  { paddingHorizontal: hp(), marginBottom: rh(8) },
  headerRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: rw(8) },
  backBtn:     { width: rw(36), height: rw(36), borderRadius: rw(12), backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  pageTitle:   { fontSize: rf(24, 20, 28), fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  countBadge:  { backgroundColor: '#EFF6FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(3) },
  countBadgeText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },

  // ── Filter ──
  filterRow:         { paddingVertical: rh(10), gap: rw(8) },
  filterChip:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(12), paddingVertical: rh(8), borderRadius: rw(20), backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E2E8F0', gap: rw(6) },
  filterChipAllActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterDot:         { width: rw(6), height: rw(6), borderRadius: rw(3) },
  filterText:        { fontSize: 12, fontWeight: '600', color: '#64748B' },
  filterTextAllActive: { color: '#fff' },
  filterCount:       { backgroundColor: '#F1F5F9', borderRadius: rw(8), paddingHorizontal: rw(6), paddingVertical: rh(1) },
  filterCountAllActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  filterCountText:   { fontSize: 10, fontWeight: '700', color: '#64748B' },
  filterCountTextActive: { color: '#fff' },

  // ── List ──
  scroll:     { paddingTop: rh(4), paddingBottom: rh(32) },

  // ── Card ──
  appCard:    { backgroundColor: '#fff', borderRadius: rw(16), padding: rw(16), marginBottom: rh(10), borderWidth: 1, borderColor: '#F1F5F9', ...SHADOW },
  appRow:     { flexDirection: 'row', alignItems: 'center' },
  appInfo:    { flex: 1, marginLeft: rw(12) },
  appName:    { fontSize: 14, fontWeight: '600', color: '#0F172A', letterSpacing: -0.1 },
  appJob:     { fontSize: 12, color: '#64748B', fontWeight: '500', marginTop: 2 },
  appRole:    { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  appRight:   { alignItems: 'flex-end', gap: rh(4) },
  matchBadge: { flexDirection: 'row', alignItems: 'center', gap: rw(3) },
  matchText:  { fontSize: 12, fontWeight: '700', color: '#D97706' },
  statusPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(4), borderRadius: rw(20) },
  statusDot:  { width: rw(5), height: rw(5), borderRadius: rw(2.5), marginRight: rw(4) },
  statusPillText: { fontSize: 11, fontWeight: '600' },
  appFooter:  { flexDirection: 'row', alignItems: 'center', marginTop: rh(12), paddingTop: rh(10), borderTopWidth: 1, borderTopColor: '#F8FAFC' },
  appFooterText: { fontSize: 11, color: '#94A3B8', marginLeft: rw(4) },

  // ── Empty ──
  emptyState:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  emptyIconWrap: { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginBottom: rh(16) },
  emptyTitle:    { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  emptyDesc:     { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: rh(8), lineHeight: 20 },

  // ── Skeletons ──
  skeletonCard:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: rw(16), padding: rw(16), marginBottom: rh(10), borderWidth: 1, borderColor: '#F1F5F9', gap: rw(12) },
  skeletonCircle: { width: rw(46), height: rw(46), borderRadius: rw(23), backgroundColor: '#F1F5F9' },
  skeletonLines:  { flex: 1, gap: rh(8) },
  skeletonLine1:  { height: 12, width: '60%', borderRadius: 6, backgroundColor: '#F1F5F9' },
  skeletonLine2:  { height: 10, width: '40%', borderRadius: 5, backgroundColor: '#F8FAFC' },
});

const m = StyleSheet.create({
  overlay:       { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:         { backgroundColor: '#fff', borderTopLeftRadius: rw(24), borderTopRightRadius: rw(24), paddingHorizontal: hp(), paddingTop: rh(16), maxHeight: '92%' },
  sheetHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(16) },
  sheetTitle:    { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  scrollContent: { paddingBottom: rh(32) },

  profileHeader: { alignItems: 'center', paddingVertical: rh(20), backgroundColor: '#F8FAFC', borderRadius: rw(18), marginBottom: rh(16) },
  profileName:   { fontSize: rf(18, 16, 20), fontWeight: '700', color: '#0F172A', marginTop: rh(12), letterSpacing: -0.3 },
  profileTitle:  { fontSize: 13, color: '#64748B', marginTop: rh(4) },
  profileMeta:   { marginTop: rh(8), gap: rh(4) },
  metaRow:       { flexDirection: 'row', alignItems: 'center', gap: rw(6) },
  metaText:      { fontSize: 12, color: '#64748B' },
  matchBadge:    { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), paddingHorizontal: rw(14), paddingVertical: rh(6), borderRadius: rw(20), backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', gap: rw(6) },
  matchBadgeText:{ fontSize: 13, fontWeight: '700', color: '#D97706' },

  section:       { marginBottom: rh(16) },
  sectionTitle:  { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: rh(8) },
  bodyText:      { fontSize: 13, color: '#374151', lineHeight: 20 },
  infoRow:       { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  infoText:      { fontSize: 13, color: '#374151', marginLeft: rw(8) },

  infoBox:       { backgroundColor: '#F8FAFC', borderRadius: rw(12), padding: rw(14), borderWidth: 1, borderColor: '#F1F5F9' },
  infoRow2:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(8) },
  infoLabel:     { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  infoValue:     { fontSize: 12, color: '#374151', fontWeight: '600', flex: 1, textAlign: 'right' },
  statusPill:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(3), borderRadius: rw(20) },
  statusDot:     { width: rw(5), height: rw(5), borderRadius: rw(2.5), marginRight: rw(4) },
  statusText:    { fontSize: 11, fontWeight: '600' },

  cvBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14), borderRadius: rw(14), backgroundColor: '#2563EB', gap: rw(8), marginBottom: rh(16) },
  cvBtnDisabled: { backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#E2E8F0' },
  cvBtnText:     { fontSize: 14, fontWeight: '600', color: '#fff' },
  cvBtnTextDisabled: { fontSize: 14, fontWeight: '600', color: '#94A3B8' },

  actionGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: rw(8) },
  actionBtn:     { width: '30%', alignItems: 'center', paddingVertical: rh(12), borderRadius: rw(12), gap: rh(4) },
  actionLabel:   { fontSize: 11, fontWeight: '600' },
});
