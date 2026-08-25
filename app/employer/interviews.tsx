import { useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, RefreshControl, Platform } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import {
  Calendar, Clock, Video, Phone, MapPin, CheckCircle2,
  XCircle, AlertCircle, Link2,
} from 'lucide-react-native';
import { useInterviews, useUpdateInterview } from '@/src/hooks/useEmployer';
import type { InterviewStatus } from '@/src/types';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';

const STATUS_CONFIG: Record<InterviewStatus, { dot: string; bg: string; text: string; label: string }> = {
  scheduled: { dot: '#3B82F6', bg: '#EFF6FF', text: '#1D4ED8', label: 'Scheduled' },
  completed: { dot: '#22C55E', bg: '#F0FDF4', text: '#15803D', label: 'Completed' },
  cancelled: { dot: '#EF4444', bg: '#FEF2F2', text: '#DC2626', label: 'Cancelled' },
  no_show:   { dot: '#F59E0B', bg: '#FFFBEB', text: '#B45309', label: 'No Show' },
};

const TYPE_ICONS = { video: Video, phone: Phone, in_person: MapPin };

const SHADOW = Platform.select({
  ios:     { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  android: { elevation: 2 },
  web:     { boxShadow: '0 2px 10px rgba(15,23,42,0.05)' },
}) ?? {};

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
      { text: 'Confirm', style: status === 'cancelled' ? 'destructive' : 'default', onPress: () => updateInterview.mutate({ interviewId, status }) },
    ]);
  };

  const grouped = (interviews ?? []).reduce((acc, interview) => {
    const date = interview.scheduled_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(interview);
    return acc;
  }, {} as Record<string, typeof interviews>);

  const sortedDates = Object.keys(grouped).sort();

  if (error) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <Text style={s.pageTitle}>Interviews</Text>
        </View>
        <View style={s.emptyState}>
          <AlertCircle size={rw(40)} color="#EF4444" strokeWidth={1.5} />
          <Text style={s.emptyTitle}>Something went wrong</Text>
          <Text style={s.emptyDesc}>We couldn't load your interviews. Pull down to retry.</Text>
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
            <Text style={s.pageTitle}>Interviews</Text>
            <View style={s.countBadge}>
              <Text style={s.countBadgeText}>{interviews?.length ?? 0}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ═══ LIST ═══ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />}
      >
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <View key={i} style={s.skeletonCard}>
              <View style={s.skeletonCircle} />
              <View style={s.skeletonLines}>
                <View style={s.skeletonLine1} />
                <View style={s.skeletonLine2} />
              </View>
            </View>
          ))
        ) : sortedDates.length > 0 ? (
          sortedDates.map((date) => {
            const dayInterviews = grouped[date] ?? [];
            const isToday = date === new Date().toISOString().split('T')[0];
            const isPast = new Date(date) < new Date(new Date().toISOString().split('T')[0]);
            return (
              <View key={date} style={s.dateGroup}>
                {/* Date header */}
                <View style={s.dateHeader}>
                  <View style={[s.sectionDot, { backgroundColor: isToday ? '#2563EB' : isPast ? '#CBD5E1' : '#2563EB' }]} />
                  <Text style={[s.dateLabel, isPast && s.dateLabelPast]}>
                    {isToday ? 'Today' : new Date(date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                  </Text>
                  {isToday && (
                    <View style={s.todayBadge}>
                      <Text style={s.todayBadgeText}>Today</Text>
                    </View>
                  )}
                </View>

                {dayInterviews.map((interview) => {
                  const TypeIcon = TYPE_ICONS[interview.interview_type as keyof typeof TYPE_ICONS] ?? Video;
                  const statusCfg = STATUS_CONFIG[interview.status as InterviewStatus] ?? STATUS_CONFIG.scheduled;
                  const application = interview.application as any;
                  const jobTitle = (application?.job as any)?.title ?? 'Interview';

                  return (
                    <View key={interview.id} style={s.interviewCard}>
                      {/* Status top bar */}
                      <View style={[s.cardStatusBar, { backgroundColor: statusCfg.dot }]} />

                      <View style={s.cardBody}>
                        <View style={s.cardTopRow}>
                          <View style={[s.typeIcon, { backgroundColor: statusCfg.bg }]}>
                            <TypeIcon size={rw(18)} color={statusCfg.dot} strokeWidth={2} />
                          </View>
                          <View style={s.cardInfo}>
                            <Text style={s.cardTitle} numberOfLines={1}>{jobTitle}</Text>
                            <View style={s.timeRow}>
                              <Clock size={rw(12)} color="#94A3B8" strokeWidth={2} />
                              <Text style={s.timeText}>{interview.scheduled_time}</Text>
                              <Text style={s.timeDot}>·</Text>
                              <Text style={s.timeText}>{interview.interview_type.replace('_', ' ')}</Text>
                            </View>
                          </View>
                          <View style={[s.statusPill, { backgroundColor: statusCfg.bg }]}>
                            <View style={[s.statusDot, { backgroundColor: statusCfg.dot }]} />
                            <Text style={[s.statusText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
                          </View>
                        </View>

                        {interview.meeting_link && (
                          <View style={s.meetingRow}>
                            <Link2 size={rw(13)} color="#2563EB" strokeWidth={2} />
                            <Text style={s.meetingText} numberOfLines={1}>{interview.meeting_link}</Text>
                          </View>
                        )}

                        {interview.notes && (
                          <Text style={s.notesText} numberOfLines={2}>{interview.notes}</Text>
                        )}

                        {/* Actions */}
                        {interview.status === 'scheduled' && (
                          <View style={s.actionsRow}>
                            <Pressable onPress={() => handleUpdateStatus(interview.id, 'completed')} style={[s.actionBtn, { backgroundColor: '#F0FDF4' }]}>
                              <CheckCircle2 size={rw(14)} color="#15803D" strokeWidth={2} />
                              <Text style={[s.actionLabel, { color: '#15803D' }]}>Done</Text>
                            </Pressable>
                            <Pressable onPress={() => handleUpdateStatus(interview.id, 'no_show')} style={[s.actionBtn, { backgroundColor: '#FFFBEB' }]}>
                              <AlertCircle size={rw(14)} color="#B45309" strokeWidth={2} />
                              <Text style={[s.actionLabel, { color: '#B45309' }]}>No Show</Text>
                            </Pressable>
                            <Pressable onPress={() => handleUpdateStatus(interview.id, 'cancelled')} style={[s.actionBtn, { backgroundColor: '#FEF2F2' }]}>
                              <XCircle size={rw(14)} color="#DC2626" strokeWidth={2} />
                              <Text style={[s.actionLabel, { color: '#DC2626' }]}>Cancel</Text>
                            </Pressable>
                          </View>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })
        ) : (
          <View style={s.emptyState}>
            <View style={s.emptyIconWrap}>
              <Calendar size={rw(36)} color="#2563EB" strokeWidth={1.5} />
            </View>
            <Text style={s.emptyTitle}>No interviews scheduled</Text>
            <Text style={s.emptyDesc}>When you schedule interviews with candidates, they'll appear here grouped by date.</Text>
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
  container:  { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  headerArea: { paddingHorizontal: hp(), marginBottom: rh(8) },
  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: rw(8) },
  pageTitle:  { fontSize: rf(24, 20, 28), fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  countBadge: { backgroundColor: '#F5F3FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(3) },
  countBadgeText: { fontSize: 12, fontWeight: '700', color: '#8B5CF6' },

  // ── Scroll ──
  scroll:     { paddingBottom: rh(32) },

  // ── Date Group ──
  dateGroup:  { marginBottom: rh(20) },
  dateHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionDot: { width: rw(8), height: rw(8), borderRadius: rw(4), marginRight: rw(8) },
  dateLabel:  { fontSize: 14, fontWeight: '700', color: '#0F172A', flex: 1, letterSpacing: -0.1 },
  dateLabelPast: { color: '#94A3B8' },
  todayBadge: { backgroundColor: '#EFF6FF', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(3) },
  todayBadgeText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },

  // ── Interview Card ──
  interviewCard: { backgroundColor: '#fff', borderRadius: rw(16), marginBottom: rh(10), overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9', ...SHADOW },
  cardStatusBar:  { height: rh(3) },
  cardBody:       { padding: rw(16) },
  cardTopRow:     { flexDirection: 'row', alignItems: 'center' },
  typeIcon:       { width: rw(40), height: rw(40), borderRadius: rw(12), alignItems: 'center', justifyContent: 'center' },
  cardInfo:       { flex: 1, marginLeft: rw(12) },
  cardTitle:      { fontSize: 14, fontWeight: '600', color: '#0F172A', letterSpacing: -0.1 },
  timeRow:        { flexDirection: 'row', alignItems: 'center', marginTop: rh(3), gap: rw(4) },
  timeText:       { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  timeDot:        { fontSize: 12, color: '#CBD5E1' },

  statusPill:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(8), paddingVertical: rh(4), borderRadius: rw(20) },
  statusDot:      { width: rw(5), height: rw(5), borderRadius: rw(2.5), marginRight: rw(4) },
  statusText:     { fontSize: 11, fontWeight: '600' },

  meetingRow:     { flexDirection: 'row', alignItems: 'center', marginTop: rh(12), paddingTop: rh(10), borderTopWidth: 1, borderTopColor: '#F8FAFC', gap: rw(6) },
  meetingText:    { fontSize: 12, color: '#2563EB', fontWeight: '500', flex: 1 },
  notesText:      { fontSize: 12, color: '#64748B', marginTop: rh(8), lineHeight: 18 },

  actionsRow:     { flexDirection: 'row', marginTop: rh(12), paddingTop: rh(12), borderTopWidth: 1, borderTopColor: '#F8FAFC', gap: rw(8) },
  actionBtn:      { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(8), borderRadius: rw(10), gap: rw(4) },
  actionLabel:    { fontSize: 12, fontWeight: '600' },

  // ── Empty ──
  emptyState:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  emptyIconWrap:  { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: '#F5F3FF', alignItems: 'center', justifyContent: 'center', marginBottom: rh(16) },
  emptyTitle:     { fontSize: 17, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  emptyDesc:      { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: rh(8), lineHeight: 20 },

  // ── Skeletons ──
  skeletonCard:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: rw(16), padding: rw(16), marginBottom: rh(10), borderWidth: 1, borderColor: '#F1F5F9', gap: rw(12) },
  skeletonCircle: { width: rw(40), height: rw(40), borderRadius: rw(12), backgroundColor: '#F1F5F9' },
  skeletonLines:  { flex: 1, gap: rh(8) },
  skeletonLine1:  { height: 12, width: '60%', borderRadius: 6, backgroundColor: '#F1F5F9' },
  skeletonLine2:  { height: 10, width: '40%', borderRadius: 5, backgroundColor: '#F8FAFC' },
});
