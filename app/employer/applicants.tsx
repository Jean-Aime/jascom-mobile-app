import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Modal, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Users, ChevronRight, Star, Download, FileText, X,
  CheckCircle2, XCircle, Calendar, Briefcase, AlertCircle,
} from 'lucide-react-native';
import { useAllApplicants, useJobApplicants, useUpdateApplicationStatus, useToggleCandidateBookmark, useIsCandidateBookmarked } from '@/src/hooks/useEmployer';
import type { ApplicationStatus, JobApplicationWithApplicant } from '@/src/types';

const pipelineStatuses: { id: ApplicationStatus; label: string; variant: 'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'secondary' }[] = [
  { id: 'submitted', label: 'Submitted', variant: 'primary' },
  { id: 'reviewed', label: 'Under Review', variant: 'neutral' },
  { id: 'shortlisted', label: 'Shortlisted', variant: 'accent' },
  { id: 'interview', label: 'Interview', variant: 'secondary' },
  { id: 'offered', label: 'Offer Sent', variant: 'success' },
  { id: 'rejected', label: 'Rejected', variant: 'danger' },
  { id: 'withdrawn', label: 'Withdrawn', variant: 'neutral' },
];

const statusVariants: Record<ApplicationStatus, 'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'secondary'> = {
  submitted: 'primary',
  reviewed: 'neutral',
  shortlisted: 'accent',
  interview: 'secondary',
  offered: 'success',
  rejected: 'danger',
  withdrawn: 'neutral',
};

