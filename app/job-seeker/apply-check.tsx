import { View, ScrollView, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import {
  CheckCircle2, AlertCircle, ArrowLeft,
  ArrowRight, Target, Lock,
  Mail, Phone, Camera, Briefcase, FileText,
  Wrench, GraduationCap, Upload, Settings,
} from 'lucide-react-native';
import { useProfileStrength } from '@/src/hooks/useJobSeekerV2';
import { rw, rh, rf, hp, gap, btnH, iconSz, isTablet } from '@/src/utils/responsive';

// Per-requirement metadata: why it matters + which icon to show
const REQUIREMENT_META: Record<string, {
  description: string;
  icon: React.ComponentType<{ size: number; color: string; strokeWidth: number }>;
  wizardStep?: string; // deep-link step key for profile-wizard
}> = {
  email_verified: {
    icon: Mail,
    description: 'Employers need a verified email to contact you about your application.',
  },
  phone_verified: {
    icon: Phone,
    description: 'A verified phone number lets employers reach you quickly for interviews.',
  },
  avatar: {
    icon: Camera,
    description: 'Profiles with a photo get 3× more views. Employers trust faces.',
    wizardStep: 'documents',
  },
  headline: {
    icon: Briefcase,
    description: 'Your professional headline is the first thing employers see on your application.',
    wizardStep: 'professional',
  },
  summary: {
    icon: FileText,
    description: 'A summary of at least 50 characters helps employers understand your background quickly.',
    wizardStep: 'professional',
  },
  skills: {
    icon: Wrench,
    description: 'At least 3 skills are required so employers can match you to the right roles.',
    wizardStep: 'skills',
  },
  education: {
    icon: GraduationCap,
    description: 'Most employers require at least one education record to verify your qualifications.',
    wizardStep: 'education',
  },
  cv: {
    icon: Upload,
    description: 'Your CV is attached to every application you submit. It must be uploaded first.',
    wizardStep: 'documents',
  },
  preferences: {
    icon: Settings,
    description: 'Job preferences help us match you to roles that fit your goals and availability.',
    wizardStep: 'preferences',
  },
};

export default function ApplyCheckScreen() {
  const { data: strength, isLoading } = useProfileStrength();

  const requirements = strength?.missing ?? [];
  const canApply     = strength?.canApply ?? false;
  const score        = strength?.score ?? 0;

  const completed = requirements.filter((r) => r.completed);
  const pending   = requirements.filter((r) => !r.completed);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={20} color="#334155" strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle}>Application Readiness</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Loading skeleton */}
        {isLoading && (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Checking your profile…</Text>
          </View>
        )}

        {/* Hero — only shown once data is ready */}
        {!isLoading && <View style={[styles.heroCard, canApply ? styles.heroCardReady : styles.heroCardPending]}>
          <View style={[styles.heroIcon, canApply ? styles.heroIconReady : styles.heroIconPending]}>
            {canApply
              ? <CheckCircle2 size={36} color="#22C55E" strokeWidth={1.5} />
              : <Target size={36} color="#D97706" strokeWidth={1.5} />}
          </View>
          <Text style={[styles.heroTitle, canApply ? { color: '#14532D' } : { color: '#92400E' }]}>
            {canApply ? 'Ready to Apply!' : 'Almost Ready'}
          </Text>
          <Text style={[styles.heroSub, canApply ? { color: '#166534' } : { color: '#B45309' }]}>
            {canApply
              ? 'Your profile meets all requirements. Start applying for jobs now.'
              : `Complete ${pending.length} more item${pending.length !== 1 ? 's' : ''} to unlock job applications.`}
          </Text>
          <View style={styles.scoreRow}>
            <Text style={styles.scoreLabel}>Profile Strength</Text>
            <Text style={[styles.scoreValue, { color: canApply ? '#22C55E' : '#D97706' }]}>{score}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, {
              width: `${score}%` as any,
              backgroundColor: canApply ? '#22C55E' : '#D97706',
            }]} />
          </View>
        </View>}

        {/* Pending requirements */}
        {!isLoading && pending.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              <AlertCircle size={14} color="#D97706" strokeWidth={2} /> {' '}
              Still needed ({pending.length})
            </Text>
            <View style={styles.requirementList}>
              {pending.map((req) => {
                const meta = REQUIREMENT_META[req.key];
                const ReqIcon = meta?.icon ?? AlertCircle;
                return (
                  <Pressable
                    key={req.key}
                    style={styles.requirementCard}
                    onPress={() => {
                      const meta = REQUIREMENT_META[req.key];
                      if (meta?.wizardStep) {
                        router.push(`/job-seeker/profile-wizard?step=${meta.wizardStep}` as any);
                      } else {
                        router.push(req.route as any);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`${req.label}. ${REQUIREMENT_META[req.key]?.description ?? ''} Tap to fix.`}
                  >
                    <View style={styles.reqIconPending}>
                      <ReqIcon size={16} color="#D97706" strokeWidth={2} />
                    </View>
                    <View style={styles.reqTextWrap}>
                      <Text style={styles.reqLabel}>{req.label}</Text>
                      {meta?.description ? (
                        <Text style={styles.reqDescription}>{meta.description}</Text>
                      ) : null}
                    </View>
                    <View style={styles.reqAction}>
                      <Text style={styles.reqActionText}>Fix</Text>
                      <ArrowRight size={14} color="#2563EB" strokeWidth={2.5} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Completed requirements */}
        {!isLoading && completed.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Completed ({completed.length})
            </Text>
            <View style={styles.requirementList}>
              {completed.map((req) => {
                const meta = REQUIREMENT_META[req.key];
                const ReqIcon = meta?.icon ?? CheckCircle2;
                return (
                  <View key={req.key} style={[styles.requirementCard, styles.requirementCardDone]}>
                    <View style={styles.reqIconDone}>
                      <ReqIcon size={16} color="#22C55E" strokeWidth={2} />
                    </View>
                    <View style={styles.reqTextWrap}>
                      <Text style={[styles.reqLabel, { color: '#64748B' }]}>{req.label}</Text>
                    </View>
                    <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Info card */}
        {!isLoading && (
          <View style={styles.section}>
            <View style={styles.infoCard}>
              <Lock size={16} color="#64748B" strokeWidth={2} />
              <Text style={styles.infoText}>
                Your CV and documents are only shared with employers after you apply for a job.
                Your phone, email, and personal details remain private.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        {isLoading ? (
          <View style={[styles.wizardBtn, { opacity: 0.5 }]}>
            <ActivityIndicator color="#fff" size="small" />
            <Text style={styles.applyBtnText}>Loading…</Text>
          </View>
        ) : canApply ? (
          <Pressable
            style={styles.applyBtn}
            onPress={() => router.push('/(tabs)/jobs')}
          >
            <CheckCircle2 size={18} color="#fff" strokeWidth={2.5} />
            <Text style={styles.applyBtnText}>Browse & Apply for Jobs</Text>
            <ArrowRight size={18} color="#fff" strokeWidth={2.5} />
          </Pressable>
        ) : (
          <Pressable
            style={styles.wizardBtn}
            onPress={() => router.push('/job-seeker/profile-wizard')}
          >
            <Target size={18} color="#fff" strokeWidth={2} />
            <Text style={styles.applyBtnText}>Complete Profile Now</Text>
            <ArrowRight size={18} color="#fff" strokeWidth={2.5} />
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: hp(), paddingVertical: rh(12),
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: rw(36), height: rw(36), borderRadius: rw(10),
    backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: rf(16, 14, 18), fontWeight: '700', color: '#0F172A' },

  scroll: { paddingHorizontal: hp(), paddingTop: rh(20), paddingBottom: rh(20) },

  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 14,
  },
  loadingText: { fontSize: 14, color: '#64748B', fontWeight: '500' },

  heroCard: {
    borderRadius: isTablet ? 24 : 20, padding: rw(22), alignItems: 'center',
    marginBottom: rh(24), borderWidth: 1,
  },
  heroCardReady:   { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  heroCardPending: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  heroIcon:        { width: rw(72), height: rw(72), borderRadius: rw(22), alignItems: 'center', justifyContent: 'center', marginBottom: rh(14) },
  heroIconReady:   { backgroundColor: '#DCFCE7' },
  heroIconPending: { backgroundColor: '#FEF3C7' },
  heroTitle:       { fontSize: rf(22, 18, 26), fontWeight: '800', letterSpacing: -0.4, marginBottom: rh(8), textAlign: 'center' },
  heroSub:         { fontSize: rf(14, 12, 15), lineHeight: rh(21), textAlign: 'center', marginBottom: rh(16) },
  scoreRow:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: rh(8) },
  scoreLabel:      { fontSize: rf(13, 11, 14), fontWeight: '600', color: '#64748B' },
  scoreValue:      { fontSize: rf(18, 15, 22), fontWeight: '800' },
  progressTrack:   { width: '100%', height: rh(8), backgroundColor: '#E2E8F0', borderRadius: rh(4), overflow: 'hidden' },
  progressFill:    { height: '100%', borderRadius: rh(4) },

  section:      { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#475569', marginBottom: 10 },

  requirementList: { gap: 8 },
  requirementCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#fff', borderRadius: isTablet ? 18 : 14, padding: rw(14),
    borderWidth: 1, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.03, shadowRadius: 6, elevation: 1,
    gap: rw(10),
  },
  requirementCardDone: { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
  reqLeft:       { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  reqTextWrap:   { flex: 1 },
  reqIconPending: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  reqIconDone:    { width: 36, height: 36, borderRadius: 10, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  reqLabel:       { fontSize: rf(14, 12, 15), fontWeight: '600', color: '#0F172A' },
  reqDescription: { fontSize: rf(12, 11, 13), color: '#64748B', lineHeight: rh(17), marginTop: rh(2) },
  reqAction:      { flexDirection: 'row', alignItems: 'center', gap: rw(4), flexShrink: 0 },
  reqActionText:  { fontSize: rf(13, 12, 14), fontWeight: '600', color: '#2563EB' },

  infoCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  infoText: { flex: 1, fontSize: 13, color: '#64748B', lineHeight: 19 },

  bottomBar: { paddingHorizontal: hp(), paddingBottom: rh(12), paddingTop: rh(8) },
  applyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#22C55E', borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29,
    shadowColor: '#22C55E', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  wizardBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#2563EB', borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29,
    shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  applyBtnText: { fontSize: rf(15, 13, 16), fontWeight: '700', color: '#fff' },
});
