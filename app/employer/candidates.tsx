import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Heart, ChevronRight, Trash2, AlertCircle } from 'lucide-react-native';
import { useCandidateBookmarks, useToggleCandidateBookmark } from '@/src/hooks/useEmployer';

export default function BookmarkedCandidatesScreen() {
  const { data: bookmarks, isLoading, error } = useCandidateBookmarks();
  const toggleBookmark = useToggleCandidateBookmark();

  const handleRemove = (candidateId: string) => {
    Alert.alert('Remove Candidate', 'Remove this candidate from your saved list?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => toggleBookmark.mutate({ candidateId, isBookmarked: true }) },
    ]);
  };

  if (error) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Saved Candidates" subtitle="Your bookmarked talent" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your saved candidates." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Saved Candidates" subtitle="Your bookmarked talent" showActions />

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : bookmarks && bookmarks.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {bookmarks.map((bm) => {
            const candidate = bm.candidate;
            return (
              <Card key={bm.id} className="mb-3">
                <View style={styles.candidateRow}>
                  <Avatar name={candidate?.full_name ?? 'Candidate'} uri={candidate?.avatar_url} size={48} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{candidate?.full_name ?? 'Unknown'}</Text>
                    {candidate?.professional_title ? <Text variant="caption" className="text-neutral-500">{candidate.professional_title}</Text> : null}
                    {candidate?.location ? <Text variant="caption" className="text-neutral-400">{candidate.location}</Text> : null}
                    {bm.notes ? <Text variant="caption" className="text-neutral-400 mt-1 italic">{bm.notes}</Text> : null}
                  </View>
                  <View style={styles.actions}>
                    <Pressable onPress={() => candidate && router.push(`/profile/${candidate.id}`)} hitSlop={8}>
                      <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
                    </Pressable>
                    <Pressable onPress={() => handleRemove(bm.candidate_id)} hitSlop={8} style={{ marginLeft: 12 }}>
                      <Trash2 size={18} color="#EF4444" strokeWidth={2} />
                    </Pressable>
                  </View>
                </View>
              </Card>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Heart size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No saved candidates"
          description="Bookmark promising candidates from your applicant list to find them quickly here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  candidateRow: { flexDirection: 'row', alignItems: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