export default function EmployerApplicantsScreen() {
  const { job: jobId } = useLocalSearchParams<{ job?: string }>();
  const [activeStatus, setActiveStatus] = useState<ApplicationStatus | 'all'>('all');
  const [selectedApp, setSelectedApp] = useState<JobApplicationWithApplicant | null>(null);

  const { data: allApplicants, isLoading: allLoading, error: allError } = useAllApplicants();
  const { data: jobApplicants, isLoading: jobLoading, error: jobError } = useJobApplicants(jobId ?? '');

  const applicants = jobId ? (jobApplicants ?? []) : (allApplicants ?? []);
  const isLoading = jobId ? jobLoading : allLoading;
  const error = jobId ? jobError : allError;

  const filtered = activeStatus === 'all' ? applicants : applicants.filter((a) => a.status === activeStatus);

  const statusCounts = applicants.reduce((acc, a) => {
    acc[a.status] = (acc[a.status] ?? 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Applicants" subtitle="Manage candidates" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load applicants." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Applicants" subtitle={jobId ? 'Job applicants' : 'All candidates'} showActions />

      {/* Pipeline filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
        <Pressable onPress={() => setActiveStatus('all')} style={[styles.filterChip, activeStatus === 'all' && styles.filterChipActive]}>
          <Text variant="caption" weight="medium" className={activeStatus === 'all' ? 'text-primary-600' : 'text-neutral-500'}>All ({applicants.length})</Text>
        </Pressable>
        {pipelineStatuses.map((s) => (
          <Pressable key={s.id} onPress={() => setActiveStatus(s.id)} style={[styles.filterChip, activeStatus === s.id && styles.filterChipActive]}>
            <Text variant="caption" weight="medium" className={activeStatus === s.id ? 'text-primary-600' : 'text-neutral-500'}>{s.label} ({statusCounts[s.id] ?? 0})</Text>
          </Pressable>
        ))}
      </ScrollView>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : filtered.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {filtered.map((app) => {
            const applicant = app.applicant;
            return (
              <Pressable key={app.id} onPress={() => setSelectedApp(app)}>
                <Card className="mb-3">
                  <View style={styles.appRow}>
                    <Avatar name={applicant?.full_name ?? 'Applicant'} uri={applicant?.avatar_url} size={48} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{applicant?.full_name ?? 'Unknown'}</Text>
                      <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{app.job?.title ?? 'Unknown Job'}</Text>
                      {applicant?.professional_title ? <Text variant="caption" className="text-neutral-400">{applicant.professional_title}</Text> : null}
                    </View>
                    <View style={styles.rightCol}>
                      {app.match_score ? (
                        <View style={styles.matchScore}><Star size={14} color="#F59E0B" strokeWidth={2} fill="#F59E0B" /><Text variant="label" weight="bold" className="text-warning-600">{Math.round(app.match_score)}%</Text></View>
                      ) : null}
                      <Badge variant={statusVariants[app.status]}>{app.status}</Badge>
                    </View>
                  </View>
                  <View style={styles.appMeta}>
                    <Text variant="caption" className="text-neutral-400">Applied {new Date(app.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</Text>
                    <ChevronRight size={16} color="#CBD5E1" strokeWidth={2} />
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Users size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No applicants yet"
          description="When candidates apply to your jobs, they'll appear here."
        />
      )}

      {/* Applicant Detail Modal */}
      <ApplicantDetailModal applicant={selectedApp} onClose={() => setSelectedApp(null)} onScheduleInterview={(app) => { setSelectedApp(null); router.push(`/employer/interview-schedule?appId=${app.id}&candidateId=${app.applicant_id}`); }} />
    </View>
  );
}

function ApplicantDetailModal({ applicant, onClose, onScheduleInterview }: {
  applicant: JobApplicationWithApplicant | null;
  onClose: () => void;
  onScheduleInterview: (app: JobApplicationWithApplicant) => void;
}) {
  const updateStatus = useUpdateApplicationStatus();
  const toggleBookmark = useToggleCandidateBookmark();

  if (!applicant) return null;
  const profile = applicant.applicant;

  const { data: isBookmarked } = useIsCandidateBookmarked(applicant.applicant_id);

  const handleStatusChange = async (status: ApplicationStatus) => {
    try {
      await updateStatus.mutateAsync({ applicationId: applicant.id, status });
      Alert.alert('Updated', `Candidate status changed to ${status}.`);
      onClose();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update');
    }
  };

  const handleBookmark = async () => {
    try {
      await toggleBookmark.mutateAsync({ candidateId: applicant.applicant_id, isBookmarked: !!isBookmarked });
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to bookmark');
    }
  };

  return (
    <Modal visible={!!applicant} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Pressable onPress={onClose} hitSlop={8}><X size={24} color="#94A3B8" strokeWidth={2} /></Pressable>
            <Pressable onPress={handleBookmark} hitSlop={8}>
              <Star size={22} color={isBookmarked ? '#F59E0B' : '#94A3B8'} strokeWidth={2} fill={isBookmarked ? '#F59E0B' : 'transparent'} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
            {/* Profile header */}
            <View style={styles.profileHeader}>
              <Avatar name={profile?.full_name ?? 'Applicant'} uri={profile?.avatar_url} size={72} />
              <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">{profile?.full_name ?? 'Unknown'}</Text>
              {profile?.professional_title ? <Text variant="body" className="text-neutral-500">{profile.professional_title}</Text> : null}
              <Text variant="caption" className="text-neutral-400">{profile?.email}</Text>
              {profile?.location ? <Text variant="caption" className="text-neutral-400">{profile.location}</Text> : null}
              {applicant.match_score ? (
                <View style={styles.matchBadge}><Star size={16} color="#F59E0B" strokeWidth={2} fill="#F59E0B" /><Text variant="label" weight="bold" className="text-warning-600 ml-1">{Math.round(applicant.match_score)}% Match</Text></View>
              ) : null}
            </View>

            {/* About */}
            {profile?.bio ? (
              <View style={styles.detailSection}>
                <Text variant="label" weight="semiBold" className="text-neutral-900 mb-1">About</Text>
                <Text variant="body" className="text-neutral-600">{profile.bio}</Text>
              </View>
            ) : null}

            {/* Experience */}
            {profile?.years_of_experience !== null && profile?.years_of_experience !== undefined ? (
              <View style={styles.detailRow}>
                <Briefcase size={16} color="#94A3B8" strokeWidth={2} />
                <Text variant="body" className="text-neutral-700 ml-2">{profile.years_of_experience} years of experience</Text>
              </View>
            ) : null}

            {/* Skills */}
            {profile?.professional_title ? (
              <View style={styles.detailSection}>
                <Text variant="label" weight="semiBold" className="text-neutral-900 mb-2">Skills</Text>
                <Text variant="body" className="text-neutral-600">{profile.professional_title}</Text>
              </View>
            ) : null}

            {/* Application info */}
            <View style={styles.detailSection}>
              <Text variant="label" weight="semiBold" className="text-neutral-900 mb-1">Application</Text>
              <Text variant="caption" className="text-neutral-500">Applied for: {applicant.job?.title}</Text>
              <Text variant="caption" className="text-neutral-500">Applied on: {new Date(applicant.created_at).toLocaleDateString()}</Text>
              <Text variant="caption" className="text-neutral-500">Current status: <Badge variant={statusVariants[applicant.status]}>{applicant.status}</Badge></Text>
            </View>

            {/* Cover letter */}
            {applicant.cover_letter ? (
              <View style={styles.detailSection}>
                <Text variant="label" weight="semiBold" className="text-neutral-900 mb-1">Cover Letter</Text>
                <Text variant="body" className="text-neutral-600">{applicant.cover_letter}</Text>
              </View>
            ) : null}

            {/* CV */}
            {applicant.resume_url || profile?.cv_url ? (
              <Pressable style={styles.cvBtn}>
                <Download size={18} color="#2563EB" strokeWidth={2} />
                <Text variant="label" weight="medium" className="text-primary-600 ml-2">Download CV</Text>
              </Pressable>
            ) : null}

            {/* Actions */}
            <View style={styles.actionsSection}>
              <Text variant="label" weight="semiBold" className="text-neutral-900 mb-2">Update Status</Text>
              <View style={styles.actionGrid}>
                <Pressable onPress={() => handleStatusChange('shortlisted')} style={[styles.actionBtn, { backgroundColor: '#FFFBEB' }]}>
                  <CheckCircle2 size={16} color="#F59E0B" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-warning-700 mt-1">Shortlist</Text>
                </Pressable>
                <Pressable onPress={() => handleStatusChange('reviewed')} style={[styles.actionBtn, { backgroundColor: '#F1F5F9' }]}>
                  <FileText size={16} color="#64748B" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-neutral-700 mt-1">Review</Text>
                </Pressable>
                <Pressable onPress={() => onScheduleInterview(applicant)} style={[styles.actionBtn, { backgroundColor: '#EFF6FF' }]}>
                  <Calendar size={16} color="#2563EB" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-primary-700 mt-1">Interview</Text>
                </Pressable>
                <Pressable onPress={() => handleStatusChange('offered')} style={[styles.actionBtn, { backgroundColor: '#F0FDF4' }]}>
                  <CheckCircle2 size={16} color="#22C55E" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-success-700 mt-1">Offer</Text>
                </Pressable>
                <Pressable onPress={() => handleStatusChange('rejected')} style={[styles.actionBtn, { backgroundColor: '#FEF2F2' }]}>
                  <XCircle size={16} color="#EF4444" strokeWidth={2} />
                  <Text variant="caption" weight="medium" className="text-danger-500 mt-1">Reject</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  filterChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  appRow: { flexDirection: 'row', alignItems: 'center' },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  matchScore: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  appMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  profileHeader: { alignItems: 'center', marginBottom: 16 },
  matchBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#FFFBEB' },
  detailSection: { marginBottom: 16 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cvBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', marginBottom: 16 },
  actionsSection: { marginTop: 8 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: { width: '31%', alignItems: 'center', paddingVertical: 12, borderRadius: 12, gap: 2 },
});
