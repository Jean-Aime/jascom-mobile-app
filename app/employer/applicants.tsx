import { useState, useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Modal, Alert, Linking, RefreshControl, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Users, ChevronRight, Star, Download, FileText, X,
  CheckCircle2, XCircle, Calendar, Briefcase, AlertCircle,
  MapPin, Mail, Clock, ArrowLeft,
} from 'lucide-react-native';
import {
  useAllApplicants, useJobApplicants, useUpdateApplicationStatus,
  useToggleCandidateBookmark, useIsCandidateBookmarked,
} from '@/src/hooks/useEmployer';
import type { ApplicationStatus, JobApplicationWithApplicant } from '@/src/types';
import { rw, rh, hp } from '@/src/utils/responsive';

const PIPELINE_STATUSES: { id: ApplicationStatus; label: string; dot: string; activeBg: string; activeText: string }[] = [
  { id: 'submitted',   label: 'Submitted',    dot: '#3B82F6', activeBg: '#EFF6FF', activeText: '#1D4ED8' },
  { id: 'reviewed',    label: 'Under Review', dot: '#64748B', activeBg: '#F1F5F9', activeText: '#334155' },
  { id: 'shortlisted', label: 'Shortlisted',  dot: '#8B5CF6', activeBg: '#F5F3FF', activeText: '#6D28D9' },
  { id: 'interview',   label: 'Interview',    dot: '#0EA5E9', activeBg: '#F0F9FF', activeText: '#0369A1' },
  { id: 'offered',     label: 'Offer Sent',   dot: '#22C55E', activeBg: '#F0FDF4', activeText: '#15803D' },
  { id: 'rejected',    label: 'Rejected',     dot: '#EF4444', activeBg: '#FEF2F2', activeText: '#DC2626' },
  { id: 'withdrawn',   label: 'Withdrawn',    dot: '#94A3B8', activeBg: '#F8FAFC', activeText: '#475569' },
];

