import { useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import {
  Calendar, Clock, Video, Phone, MapPin, CheckCircle2,
  XCircle, AlertCircle, Link2,
} from 'lucide-react-native';
import { useInterviews, useUpdateInterview } from '@/src/hooks/useEmployer';
import type { InterviewStatus } from '@/src/types';
import { rw, rh, hp } from '@/src/utils/responsive';

const STATUS_CONFIG: Record<InterviewStatus, { dot: string; bg: string; text: string; label: string }> = {
  scheduled: { dot: '#3B82F6', bg: '#EFF6FF', text: '#1D4ED8', label: 'Scheduled' },
  completed: { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D', label: 'Completed' },
  cancelled: { dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626', label: 'Cancelled' },
  no_show:   { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309', label: 'No Show'   },
};

const TYPE_ICONS = {
  video:     Video,
  phone:     Phone,
  in_person: MapPin,
};

export default function EmployerInterviewsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { data: interviews, isLoading, error, isFetching } = useInterviews();
  const updateInterview = useUpdateInterview();

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['interviews'] });
  }, [queryClient]);

  const handleUpdateStatus = (interviewId: string, status: InterviewStatus) => {
    const labels: Record<string, string> = {
      completed: 'Mark as Completed',
      cancelled: 'Cancel Interview',
      no_show:   'Mark as No Show',
    };
    Alert.alert(labels[status] ?? 'Update', `Are you sure you want to ${labels[status]?.toLowerCase() ?? 'update'} this interview?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        style: status === 'cancelled' ? 'destructive' : 'default',
        onPress: () => updateInterview.mutate({ interviewId, status }),
      },
    ]);
  };

  const grouped = (interviews ?? []).reduce((acc, interview) => {
    const date = interview.scheduled_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(interview);
    return acc;
  }, {} as Record<string, typeof interviews>);

  const sortedDates = Object.keys(grouped).sort();

  const header = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <Text style={styles.headerTitle}>Interviews</Text>
      <View style={styles.headerCountPill}>
        <Text style={styles.headerCountText}>{interviews?.length ?? 0}</Text>
      </View>
    </LinearGradient>
  );

  if (error) {
    return (
      <View style={styles.container}>
        {header}
        <EmptyState
          icon={<AlertCircle size={rw(56)} color="#EF4444" strokeWidth={1.5} />}
          title="Something went wrong"
          description="We couldn't load your interviews. Pull down to retry."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {header}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
        }
      >
        {isLoading ? (
          <ListSkeleton count={3} />
        ) : sortedDates.length > 0 ? (
          sortedDates.map((date) => {
            const dayInterviews = grouped[date] ?? [];
            const isToday = date === new Date().toISOString().split('T')[0];
            const isPast  = new Date(date) < new Date(new Date().toISOString().split('T')[0]);
            return (
              <View key={date} style={styles.dateGroup}>
                <View style={styles.dateHeader}>
                  <View style={styles.dateAccent} />
                  <Text variant="label" weight="semiBold" style={[styles.dateLabel, isPast && styles.pastDate]}>
                    {isToday ? 'Today' : new Date(date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                  </Text>
                  {isToday ? (
                    <View style={styles.todayPill}>
                      <Text style={styles.todayPillText}>Today</Text>
                    </View>
                  ) : null}
                </View>

                {dayInterviews!.map((interview) => {
                  const TypeIcon  = TYPE_ICONS[interview.interview_type as keyof typeof TYPE_ICONS] ?? Video;
                  const statusCfg = STATUS_CONFIG[interview.status as InterviewStatus] ?? STATUS_CONFIG.scheduled;
                  const application = interview.application as any;

                  return (
                    <Card key={interview.id} style={styles.interviewCard}>
                      {/* Left accent bar */}
                      <View style={[styles.cardAccent, { backgroundColor: statusCfg.dot }]} />
                      <View style={styles.cardBody}>

                        <View style={styles.interviewHeader}>
                          <View style={[styles.typeIcon, { backgroundColor: statusCfg.bg }]}>
                            <TypeIcon size={rw(18)} color={statusCfg.dot} strokeWidth={2} />
                          </View>
                          <View style={styles.interviewInfo}>
                            <Text variant="label" weight="semiBold" style={styles.darkText} numberOfLines={1}>
                              {(application?.job as any)?.title ?? 'Interview'}
                            </Text>
                            <View style={styles.timeRow}>
                              <Clock size={rw(13)} color="#94A3B8" strokeWidth={2} />
                              <Text variant="caption" style={[styles.mutedText, { marginLeft: rw(4) }]}>{interview.scheduled_time}</Text>
                              <Text variant="caption" style={[styles.mutedText, { marginLeft: rw(6) }]}>·</Text>
                              <Text variant="caption" style={[styles.mutedText, { marginLeft: rw(6) }]}>
                                {interview.interview_type.replace('_', ' ')}
                              </Text>
                            </View>
                          </View>
                          {/* Status pill */}
                          <View style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}>
                            <View style={[styles.statusDot, { backgroundColor: statusCfg.dot }]} />
                            <Text style={[styles.statusPillText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
                          </View>
                        </View>

                        {interview.meeting_link ? (
                          <View style={styles.meetingLinkRow}>
                            <Link2 size={rw(13)} color="#2563EB" strokeWidth={2} />
                            <Text variant="caption" style={[styles.meetingLinkText, { marginLeft: rw(6) }]} numberOfLines={1}>
                              {interview.meeting_link}
                            </Text>
                          </View>
                        ) : null}

                        {interview.notes ? (
                          <Text variant="caption" style={styles.notesText} numberOfLines={2}>
                            {interview.notes}
                          </Text>
                        ) : null}

                        {interview.status === 'scheduled' ? (
                          <View style={styles.actionsRow}>
                            <Pressable
                              onPress={() => handleUpdateStatus(interview.id, 'completed')}
                              style={[styles.actionBtn, styles.actionBtnSuccess]}
                            >
                              <CheckCircle2 size={rw(14)} color="#15803D" strokeWidth={2} />
                              <Text variant="caption" weight="medium" style={[styles.actionTextSuccess, { marginLeft: rw(4) }]}>Completed</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => handleUpdateStatus(interview.id, 'no_show')}
                              style={[styles.actionBtn, styles.actionBtnWarning, { marginLeft: rw(8) }]}
                            >
                              <AlertCircle size={rw(14)} color="#B45309" strokeWidth={2} />
                              <Text variant="caption" weight="medium" style={[styles.actionTextWarning, { marginLeft: rw(4) }]}>No Show</Text>
                            </Pressable>
                            <Pressable
                              onPress={() => handleUpdateStatus(interview.id, 'cancelled')}
                              style={[styles.actionBtn, styles.actionBtnDanger, { marginLeft: rw(8) }]}
                            >
                              <XCircle size={rw(14)} color="#DC2626" strokeWidth={2} />
                              <Text variant="caption" weight="medium" style={[styles.actionTextDanger, { marginLeft: rw(4) }]}>Cancel</Text>
                            </Pressable>
                          </View>
                        ) : null}

                      </View>
                    </Card>
                  );
                })}
              </View>
            );
          })
        ) : (
          <EmptyState
            icon={<Calendar size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
            title="No interviews scheduled"
            description="When you schedule interviews with candidates, they'll appear here grouped by date."
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:         { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:            { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerTitle:       { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },
  headerCountPill:   { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: rw(10), paddingHorizontal: rw(8), paddingVertical: rh(2), marginLeft: rw(8) },
  headerCountText:   { fontSize: 12, fontWeight: '700', color: '#fff' },

  scroll:            { paddingTop: rh(12), paddingBottom: rh(32) },
  mutedText:         { color: '#94A3B8' },
  darkText:          { color: '#0F172A' },

  // ── Date group ──
  dateGroup:         { marginBottom: rh(20) },
  dateHeader:        { flexDirection: 'row', alignItems: 'center', marginBottom: rh(10) },
  dateAccent:        { width: rw(4), height: rw(16), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  dateLabel:         { color: '#374151' },
  pastDate:          { color: '#94A3B8' },
  todayPill:         { marginLeft: rw(8), backgroundColor: '#EFF6FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(2) },
  todayPillText:     { fontSize: 11, fontWeight: '700', color: '#2563EB' },

  // ── Interview card ──
  interviewCard:     { marginBottom: rh(10), flexDirection: 'row', overflow: 'hidden', paddingHorizontal: 0, paddingVertical: 0 },
  cardAccent:        { width: rw(4), borderRadius: 0 },
  cardBody:          { flex: 1, padding: rw(14) },

  interviewHeader:   { flexDirection: 'row', alignItems: 'center' },
  typeIcon:          { width: rw(40), height: rw(40), borderRadius: rw(12), alignItems: 'center', justifyContent: 'center' },
  interviewInfo:     { flex: 1, marginLeft: rw(12) },
  timeRow:           { flexDirection: 'row', alignItems: 'center', marginTop: rh(2) },

  statusPill:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(3), borderRadius: rw(10) },
  statusDot:         { width: rw(6), height: rw(6), borderRadius: rw(3), marginRight: rw(4) },
  statusPillText:    { fontSize: 11, fontWeight: '600' },

  meetingLinkRow:    { flexDirection: 'row', alignItems: 'center', marginTop: rh(10), paddingTop: rh(10), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  meetingLinkText:   { color: '#2563EB', flex: 1 },
  notesText:         { color: '#64748B', marginTop: rh(6) },

  actionsRow:        { flexDirection: 'row', marginTop: rh(12), paddingTop: rh(12), borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  actionBtn:         { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(8), borderRadius: rw(10) },
  actionBtnSuccess:  { backgroundColor: '#F0FDF4' },
  actionBtnWarning:  { backgroundColor: '#FFFBEB' },
  actionBtnDanger:   { backgroundColor: '#FEF2F2' },
  actionTextSuccess: { color: '#15803D' },
  actionTextWarning: { color: '#B45309' },
  actionTextDanger:  { color: '#DC2626' },
});
