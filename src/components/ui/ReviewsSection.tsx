import { useState } from 'react';
import { View, StyleSheet, Pressable, TextInput, ActivityIndicator, Platform } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Star } from 'lucide-react-native';
import { useReviewsForTarget, useCreateReview } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';
import type { ReviewTargetType } from '@/src/types';

function StarRating({ value, onChange, size = 28 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <View style={sr.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange?.(n)} hitSlop={6} disabled={!onChange}>
          <Star
            size={size}
            color="#F59E0B"
            strokeWidth={1.5}
            fill={n <= value ? '#F59E0B' : 'none'}
          />
        </Pressable>
      ))}
    </View>
  );
}

const sr = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
});

interface ReviewsSectionProps {
  targetType: ReviewTargetType;
  targetId: string;
  /** If provided, shows the write-review form */
  canReview?: boolean;
}

export function ReviewsSection({ targetType, targetId, canReview = false }: ReviewsSectionProps) {
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const { data: reviews = [], isLoading } = useReviewsForTarget(targetType, targetId);
  const createReview = useCreateReview();

  const [rating,  setRating]  = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const alreadyReviewed = reviews.some((r) => r.author_id === user?.id);
  const showForm = canReview && !!user && !alreadyReviewed && !submitted;

  const avgRating = reviews.length > 0
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  const handleSubmit = async () => {
    if (rating === 0) { setError('Please select a rating.'); return; }
    setError('');
    try {
      await createReview.mutateAsync({ targetType, targetId, rating, comment: comment.trim() || undefined });
      setSubmitted(true);
      setRating(0);
      setComment('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit review.');
    }
  };

  return (
    <View style={s.root}>
      {/* Summary */}
      {reviews.length > 0 && (
        <View style={s.summary}>
          <Text style={s.avgScore}>{avgRating.toFixed(1)}</Text>
          <StarRating value={Math.round(avgRating)} size={18} />
          <Text style={s.reviewCount}>{reviews.length} review{reviews.length !== 1 ? 's' : ''}</Text>
        </View>
      )}

      {/* Write review form */}
      {showForm && (
        <View style={s.form}>
          <Text style={s.formTitle}>Leave a Review</Text>
          <StarRating value={rating} onChange={setRating} size={32} />
          {error ? <Text style={s.errorText}>{error}</Text> : null}
          <TextInput
            style={s.input}
            placeholder="Share your experience (optional)..."
            placeholderTextColor="#94A3B8"
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={500}
            textAlignVertical="top"
          />
          <Pressable
            style={[s.submitBtn, (createReview.isPending || rating === 0) && s.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={createReview.isPending || rating === 0}
          >
            {createReview.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={s.submitBtnText}>Submit Review</Text>}
          </Pressable>
        </View>
      )}

      {submitted && (
        <View style={s.successBanner}>
          <Text style={s.successText}>✓ Review submitted — thank you!</Text>
        </View>
      )}

      {/* List */}
      {isLoading ? (
        <ActivityIndicator color="#2563EB" style={{ marginVertical: 16 }} />
      ) : reviews.length === 0 ? (
        <Text style={s.emptyText}>No reviews yet.</Text>
      ) : (
        reviews.map((review) => (
          <View key={review.id} style={s.card}>
            <View style={s.cardHeader}>
              <Avatar
                name={review.author?.full_name ?? 'User'}
                uri={review.author?.avatar_url}
                size={38}
              />
              <View style={s.cardHeaderText}>
                <Text style={s.authorName}>{review.author?.full_name ?? 'Anonymous'}</Text>
                <Text style={s.reviewDate}>
                  {new Date(review.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </Text>
              </View>
              <StarRating value={review.rating} size={14} />
            </View>
            {review.comment ? <Text style={s.comment}>{review.comment}</Text> : null}
          </View>
        ))
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { gap: 12 },

  summary: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#FFFBEB', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#FDE68A',
  },
  avgScore:    { fontSize: 28, fontWeight: '800', color: '#0F172A' },
  reviewCount: { fontSize: 13, color: '#64748B', fontWeight: '500' },

  form: {
    backgroundColor: '#F8FAFC', borderRadius: 14, padding: 16, gap: 12,
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  formTitle:   { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  errorText:   { fontSize: 12, color: '#EF4444', fontWeight: '500' },
  input: {
    borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10,
    padding: 12, fontSize: 14, color: '#0F172A',
    minHeight: 80, backgroundColor: '#fff',
  },
  submitBtn: {
    backgroundColor: '#2563EB', borderRadius: 12,
    paddingVertical: 13, alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText:     { fontSize: 14, fontWeight: '700', color: '#fff' },

  successBanner: {
    backgroundColor: '#F0FDF4', borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: '#BBF7D0',
  },
  successText: { fontSize: 13, fontWeight: '600', color: '#16A34A', textAlign: 'center' },

  emptyText: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingVertical: 16 },

  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 8,
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 1 },
    }),
  },
  cardHeader:     { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardHeaderText: { flex: 1 },
  authorName:     { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  reviewDate:     { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  comment:        { fontSize: 13, color: '#334155', lineHeight: 20 },
});