export default function EmployerApplicantsScreen() {
  const insets = useSafeAreaInsets();
  const { job: jobId } = useLocalSearchParams<{ job?: string }>();
  const [activeStatus, setActiveStatus] = useState<ApplicationStatus | 'all'>('all');
  const [selectedApp,  setSelectedApp]  = useState<JobApplicationWithApplicant | null>(null);
  const queryClient = useQueryClient();

  const { data: allApplicants, isLoading: allLoading, error: allError, isFetching: allFetching } = useAllApplicants();
  const { data: jobApplicants, isLoading: jobLoading, error: jobError, isFetching: jobFetching } = useJobApplicants(jobId ?? '');

  const applicants = jobId ? (jobApplicants ?? []) : (allApplicants ?? []);
  const isLoading  = jobId ? jobLoading  : allLoading;
  const error      = jobId ? jobError    : allError;
  const isFetching = jobId ? jobFetching : allFetching;

  const filtered = activeStatus === 'all'
    ? applicants
    : applicants.filter((a) => a.status === activeStatus);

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
      <View style={styles.container}>
        <LinearGradient
          colors={['#0F172A', '#1E3A8A']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.header, { paddingTop: insets.top + rh(12) }]}
        >
          <View style={styles.headerRow}>
            {jobId ? (
              <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
                <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
              </Pressable>
            ) : null}
            <Text style={styles.headerTitle}>Applicants</Text>
          </View>
        </LinearGradient>
        <EmptyState
          icon={<AlertCircle size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load applicants. Pull down to retry."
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
            {jobId ? (
              <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
                <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
              </Pressable>
            ) : null}
            <Text style={styles.headerTitle}>Applicants</Text>
            <View style={styles.headerCountPill}>
              <Text style={styles.headerCountText}>{applicants.length}</Text>
            </View>
          </View>
          {jobId ? (
            <Text style={styles.headerSubtitle} numberOfLines={1}>Job applicants</Text>
          ) : null}
        </View>
      </LinearGradient>

      {/* Pipeline filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.filterRow, { paddingHorizontal: hp() }]}
      >
        {/* All chip */}
        <Pressable
          onPress={() => setActiveStatus('all')}
          style={[styles.filterChip, activeStatus === 'all' && styles.filterChipAllActive]}
        >
          <View style={[styles.filterDot, { backgroundColor: '#0F172A' }]} />
          <Text variant="caption" weight="medium" style={activeStatus === 'all' ? styles.filterTextAllActive : styles.filterText}>
            All
          </Text>
          <View style={[styles.filterCount, activeStatus === 'all' && styles.filterCountAllActive]}>
            <Text style={[styles.filterCountText, activeStatus === 'all' && styles.filterCountTextActive]}>{applicants.length}</Text>
          </View>
        </Pressable>
        {PIPELINE_STATUSES.map((s) => {
          const isActive = activeStatus === s.id;
          const count = statusCounts[s.id] ?? 0;
          return (
            <Pressable
              key={s.id}
              onPress={() => setActiveStatus(s.id)}
              style={[styles.filterChip, styles.filterChipNotFirst, isActive && { backgroundColor: s.activeBg, borderColor: s.dot }]}
            >
              <View style={[styles.filterDot, { backgroundColor: s.dot }]} />
              <Text variant="caption" weight="medium" style={[styles.filterText, isActive && { color: s.activeText }]}>
                {s.label}
              </Text>
              <View style={[styles.filterCount, isActive && { backgroundColor: s.dot }]}>
                <Text style={[styles.filterCountText, isActive && styles.filterCountTextActive]}>{count}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: hp() }}>
          <ListSkeleton count={4} />
        </ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
          }
        >
          {filtered.map((app) => {
            const applicant = app.applicant;
            const cfg = PIPELINE_STATUSES.find((s) => s.id === app.status);
            return (
              <Pressable key={app.id} onPress={() => setSelectedApp(app)}>
                <Card style={styles.appCard}>
                  <View style={styles.appRow}>
                    <Avatar name={applicant?.full_name ?? 'Applicant'} uri={applicant?.avatar_url} size={rw(48)} />
                    <View style={styles.appInfo}>
                      <Text variant="label" weight="semiBold" style={styles.darkText} numberOfLines={1}>
                        {app.job?.title ?? 'Unknown Job'}
                      </Text>
                      <Text variant="caption" style={styles.mutedText} numberOfLines={1}>
                        {applicant?.full_name ?? 'Unknown'}
                      </Text>
                      {applicant?.professional_title ? (
                        <Text variant="caption" style={styles.mutedText} numberOfLines={1}>{applicant.professional_title}</Text>
                      ) : null}
                    </View>
                    <View style={styles.appRight}>
                      {app.match_score ? (
                        <View style={styles.matchScore}>
                          <Star size={rw(13)} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                          <Text variant="label" weight="bold" style={[styles.matchText, { marginLeft: rw(3) }]}>
                            {Math.round(app.match_score)}%
                          </Text>
                        </View>
                      ) : null}
                      <View style={[styles.statusPill, { backgroundColor: cfg?.activeBg ?? '#F1F5F9', marginTop: rh(4) }]}>
                        <View style={[styles.statusDot, { backgroundColor: cfg?.dot ?? '#94A3B8' }]} />
                        <Text style={[styles.statusPillText, { color: cfg?.activeText ?? '#475569' }]}>
                          {cfg?.label ?? app.status}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.appFooter}>
                    <Clock size={rw(12)} color="#CBD5E1" strokeWidth={2} />
                    <Text variant="caption" style={[styles.mutedText, { marginLeft: rw(4) }]}>
                      Applied {new Date(app.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </Text>
                    <ChevronRight size={rw(16)} color="#CBD5E1" strokeWidth={2} />
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Users size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
          title="No applicants yet"
          description="When candidates apply to your jobs, they'll appear here."
        />
      )}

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

function ApplicantDetailModal({
  applicant, onClose, onScheduleInterview,
}: {
  applicant: JobApplicationWithApplicant | null;
  onClose: () => void;
  onScheduleInterview: (app: JobApplicationWithApplicant) => void;
}) {
  const updateStatus   = useUpdateApplicationStatus();
  const toggleBookmark = useToggleCandidateBookmark();
  const [downloadingCv, setDownloadingCv] = useState(false);

  if (!applicant) return null;
  const profile = applicant.applicant;

  const { data: isBookmarked } = useIsCandidateBookmarked(applicant.applicant_id);

  const handleStatusChange = async (status: ApplicationStatus) => {
    try {
      await updateStatus.mutateAsync({
        applicationId: applicant.id,
        status,
        jobTitle:      applicant.job?.title,
        applicantId:   applicant.applicant_id,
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
      if (canOpen) {
        await Linking.openURL(cvUrl);
      } else {
        Alert.alert('Cannot Open', 'Unable to open the CV. The link may have expired.');
      }
    } catch {
      Alert.alert('Error', 'Failed to open CV.');
    } finally {
      setDownloadingCv(false);
    }
  };

  const hasCv = !!(applicant.resume_url ?? profile?.cv_url);

  return (
    <Modal visible={!!applicant} animationType="slide" transparent>
      <View style={modalStyles.overlay}>
        <View style={modalStyles.sheet}>
          {/* Header */}
          <View style={modalStyles.sheetHeader}>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={rw(24)} color="#94A3B8" strokeWidth={2} />
            </Pressable>
            <Text variant="label" weight="semiBold" style={modalStyles.sheetTitle}>Candidate Profile</Text>
            <Pressable onPress={handleBookmark} hitSlop={8}>
              <Star
                size={rw(22)}
                color={isBookmarked ? '#F59E0B' : '#94A3B8'}
                strokeWidth={2}
                fill={isBookmarked ? '#F59E0B' : 'transparent'}
              />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={modalStyles.scrollContent}>
            {/* Profile Header */}
            <LinearGradient
              colors={['#0F172A', '#1E3A8A']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={modalStyles.profileGradient}
            >
              <Avatar name={profile?.full_name ?? 'Applicant'} uri={profile?.avatar_url} size={rw(72)} />
              <Text variant="h4" weight="bold" style={modalStyles.profileName}>{profile?.full_name ?? 'Unknown'}</Text>
              {profile?.professional_title ? (
                <Text variant="body" style={modalStyles.profileTitle}>{profile.professional_title}</Text>
              ) : null}
              <View style={modalStyles.profileMeta}>
                {profile?.email ? (
                  <View style={modalStyles.metaRow}>
                    <Mail size={rw(13)} color="rgba(255,255,255,0.6)" strokeWidth={2} />
                    <Text variant="caption" style={modalStyles.metaText}>{profile.email}</Text>
                  </View>
                ) : null}
                {profile?.location ? (
                  <View style={[modalStyles.metaRow, { marginTop: rh(4) }]}>
                    <MapPin size={rw(13)} color="rgba(255,255,255,0.6)" strokeWidth={2} />
                    <Text variant="caption" style={modalStyles.metaText}>{profile.location}</Text>
                  </View>
                ) : null}
              </View>
              {applicant.match_score ? (
                <View style={modalStyles.matchBadge}>
                  <Star size={rw(15)} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
                  <Text variant="label" weight="bold" style={[modalStyles.matchText, { marginLeft: rw(6) }]}>
                    {Math.round(applicant.match_score)}% Match
                  </Text>
                </View>
              ) : null}
            </LinearGradient>

            {/* About */}
            {profile?.bio ? (
              <View style={modalStyles.section}>
                <Text variant="label" weight="semiBold" style={modalStyles.sectionTitle}>About</Text>
                <Text variant="body" style={modalStyles.bodyText}>{profile.bio}</Text>
              </View>
            ) : null}

            {/* Experience */}
            {profile?.years_of_experience !== null && profile?.years_of_experience !== undefined ? (
              <View style={modalStyles.infoRow}>
                <Briefcase size={rw(16)} color="#94A3B8" strokeWidth={2} />
                <Text variant="body" style={modalStyles.infoText}>
                  {profile.years_of_experience} year{profile.years_of_experience !== 1 ? 's' : ''} of experience
                </Text>
              </View>
            ) : null}

            {/* Application Info */}
            <View style={modalStyles.section}>
              <Text variant="label" weight="semiBold" style={modalStyles.sectionTitle}>Application</Text>
              <View style={modalStyles.appInfoBox}>
                <View style={modalStyles.appInfoRow}>
                  <Text variant="caption" style={modalStyles.appInfoLabel}>Position</Text>
                  <Text variant="caption" style={modalStyles.appInfoValue} numberOfLines={1}>{applicant.job?.title ?? '—'}</Text>
                </View>
                <View style={modalStyles.appInfoRow}>
                  <Text variant="caption" style={modalStyles.appInfoLabel}>Applied</Text>
                  <Text variant="caption" style={modalStyles.appInfoValue}>
                    {new Date(applicant.created_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                  </Text>
                </View>
                <View style={modalStyles.appInfoRow}>
                  <Text variant="caption" style={modalStyles.appInfoLabel}>Status</Text>
                  {(() => { const cfg = PIPELINE_STATUSES.find((s) => s.id === applicant.status); return (
                    <View style={[modalStyles.statusPillSm, { backgroundColor: cfg?.activeBg ?? '#F1F5F9' }]}>
                      <View style={[modalStyles.statusDotSm, { backgroundColor: cfg?.dot ?? '#94A3B8' }]} />
                      <Text style={[modalStyles.statusPillSmText, { color: cfg?.activeText ?? '#475569' }]}>{cfg?.label ?? applicant.status}</Text>
                    </View>
                  ); })()}
                </View>
              </View>
            </View>

            {/* Cover Letter */}
            {applicant.cover_letter ? (
              <View style={modalStyles.section}>
                <Text variant="label" weight="semiBold" style={modalStyles.sectionTitle}>Cover Letter</Text>
                <Text variant="body" style={modalStyles.bodyText}>{applicant.cover_letter}</Text>
              </View>
            ) : null}

            {/* CV Download */}
            <Pressable
              onPress={handleDownloadCv}
              style={modalStyles.cvBtnWrap}
              disabled={!hasCv || downloadingCv}
            >
              {hasCv ? (
                <LinearGradient
                  colors={['#1D4ED8', '#2563EB']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={modalStyles.cvBtn}
                >
                  <Download size={rw(18)} color="#fff" strokeWidth={2} />
                  <Text variant="label" weight="medium" style={[modalStyles.cvBtnText, { marginLeft: rw(8) }]}>
                    {downloadingCv ? 'Opening...' : 'View / Download CV'}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={[modalStyles.cvBtn, modalStyles.cvBtnDisabled]}>
                  <Download size={rw(18)} color="#94A3B8" strokeWidth={2} />
                  <Text variant="label" weight="medium" style={[modalStyles.cvBtnTextDisabled, { marginLeft: rw(8) }]}>No CV uploaded</Text>
                </View>
              )}
            </Pressable>

            {/* Status Actions */}
            <View style={modalStyles.section}>
              <Text variant="label" weight="semiBold" style={modalStyles.sectionTitle}>Update Status</Text>
              <View style={modalStyles.actionGrid}>
                {([
                  { onPress: () => handleStatusChange('shortlisted'), bg: '#FFFBEB', icon: <CheckCircle2 size={rw(18)} color="#F59E0B" strokeWidth={2} />, label: 'Shortlist',    ts: modalStyles.actionTextWarning },
                  { onPress: () => handleStatusChange('reviewed'),    bg: '#F1F5F9', icon: <FileText    size={rw(18)} color="#64748B" strokeWidth={2} />, label: 'Review',      ts: modalStyles.actionTextNeutral },
                  { onPress: () => onScheduleInterview(applicant),    bg: '#EFF6FF', icon: <Calendar    size={rw(18)} color="#2563EB" strokeWidth={2} />, label: 'Interview',   ts: modalStyles.actionTextPrimary },
                  { onPress: () => handleStatusChange('offered'),     bg: '#F0FDF4', icon: <CheckCircle2 size={rw(18)} color="#22C55E" strokeWidth={2} />, label: 'Offer',       ts: modalStyles.actionTextSuccess },
                  { onPress: () => handleStatusChange('rejected'),    bg: '#FEF2F2', icon: <XCircle     size={rw(18)} color="#EF4444" strokeWidth={2} />, label: 'Reject',      ts: modalStyles.actionTextDanger },
                  { onPress: () => router.push(`/profile/${applicant.applicant_id}`), bg: '#F8FAFC', icon: <Users size={rw(18)} color="#64748B" strokeWidth={2} />, label: 'Full Profile', ts: modalStyles.actionTextNeutral },
                ] as const).map((item, i) => (
                  <Pressable
                    key={i}
                    onPress={item.onPress}
                    style={[modalStyles.actionBtn, { backgroundColor: item.bg, marginLeft: i % 3 !== 0 ? rw(8) : 0, marginBottom: rh(8) }]}
                  >
                    {item.icon}
                    <Text variant="caption" weight="medium" style={[item.ts, { marginTop: rh(4) }]}>{item.label}</Text>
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

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:          { paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerRow:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft:      { flexDirection: 'row', alignItems: 'center', flex: 1 },
  headerBack: {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  headerTitle:     { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },
  headerCountPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: rw(10), paddingHorizontal: rw(8), paddingVertical: rh(2),
    marginLeft: rw(8),
  },
  headerCountText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  headerSubtitle:  { fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: '400' },
  filterRow:            { paddingVertical: rh(12) },
  filterChip:           { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(10), paddingVertical: rh(7), borderRadius: rw(20), backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipNotFirst:   { marginLeft: rw(8) },
  filterChipAllActive:  { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterDot:            { width: rw(7), height: rw(7), borderRadius: rw(4), marginRight: rw(5) },
  filterText:           { color: '#64748B' },
  filterTextAllActive:  { color: '#fff' },
  filterCount:          { marginLeft: rw(5), backgroundColor: '#E2E8F0', borderRadius: rw(8), paddingHorizontal: rw(5), paddingVertical: rh(1) },
  filterCountAllActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  filterCountText:      { fontSize: 10, fontWeight: '700', color: '#64748B' },
  filterCountTextActive:{ color: '#fff' },
  scroll:          { paddingTop: rh(4), paddingBottom: rh(32) },
  mutedText:       { color: '#94A3B8' },
  darkText:        { color: '#0F172A' },
  appCard:         { marginBottom: rh(10) },
  appRow:          { flexDirection: 'row', alignItems: 'center' },
  appInfo:         { flex: 1, marginLeft: rw(12) },
  appRight:        { alignItems: 'flex-end' },
  matchScore:       { flexDirection: 'row', alignItems: 'center' },
  matchText:        { color: '#D97706' },
  statusPill:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(3), borderRadius: rw(10) },
  statusDot:        { width: rw(6), height: rw(6), borderRadius: rw(3), marginRight: rw(4) },
  statusPillText:   { fontSize: 11, fontWeight: '600' },
  appFooter:        { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), paddingTop: rh(10), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
});

const modalStyles = StyleSheet.create({
  overlay:          { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:            { backgroundColor: '#fff', borderTopLeftRadius: rw(24), borderTopRightRadius: rw(24), paddingHorizontal: hp(), paddingTop: rh(16), maxHeight: '92%' },
  sheetHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(16) },
  sheetTitle:       { color: '#0F172A' },
  scrollContent:    { paddingBottom: rh(32) },

  profileGradient:  { alignItems: 'center', paddingVertical: rh(24), paddingHorizontal: hp(), marginHorizontal: -hp(), marginBottom: rh(16) },
  profileName:      { color: '#fff', marginTop: rh(12) },
  profileTitle:     { color: 'rgba(255,255,255,0.7)', marginTop: rh(4) },
  profileMeta:      { marginTop: rh(8), alignItems: 'center' },
  metaRow:          { flexDirection: 'row', alignItems: 'center' },
  metaText:         { color: 'rgba(255,255,255,0.7)', marginLeft: rw(4) },
  matchBadge:       { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), paddingHorizontal: rw(14), paddingVertical: rh(6), borderRadius: rw(16), backgroundColor: 'rgba(245,158,11,0.2)', borderWidth: 1, borderColor: 'rgba(245,158,11,0.4)' },
  matchText:        { color: '#FCD34D' },

  section:          { marginBottom: rh(16) },
  sectionTitle:     { color: '#0F172A', marginBottom: rh(8) },
  bodyText:         { color: '#374151', lineHeight: rh(22) },
  infoRow:          { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  infoText:         { color: '#374151', marginLeft: rw(8) },

  appInfoBox:       { backgroundColor: '#F8FAFC', borderRadius: rw(12), padding: rw(12) },
  appInfoRow:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: rh(8) },
  appInfoLabel:     { color: '#94A3B8' },
  appInfoValue:     { color: '#374151', flex: 1, textAlign: 'right' },
  statusPillSm:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(3), borderRadius: rw(10) },
  statusDotSm:      { width: rw(6), height: rw(6), borderRadius: rw(3), marginRight: rw(4) },
  statusPillSmText: { fontSize: 11, fontWeight: '600' },

  cvBtnWrap:        { marginBottom: rh(16) },
  cvBtn:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: rh(14), borderRadius: rw(12) },
  cvBtnDisabled:    { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  cvBtnText:        { color: '#fff' },
  cvBtnTextDisabled:{ color: '#94A3B8' },

  actionGrid:       { flexDirection: 'row', flexWrap: 'wrap' },
  actionBtn:        { width: '31%', alignItems: 'center', paddingVertical: rh(12), borderRadius: rw(12) },
  actionTextWarning:{ color: '#B45309' },
  actionTextNeutral:{ color: '#475569' },
  actionTextPrimary:{ color: '#1D4ED8' },
  actionTextSuccess:{ color: '#15803D' },
  actionTextDanger: { color: '#DC2626' },
});
