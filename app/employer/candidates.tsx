import { useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Heart, ChevronRight, Trash2, AlertCircle, MapPin, Briefcase } from 'lucide-react-native';
import { useCandidateBookmarks, useToggleCandidateBookmark } from '@/src/hooks/useEmployer';
import { rw, rh, hp } from '@/src/utils/responsive';

export default function BookmarkedCandidatesScreen() {
  const insets       = useSafeAreaInsets();
  const queryClient  = useQueryClient();
  const { data: bookmarks, isLoading, error, isFetching } = useCandidateBookmarks();
  const toggleBookmark = useToggleCandidateBookmark();

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['candidate-bookmarks'] });
  }, [queryClient]);

  const handleRemove = (candidateId: string) => {
    Alert.alert('Remove Candidate', 'Remove this candidate from your saved list?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => toggleBookmark.mutate({ candidateId, isBookmarked: true }) },
    ]);
  };

  const header = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <Text style={styles.headerTitle}>Saved Candidates</Text>
      <View style={styles.headerCountPill}>
        <Text style={styles.headerCountText}>{bookmarks?.length ?? 0}</Text>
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
          description="We couldn't load your saved candidates."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {header}

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: hp() }}>
          <ListSkeleton count={3} />
        </ScrollView>
      ) : bookmarks && bookmarks.length > 0 ? (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor="#2563EB" />
          }
        >
          {bookmarks.map((bm) => {
            const candidate = bm.candidate;
            return (
              <Card key={bm.id} style={styles.card}>
                {/* Left accent bar */}
                <View style={styles.cardAccent} />
                <View style={styles.cardBody}>
                  <View style={styles.candidateRow}>
                    <Avatar name={candidate?.full_name ?? 'Candidate'} uri={candidate?.avatar_url} size={rw(48)} />
                    <View style={styles.candidateInfo}>
                      <Text variant="label" weight="semiBold" style={styles.darkText} numberOfLines={1}>
                        {candidate?.full_name ?? 'Unknown'}
                      </Text>
                      {candidate?.professional_title ? (
                        <View style={styles.metaChip}>
                          <Briefcase size={rw(11)} color="#64748B" strokeWidth={2} />
                          <Text variant="caption" style={[styles.metaChipText, { marginLeft: rw(4) }]} numberOfLines={1}>
                            {candidate.professional_title}
                          </Text>
                        </View>
                      ) : null}
                      {candidate?.location ? (
                        <View style={[styles.metaChip, { marginTop: rh(2) }]}>
                          <MapPin size={rw(11)} color="#94A3B8" strokeWidth={2} />
                          <Text variant="caption" style={[styles.mutedText, { marginLeft: rw(4) }]} numberOfLines={1}>
                            {candidate.location}
                          </Text>
                        </View>
                      ) : null}
                      {bm.notes ? (
                        <Text variant="caption" style={styles.notesText} numberOfLines={2}>{bm.notes}</Text>
                      ) : null}
                    </View>
                    <View style={styles.actions}>
                      <Pressable
                        onPress={() => candidate && router.push(`/profile/${candidate.id}`)}
                        style={styles.actionBtn}
                        hitSlop={8}
                      >
                        <ChevronRight size={rw(18)} color="#2563EB" strokeWidth={2} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleRemove(bm.candidate_id)}
                        style={[styles.actionBtn, styles.actionBtnDanger, { marginTop: rh(8) }]}
                        hitSlop={8}
                      >
                        <Trash2 size={rw(16)} color="#EF4444" strokeWidth={2} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Heart size={rw(56)} color="#2563EB" strokeWidth={1.5} />}
          title="No saved candidates"
          description="Bookmark promising candidates from your applicant list to find them quickly here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerTitle:    { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },
  headerCountPill:{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: rw(10), paddingHorizontal: rw(8), paddingVertical: rh(2), marginLeft: rw(8) },
  headerCountText:{ fontSize: 12, fontWeight: '700', color: '#fff' },

  scroll:         { paddingTop: rh(12), paddingBottom: rh(32) },

  // ── Card ──
  card:           { marginBottom: rh(10), flexDirection: 'row', overflow: 'hidden', paddingHorizontal: 0, paddingVertical: 0 },
  cardAccent:     { width: rw(4), backgroundColor: '#2563EB', borderRadius: 0 },
  cardBody:       { flex: 1, padding: rw(14) },

  candidateRow:   { flexDirection: 'row', alignItems: 'center' },
  candidateInfo:  { flex: 1, marginLeft: rw(12) },
  darkText:       { color: '#0F172A' },
  mutedText:      { color: '#94A3B8' },
  metaChip:       { flexDirection: 'row', alignItems: 'center', marginTop: rh(3) },
  metaChipText:   { color: '#64748B' },
  notesText:      { color: '#94A3B8', fontStyle: 'italic', marginTop: rh(6) },

  actions:        { alignItems: 'center' },
  actionBtn:      { width: rw(32), height: rw(32), borderRadius: rw(8), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  actionBtnDanger:{ backgroundColor: '#FEF2F2' },
});
