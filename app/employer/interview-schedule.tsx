import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Calendar, Clock, Video, Phone, MapPin, Link2 } from 'lucide-react-native';
import { useScheduleInterview } from '@/src/hooks/useEmployer';
import { interviewSchema, type InterviewValues } from '@/src/features/employer/schemas';

const interviewTypes = [
  { id: 'video', label: 'Video Call', icon: Video },
  { id: 'phone', label: 'Phone Call', icon: Phone },
  { id: 'in_person', label: 'In Person', icon: MapPin },
];

export default function InterviewScheduleScreen() {
  const { appId, candidateId } = useLocalSearchParams<{ appId?: string; candidateId?: string }>();
  const scheduleInterview = useScheduleInterview();

  const { control, handleSubmit } = useForm<InterviewValues>({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      scheduled_date: '',
      scheduled_time: '',
      interview_type: 'video',
      meeting_link: '',
      notes: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!appId || !candidateId) {
      Alert.alert('Error', 'Missing application or candidate information.');
      return;
    }

    // Validate date is not in the past
    const interviewDate = new Date(`${values.scheduled_date}T${values.scheduled_time}`);
    if (interviewDate < new Date()) {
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
        meetingLink: values.meeting_link || undefined,
        notes: values.notes || undefined,
      });
      Alert.alert('Success', 'Interview scheduled successfully! The candidate has been notified.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to schedule interview');
    }
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Schedule Interview</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Interview Type */}
        <View style={styles.section}>
          <Text variant="label" weight="medium" className="text-neutral-700 mb-3">Interview Type</Text>
          <View style={styles.typeRow}>
            {interviewTypes.map((t) => (
              <Controller key={t.id} control={control} name="interview_type" render={({ field: { onChange, value } }) => (
                <Pressable onPress={() => onChange(t.id)} style={[styles.typeCard, value === t.id && styles.typeCardActive]}>
                  <t.icon size={24} color={value === t.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
                  <Text variant="caption" weight="medium" className={value === t.id ? 'text-primary-600' : 'text-neutral-500'}>{t.label}</Text>
                </Pressable>
              )} />
            ))}
          </View>
        </View>

        {/* Date & Time */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Calendar size={18} color="#2563EB" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Date & Time</Text></View>
          <View style={styles.rowGap}>
            <Controller control={control} name="scheduled_date" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Date (YYYY-MM-DD)" placeholder="2025-08-15" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} className="flex-1" />
            )} />
            <Controller control={control} name="scheduled_time" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Time (HH:MM)" placeholder="14:30" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} className="flex-1" />
            )} />
          </View>
        </View>

        {/* Meeting Link */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Link2 size={18} color="#14B8A6" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Meeting Details</Text></View>
          <Controller control={control} name="meeting_link" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Meeting Link (optional)" placeholder="https://meet.google.com/abc-defg-hij" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
          )} />
          <Controller control={control} name="notes" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Notes (optional)" placeholder="Additional information for the candidate..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={{ minHeight: 80 }} />
          )} />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button variant="primary" size="lg" className="flex-1" loading={scheduleInterview.isPending} onPress={onSubmit}>
          <Text variant="label" weight="semiBold" className="text-white">Schedule Interview</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeCard: { flex: 1, alignItems: 'center', gap: 8, padding: 16, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  typeCardActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  rowGap: { flexDirection: 'row', gap: 12 },
  bottomBar: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
});
