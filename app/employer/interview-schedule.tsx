import { View, ScrollView, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import {
  Calendar, Clock, Video, Phone, MapPin, Link2, User, ChevronLeft, Send,
} from 'lucide-react-native';
import { useScheduleInterview } from '@/src/hooks/useEmployer';
import { interviewSchema, type InterviewValues } from '@/src/features/employer/schemas';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';

const INTERVIEW_TYPES = [
  { id: 'video',     label: 'Video Call', icon: Video },
  { id: 'phone',     label: 'Phone Call', icon: Phone },
  { id: 'in_person', label: 'In Person',  icon: MapPin },
] as const;

export default function InterviewScheduleScreen() {
  const insets = useSafeAreaInsets();
  const { appId, candidateId, jobTitle } = useLocalSearchParams<{
    appId?: string; candidateId?: string; jobTitle?: string;
  }>();
  const scheduleInterview = useScheduleInterview();
  const decodedJobTitle = jobTitle ? decodeURIComponent(jobTitle) : undefined;

  const { control, handleSubmit } = useForm<InterviewValues>({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      scheduled_date: '', scheduled_time: '', interview_type: 'video',
      meeting_link: '', notes: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!appId || !candidateId) {
      Alert.alert('Error', 'Missing application or candidate information.');
      return;
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!dateRegex.test(values.scheduled_date)) {
      Alert.alert('Invalid Date', 'Please enter date in YYYY-MM-DD format.');
      return;
    }
    if (!timeRegex.test(values.scheduled_time)) {
      Alert.alert('Invalid Time', 'Please enter time in HH:MM format (24-hour).');
      return;
    }
    const interviewDateTime = new Date(`${values.scheduled_date}T${values.scheduled_time}`);
    if (isNaN(interviewDateTime.getTime())) {
      Alert.alert('Invalid Date/Time', 'Please check the date and time values.');
      return;
    }
    if (interviewDateTime < new Date()) {
      Alert.alert('Invalid Date', 'Interview date and time cannot be in the past.');
      return;
    }
    try {
      await scheduleInterview.mutateAsync({
        applicationId: appId, candidateId,
        scheduledDate: values.scheduled_date, scheduledTime: values.scheduled_time,
        interviewType: values.interview_type,
        meetingLink: values.meeting_link || undefined,
        notes: values.notes || undefined,
        jobTitle: decodedJobTitle,
      });
      Alert.alert('Interview Scheduled', 'The interview has been scheduled and the candidate has been notified.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to schedule interview');
    }
  });

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
            <ChevronLeft size={rw(22)} color={colors.textPrimary} strokeWidth={2.5} />
          </Pressable>
          <Text style={s.pageTitle}>Schedule Interview</Text>
          <View style={{ width: rw(36) }} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ═══ CONTEXT CARD ═══ */}
        {decodedJobTitle && (
          <View style={s.contextCard}>
            <View style={s.contextIcon}>
              <User size={rw(18)} color={colors.primary} strokeWidth={2} />
            </View>
            <View style={s.contextInfo}>
              <Text style={s.contextLabel}>Scheduling interview for</Text>
              <Text style={s.contextTitle} numberOfLines={1}>{decodedJobTitle}</Text>
            </View>
          </View>
        )}

        {/* ═══ INTERVIEW TYPE ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: colors.primary }]} />
            <Text style={s.cardTitle}>Interview Type</Text>
          </View>
          <View style={s.typeRow}>
            {INTERVIEW_TYPES.map((t) => (
              <Controller key={t.id} control={control} name="interview_type" render={({ field: { onChange, value } }) => (
                <Pressable onPress={() => onChange(t.id)} style={[s.typeCard, value === t.id && s.typeCardActive]}>
                  <View style={[s.typeIcon, value === t.id && s.typeIconActive]}>
                    <t.icon size={rw(20)} color={value === t.id ? colors.primary : colors.textPlaceholder} strokeWidth={2} />
                  </View>
                  <Text style={[s.typeLabel, value === t.id && s.typeLabelActive]}>{t.label}</Text>
                </Pressable>
              )} />
            ))}
          </View>
        </View>

        {/* ═══ DATE & TIME ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: colors.info }]} />
            <Text style={s.cardTitle}>Date & Time</Text>
          </View>
          <View style={s.row}>
            <View style={s.flex1}>
              <Controller control={control} name="scheduled_date" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Input label="Date" placeholder="YYYY-MM-DD" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} maxLength={10} keyboardType="numeric" />
              )} />
            </View>
            <View style={[s.flex1, { marginLeft: spacing.md }]}>
              <Controller control={control} name="scheduled_time" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
                <Input label="Time (24h)" placeholder="14:30" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} maxLength={5} keyboardType="numeric" />
              )} />
            </View>
          </View>
          <Text style={s.formatHint}>Date: YYYY-MM-DD  ·  Time: HH:MM (24-hour)</Text>
        </View>

        {/* ═══ MEETING DETAILS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: colors.info }]} />
            <Text style={s.cardTitle}>Meeting Details</Text>
          </View>
          <Controller control={control} name="meeting_link" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Meeting Link (optional)" placeholder="https://meet.google.com/abc-defg-hij" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" />
          )} />
          <Controller control={control} name="notes" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Notes for Candidate (optional)" placeholder="What to bring, dress code, parking info..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={[s.textArea, { marginTop: spacing.lg }]} />
          )} />
        </View>

        {/* ═══ NOTIFICATION NOTICE ═══ */}
        <View style={s.noticeCard}>
          <Text style={s.noticeText}>📩 The candidate will receive an in-app notification with the interview details immediately after scheduling.</Text>
        </View>
      </ScrollView>

      {/* ═══ BOTTOM BAR ═══ */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Pressable onPress={onSubmit} disabled={scheduleInterview.isPending} style={[s.submitBtn, scheduleInterview.isPending && { opacity: 0.6 }]}>
          <View style={s.submitBtnInner}>
            <Send size={rw(18)} color="#fff" strokeWidth={2} />
            <Text style={s.submitBtnText}>{scheduleInterview.isPending ? 'Scheduling...' : 'Schedule Interview'}</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },

  // ── Header ──
  headerArea:{ paddingHorizontal: hp(), marginBottom: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn:   { width: rw(36), height: rw(36), borderRadius: radii.lg, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: rf(20, 17, 24), fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.3 },

  // ── Scroll ──
  scroll:    { paddingBottom: rh(100) },

  // ── Context Card ──
  contextCard:{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  contextIcon:{ width: rw(40), height: rw(40), borderRadius: radii.lg, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  contextInfo:{ flex: 1, marginLeft: spacing.md },
  contextLabel:{ fontSize: 11, color: colors.textPlaceholder, fontWeight: '500' },
  contextTitle:{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, marginTop: 2 },

  // ── Card ──
  card:       { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  sectionDot: { width: rw(8), height: rw(8), borderRadius: rw(4), marginRight: spacing.sm },
  cardTitle:  { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },

  // ── Type Cards ──
  typeRow:       { flexDirection: 'row', gap: spacing.md },
  typeCard:      { flex: 1, alignItems: 'center', paddingVertical: spacing.lg, borderRadius: radii['2xl'], backgroundColor: colors.bgSubtle, borderWidth: 1.5, borderColor: colors.borderLight, gap: spacing.sm },
  typeCardActive:{ borderColor: colors.primary, backgroundColor: colors.primaryLight },
  typeIcon:      { width: rw(44), height: rw(44), borderRadius: radii.xl, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center' },
  typeIconActive:{ backgroundColor: colors.primary },
  typeLabel:     { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  typeLabelActive:{ color: colors.primary },

  // ── Form ──
  row:        { flexDirection: 'row' },
  flex1:      { flex: 1 },
  formatHint: { fontSize: 11, color: colors.textPlaceholder, marginTop: spacing.sm },
  textArea:   { minHeight: rh(80) },

  // ── Notice ──
  noticeCard: { backgroundColor: colors.successLight, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.successBorder },
  noticeText: { fontSize: 12, color: colors.successDark, lineHeight: 18 },

  // ── Bottom Bar ──
  bottomBar:     { paddingHorizontal: hp(), paddingTop: spacing.md, backgroundColor: colors.bgCard, borderTopWidth: 1, borderTopColor: colors.border },
  submitBtn:     { borderRadius: radii.xl, overflow: 'hidden' },
  submitBtnInner:{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, paddingVertical: rh(16), gap: rw(8) },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: colors.textInverse },
});
