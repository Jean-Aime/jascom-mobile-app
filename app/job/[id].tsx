import { useState, useEffect } from 'react';
import { View, ScrollView, Pressable, StyleSheet, Alert, Modal } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, MapPin, DollarSign, Briefcase, Users,
  Bookmark, Share2, CheckCircle2, Clock, TrendingUp,
  Calendar, Gift, AlertCircle, Flag,
} from 'lucide-react-native';
import { useJobById, useTrackJobView, useApplyToJob, useHasApplied, useIsBookmarked, useToggleBookmark } from '@/src/hooks/useJobSeeker';
import { useAuthStore } from '@/src/store/authStore';
import { useProfileStrength } from '@/src/hooks/useJobSeekerV2';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { ReportModal } from '@/src/components/feedback/ReportModal';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Share, Alert as RNAlert } from 'react-native';

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: job, isLoading } = useJobById(id);
  const trackView = useTrackJobView();
  const applyToJob = useApplyToJob();
  const { data: hasApplied } = useHasApplied(id);
  const { data: isBookmarked } = useIsBookmarked(id, 'job');
  const toggleBookmark = useToggleBookmark();
  const profile = useAuthStore((s) => s.profile);
  const isGuest = useAuthStore((s) => s.isGuest);
  const { data: strength } = useProfileStrength();
  const canApply = strength?.canApply ?? false;

  // Pre-fill cover letter from profile summary + headline
  const defaultCoverLetter = profile?.professional_summary
    ? `Dear Hiring Manager,\n\nI am ${profile.full_name ?? 'a candidate'}, ${profile.professional_title ?? 'a professional'} with ${profile.years_of_experience ?? 0} year(s) of experience.\n\n${profile.professional_summary}\n\nI am excited about this opportunity and believe my skills make me a strong fit for this role.\n\nBest regards,\n${profile.full_name ?? ''}`
    : '';

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showReport, setShowReport] = useState(false);

  // Track job view (once when job loads)
  useEffect(() => {
    if (job?.id && !isLoading) {
      trackView.mutate(job.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id, isLoading]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
          <ListSkeleton count={5} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!job) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <View style={styles.errorWrap}>
          <Text variant="h4" weight="bold" className="text-neutral-900">Job not found</Text>
          <Button variant="primary" className="mt-4" onPress={() => router.back()}>Go back</Button>
        </View>
      </SafeAreaView>
    );
  }

  const company = job.company;
  const matchScore = profile?.professional_title
    ? Math.min(95, 60 + (job.skills.filter(s => profile.professional_title?.toLowerCase().includes(s.toLowerCase().split(' ')[0])).length * 10))
    : null;

  const handleApply = async () => {
    if (isGuest) {
      setShowApplyModal(false);
      setShowGuestModal(true);
      return;
    }
    // Frontend gate — redirect to apply-check if requirements not met
    if (!canApply) {
      setShowApplyModal(false);
      router.push('/job-seeker/apply-check');
      return;
    }
    try {
      await applyToJob.mutateAsync({
        jobId: job!.id,
        coverLetter: coverLetter || undefined,
        resumeUrl: profile?.cv_url ?? undefined,
      });
      setShowApplyModal(false);
      setCoverLetter('');
      Alert.alert('Success', 'Your application has been submitted!');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to apply';
      if (msg.includes('duplicate') || msg.includes('unique')) {
        Alert.alert('Already Applied', 'You have already applied for this job.');
      } else if (msg.includes('APPLY_GATE_FAILED')) {
        // Backend gate triggered — redirect to apply-check
        setShowApplyModal(false);
        Alert.alert(
          'Profile Incomplete',
          'Your profile does not meet all requirements. Complete your profile first.',
          [{ text: 'View Requirements', onPress: () => router.push('/job-seeker/apply-check') }],
        );
      } else if (msg.includes('JOB_NOT_OPEN')) {
        Alert.alert('Job Closed', 'This job is no longer accepting applications.');
      } else {
        Alert.alert('Error', msg);
      }
    }
  };

  // Open apply modal — gate check first
  const handleOpenApplyModal = () => {
    if (isGuest) { setShowGuestModal(true); return; }
    if (!canApply) { router.push('/job-seeker/apply-check'); return; }
    // Pre-fill cover letter on first open
    if (!coverLetter) setCoverLetter(defaultCoverLetter);
    setShowApplyModal(true);
  };

  const handleBookmark = async () => {
    if (isGuest) {
      setShowGuestModal(true);
      return;
    }
    try {
      await toggleBookmark.mutateAsync({
        targetId: job.id,
        targetType: 'job',
        isBookmarked: !!isBookmarked,
      });
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to toggle bookmark');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={styles.headerActions}>
          <Pressable onPress={handleBookmark} hitSlop={8}>
            <Bookmark size={22} color={isBookmarked ? '#2563EB' : '#475569'} strokeWidth={2} fill={isBookmarked ? '#2563EB' : 'transparent'} />
          </Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => setShowReport(true)}>
            <Flag size={20} color="#475569" strokeWidth={2} />
          </Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => {
            Share.share({ message: `${job.title} at ${company?.name ?? 'JACOM CONNECT'}${job.location ? ` — ${job.location}` : ''}` });
          }}>
            <Share2 size={20} color="#475569" strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Title section */}
        <Text variant="h2" weight="bold" className="text-neutral-900 mt-4">{job.title}</Text>
        <Pressable onPress={() => company ? router.push(`/company/${company.id}`) : undefined} style={styles.companyRow}>
          <Avatar name={company?.name ?? 'Company'} uri={company?.logo_url} size={40} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text variant="label" weight="semiBold" className="text-neutral-900">{company?.name}</Text>
            <View style={styles.metaRow}>
              {job.location ? <><MapPin size={13} color="#94A3B8" strokeWidth={2} /><Text variant="caption" className="text-neutral-500 ml-1">{job.location}</Text></> : null}
              <Text variant="caption" className="text-neutral-300"> · </Text>
              <Text variant="caption" className="text-neutral-500">{job.application_count} applicants</Text>
            </View>
          </View>
        </Pressable>

        {/* Badges */}
        <View style={styles.badges}>
          <Badge variant="primary">{job.job_type.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</Badge>
          {job.is_remote ? <Badge variant="success">Remote</Badge> : null}
          {company?.verification_status === 'verified' ? <Badge variant="accent"><CheckCircle2 size={12} color="#B45309" strokeWidth={2.5} /> Verified</Badge> : null}
        </View>

        {/* Match Score */}
        {matchScore !== null ? (
          <Card className="mt-5 flex-row items-center" padded={false}>
            <View style={styles.matchScoreWrap}>
              <TrendingUp size={24} color="#22C55E" strokeWidth={2} />
              <Text variant="h3" weight="bold" className="text-success-600 ml-2">{matchScore}%</Text>
            </View>
            <Text variant="label" className="text-neutral-600 ml-3 flex-1">Match score based on your profile</Text>
          </Card>
        ) : null}

        {/* Salary card */}
        {job.salary_min ? (
          <Card className="mt-5 flex-row items-center justify-around">
            <View style={styles.statItem}>
              <DollarSign size={20} color="#2563EB" strokeWidth={2} />
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">${(job.salary_min / 1000).toFixed(0)}k</Text>
              <Text variant="caption" className="text-neutral-500">Min salary</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <DollarSign size={20} color="#14B8A6" strokeWidth={2} />
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">${(job.salary_max! / 1000).toFixed(0)}k</Text>
              <Text variant="caption" className="text-neutral-500">Max salary</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statItem}>
              <Users size={20} color="#F59E0B" strokeWidth={2} />
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{job.application_count}</Text>
              <Text variant="caption" className="text-neutral-500">Applicants</Text>
            </View>
          </Card>
        ) : null}

        {/* Posted date & deadline */}
        <View style={styles.dateRow}>
          <View style={styles.dateItem}>
            <Clock size={14} color="#94A3B8" strokeWidth={2} />
            <Text variant="caption" className="text-neutral-500 ml-1">Posted {new Date(job.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
          </View>
          {job.deadline ? (
            <View style={styles.dateItem}>
              <Calendar size={14} color="#EF4444" strokeWidth={2} />
              <Text variant="caption" className="text-danger-500 ml-1">Deadline: {new Date(job.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
            </View>
          ) : null}
        </View>

        {/* Description */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-2">About the role</Text>
        <Text variant="body" className="text-neutral-600 leading-6">{job.description}</Text>

        {/* Requirements */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Requirements</Text>
        {job.requirements.map((req, i) => (
          <View key={i} style={styles.reqRow}>
            <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
            <Text variant="body" className="text-neutral-700 ml-3 flex-1">{req}</Text>
          </View>
        ))}

        {/* Benefits */}
        {job.benefits && job.benefits.length > 0 ? (
          <>
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Benefits</Text>
            {job.benefits.map((benefit, i) => (
              <View key={i} style={styles.reqRow}>
                <Gift size={18} color="#F59E0B" strokeWidth={2} />
                <Text variant="body" className="text-neutral-700 ml-3 flex-1">{benefit}</Text>
              </View>
            ))}
          </>
        ) : null}

        {/* Skills */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Skills</Text>
        <View style={styles.skillsWrap}>
          {job.skills.map((skill) => (
            <View key={skill} style={styles.skillChip}><Text variant="caption" weight="medium" className="text-primary-700">{skill}</Text></View>
          ))}
        </View>
      </ScrollView>

      {/* Bottom action bar */}
      <View style={styles.bottomBar}>
        {hasApplied ? (
          <View style={styles.appliedBanner}>
            <CheckCircle2 size={20} color="#22C55E" strokeWidth={2} />
            <Text variant="label" weight="medium" className="text-success-700 ml-2">Application submitted</Text>
          </View>
        ) : isGuest ? (
          <Pressable
            style={styles.guestApplyBtn}
            onPress={() => setShowGuestModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Sign in to apply for this job"
          >
            <View style={styles.guestApplyInner}>
              <Text variant="label" weight="semiBold" style={{ color: '#fff' }}>Apply Now</Text>
              <View style={styles.guestApplyLock}>
                <AlertCircle size={14} color="#fff" strokeWidth={2} />
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.85)', marginLeft: 4 }}>Sign in required</Text>
              </View>
            </View>
          </Pressable>
        ) : !canApply ? (
          <Pressable
            style={[styles.guestApplyBtn, { backgroundColor: '#D97706' }]}
            onPress={() => router.push('/job-seeker/apply-check')}
            accessibilityRole="button"
            accessibilityLabel="Complete your profile to apply"
          >
            <View style={styles.guestApplyInner}>
              <Text variant="label" weight="semiBold" style={{ color: '#fff' }}>Complete Profile to Apply</Text>
              <View style={styles.guestApplyLock}>
                <AlertCircle size={14} color="#fff" strokeWidth={2} />
                <Text variant="caption" style={{ color: 'rgba(255,255,255,0.85)', marginLeft: 4 }}>Profile incomplete</Text>
              </View>
            </View>
          </Pressable>
        ) : (
          <Button variant="primary" size="lg" className="flex-1" loading={applyToJob.isPending} onPress={handleOpenApplyModal}>
            <Text variant="label" weight="semiBold" className="text-white">Apply Now</Text>
          </Button>
        )}
      </View>

      {/* Apply Modal */}
      <Modal visible={showApplyModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="h4" weight="bold" className="text-neutral-900">Apply for {job.title}</Text>
              <Pressable onPress={() => setShowApplyModal(false)} hitSlop={8}>
                <Text variant="label" className="text-neutral-400">Cancel</Text>
              </Pressable>
            </View>

            <Text variant="body" className="text-neutral-500 mb-4">Edit your cover letter below. Your CV from your profile will be attached automatically.</Text>

            {profile?.cv_url ? (
              <View style={styles.cvBanner}>
                <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                <Text variant="caption" className="text-success-700 ml-2">Your CV will be attached</Text>
              </View>
            ) : (
              <View style={styles.cvWarning}>
                <AlertCircle size={16} color="#F59E0B" strokeWidth={2} />
                <Text variant="caption" className="text-warning-700 ml-2 flex-1">No CV on profile. Upload one in profile setup for better results.</Text>
              </View>
            )}

            <Input
              label="Cover Letter"
              placeholder="Tell the employer why you're a great fit..."
              value={coverLetter}
              onChangeText={setCoverLetter}
              multiline
              numberOfLines={6}
              style={{ minHeight: 140 }}
            />

            <Button variant="primary" size="lg" className="w-full mt-4" loading={applyToJob.isPending} onPress={handleApply}>
              <Text variant="label" weight="semiBold" className="text-white">Submit Application</Text>
            </Button>
          </View>
        </View>
      </Modal>

      <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Apply" message="Create an account to apply for jobs, save bookmarks, and track your applications." action="apply" />
      <ReportModal visible={showReport} onClose={() => setShowReport(false)} targetType="job" targetId={job.id} targetLabel="Job" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  companyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  badges: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  matchScoreWrap: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  statItem: { alignItems: 'center', flex: 1 },
  divider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  dateRow: { flexDirection: 'row', gap: 16, marginTop: 16 },
  dateItem: { flexDirection: 'row', alignItems: 'center' },
  reqRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EFF6FF' },
  bottomBar: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  appliedBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4' },
  guestApplyBtn: { flex: 1, backgroundColor: '#2563EB', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 20, opacity: 0.9 },
  guestApplyInner: { alignItems: 'center', gap: 4 },
  guestApplyLock: { flexDirection: 'row', alignItems: 'center' },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cvBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16 },
  cvWarning: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A', marginBottom: 16 },
});
