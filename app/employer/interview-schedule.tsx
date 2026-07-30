import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import {
  ArrowLeft, Calendar, Clock, Video, Phone, MapPin, Link2, User,
} from 'lucide-react-native';
import { useScheduleInterview } from '@/src/hooks/useEmployer';
import { interviewSchema, type InterviewValues } from '@/src/features/employer/schemas';
import { rw, rh, hp } from '@/src/utils/responsive';

const INTERVIEW_TYPES = [
  { id: 'video',     label: 'Video Call', icon: Video },
  { id: 'phone',     label: 'Phone Call', icon: Phone },
  { id: 'in_person', label: 'In Person',  icon: MapPin },
] as const;

export default function InterviewScheduleScreen() {
  const insets = useSafeAreaInsets();
  const { appId, candidateId, jobTitle } = useLocalSearchParams<{
    appId?: string;
    candidateId?: string;
    jobTitle?: string;
  }>();
  const scheduleInterview = useScheduleInterview();
  const decodedJobTitle   = jobTitle ? decodeURIComponent(jobTitle) : undefined;

  const { control, handleSubmit } = useForm<InterviewValues>({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      scheduled_date: '',
      scheduled_time: '',
      interview_type: 'video',
      meeting_link:   '',
      notes:          '',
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
        applicationId: appId,
        candidateId,
        scheduledDate: values.scheduled_date,
        scheduledTime: values.scheduled_time,
        interviewType: values.interview_type,
        meetingLink:   values.meeting_link || undefined,
        notes:         values.notes || undefined,
        jobTitle:      decodedJobTitle,
      });
      Alert.alert(
        'Interview Scheduled',
        'The interview has been scheduled and the candidate has been notified.',
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to schedule interview');
    }
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.header, { paddingTop: insets.top + rh(12) }]}
      >
        <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
          <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle}>Schedule Interview</Text>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Context Card */}
        {decodedJobTitle ? (
          <Card style={styles.contextCard}>
            <View style={styles.contextRow}>
              <View style={styles.contextIcon}>
                <User size={rw(20)} color="#2563EB" strokeWidth={2} />
              </View>
              <View style={styles.contextInfo}>
                <Text variant="caption" style={styles.mutedText}>Scheduling interview for</Text>
                <Text variant="label" weight="semiBold" style={styles.darkText} numberOfLines={1}>
                  {decodedJobTitle}
                </Text>
              </View>
            </View>
          </Card>
        ) : null}

        {/* Interview Type */}
        <View style={styles.section}>
          <Text variant="label" weight="medium" style={styles.fieldLabel}>Interview Type</Text>
          <View style={styles.typeRow}>
            {INTERVIEW_TYPES.map((t, i) => (
              <Controller key={t.id} control={control} name="interview_type" render={({ field: { onChange, value } }) => (
                <Pressable
                  onPress={() => onChange(t.id)}
                  style={[styles.typeCard, i > 0 && { marginLeft: rw(10) }, value === t.id && styles.typeCardActive]}
                >
                  <t.icon size={rw(24)} color={value === t.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
                  <Text variant="caption" weight="medium" style={[styles.typeText, value === t.id && styles.typeTextActive, { marginTop: rh(8) }]}>
                    {t.label}
                  </Text>
                </Pressable>
              )} />
            ))}
          </View>
        </View>

        {/* Date & Time */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Calendar size={rw(16)} color="#2563EB" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Date & Time</Text>
          </View>
          <View style={styles.rowGap}>
            <Controller control={control} name="scheduled_date" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input
                label="Date"
                placeholder="YYYY-MM-DD"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                style={styles.flex1}
                maxLength={10}
                keyboardType="numeric"
              />
            )} />
            <Controller control={control} name="scheduled_time" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input
                label="Time (24h)"
                placeholder="14:30"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={error?.message}
                style={[styles.flex1, { marginLeft: rw(12) }]}
                maxLength={5}
                keyboardType="numeric"
              />
            )} />
          </View>
          <Text variant="caption" style={styles.formatHint}>
            Date: YYYY-MM-DD  ·  Time: HH:MM (24-hour)
          </Text>
        </View>

        {/* Meeting Details */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Link2 size={rw(16)} color="#14B8A6" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Meeting Details</Text>
          </View>
          <Controller control={control} name="meeting_link" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Meeting Link (optional)"
              placeholder="https://meet.google.com/abc-defg-hij"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="url"
            />
          )} />
          <Controller control={control} name="notes" render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Notes for Candidate (optional)"
              placeholder="What to bring, dress code, parking info..."
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              numberOfLines={3}
              style={[styles.textArea, { marginTop: rh(16) }]}
            />
          )} />
        </View>

        {/* Notification notice */}
        <Card style={styles.noticeCard}>
          <Text variant="caption" style={styles.noticeText}>
            📩 The candidate will receive an in-app notification with the interview details immediately after scheduling.
          </Text>
        </Card>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + rh(12) }]}>
        <Pressable
          onPress={onSubmit}
          disabled={scheduleInterview.isPending}
          style={[styles.submitBtn, scheduleInterview.isPending && styles.submitBtnDisabled]}
        >
          <LinearGradient
            colors={['#1D4ED8', '#2563EB']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.submitBtnGradient}
          >
            <Calendar size={rw(18)} color="#fff" strokeWidth={2} />
            <Text variant="label" weight="semiBold" style={[styles.submitBtnText, { marginLeft: rw(8) }]}>
              {scheduleInterview.isPending ? 'Scheduling...' : 'Schedule Interview'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:             { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerBack:         {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },

  scroll:             { paddingBottom: rh(100) },
  mutedText:          { color: '#94A3B8' },
  darkText:           { color: '#0F172A' },

  contextCard:        { marginTop: rh(12) },
  contextRow:         { flexDirection: 'row', alignItems: 'center' },
  contextIcon:        { width: rw(40), height: rw(40), borderRadius: rw(12), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  contextInfo:        { flex: 1, marginLeft: rw(12) },

  section:            { marginTop: rh(24) },
  sectionHeader:      { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionAccent:      { width: rw(4), height: rw(18), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:       { color: '#0F172A' },
  fieldLabel:         { color: '#374151', marginBottom: rh(8) },
  rowGap:             { flexDirection: 'row' },
  flex1:              { flex: 1 },
  formatHint:         { color: '#94A3B8', marginTop: rh(6) },
  textArea:           { minHeight: rh(80) },

  typeRow:            { flexDirection: 'row' },
  typeCard:           { flex: 1, alignItems: 'center', paddingVertical: rh(16), borderRadius: rw(16), backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  typeCardActive:     { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  typeText:           { color: '#64748B' },
  typeTextActive:     { color: '#2563EB' },

  noticeCard:         { marginTop: rh(20), backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0' },
  noticeText:         { color: '#15803D', lineHeight: rh(20) },

  bottomBar:          { paddingHorizontal: hp(), paddingTop: rh(12), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  submitBtn:          { borderRadius: rw(14), overflow: 'hidden' },
  submitBtnDisabled:  { opacity: 0.6 },
  submitBtnGradient:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(16) },
  submitBtnText:      { color: '#fff' },
});
