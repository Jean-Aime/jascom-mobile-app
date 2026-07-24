import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { RatingStars } from '@/src/components/ui/RatingStars';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, MapPin, ShieldCheck, Star, Briefcase,
  Award, FileText, Mail, Phone, Calendar, Flag, MoreVertical, Lock,
} from 'lucide-react-native';
import { getProfileById, getReviewsForTarget } from '@/src/data/mockData';
import { useAuthStore } from '@/src/store/authStore';
import { usePresence, useStartConversation } from '@/src/hooks/useSmartPlatform';
import { OnlineStatus } from '@/src/components/ui/OnlineStatus';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { ReportModal } from '@/src/components/feedback/ReportModal';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = getProfileById(id);
  const reviews = profile ? getReviewsForTarget(profile.id) : [];
  const isGuest = useAuthStore((s) => s.isGuest);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { data: presence } = usePresence(id);
  const startConversation = useStartConversation();

  if (!profile) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorWrap}>
          <Text variant="h4" weight="bold" className="text-neutral-900">Profile not found</Text>
          <Button variant="primary" className="mt-4" onPress={() => router.back()}>Go back</Button>
        </View>
      </SafeAreaView>
    );
  }

  const skills: string[] = [];
  const experience: { title: string; company: string; period: string; description: string }[] = [];

  const handleMessage = async () => {
    if (isGuest) {
      setShowGuestModal(true);
      return;
    }
    try {
      const convId = await startConversation.mutateAsync(profile.id);
      router.push(`/chat/${convId}`);
    } catch {
      // fallback
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityLabel="Go back">
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setShowMenu(!showMenu)} hitSlop={8} accessibilityLabel="More options">
          <MoreVertical size={22} color="#475569" strokeWidth={2} />
        </Pressable>
        {showMenu ? (
          <View style={styles.menuDropdown}>
            <Pressable onPress={() => { setShowReport(true); setShowMenu(false); }} style={styles.menuItem}>
              <Flag size={16} color="#EF4444" strokeWidth={2} />
              <Text variant="label" className="text-danger-500 ml-3">Report User</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Profile header */}
        <Card className="mt-4 items-center">
          <View style={{ position: 'relative' }}>
            <Avatar name={profile.full_name} uri={profile.avatar_url} size={88} />
            {profile.verification_status === 'verified' ? (
              <View style={{ position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fff', borderRadius: 14, padding: 3 }}>
                <ShieldCheck size={20} color="#2563EB" strokeWidth={2.5} fill="#fff" />
              </View>
            ) : null}
          </View>
          <View style={styles.nameRow}>
            <Text variant="h3" weight="bold" className="text-neutral-900">{profile.full_name}</Text>
            {profile.verification_status === 'verified' ? <Badge variant="primary"><ShieldCheck size={11} color="#1D4ED8" strokeWidth={2.5} /> Verified</Badge> : null}
          </View>
          <Text variant="body" className="text-neutral-500 mt-1">{profile.role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</Text>
          <View style={{ marginTop: 6 }}>
            <OnlineStatus presence={presence ?? null} size="md" />
          </View>
          {profile.location ? (
            <View style={styles.locationRow}>
              <MapPin size={14} color="#94A3B8" strokeWidth={2} />
              <Text variant="caption" className="text-neutral-500 ml-1">{profile.location}</Text>
            </View>
          ) : null}
        </Card>

        {/* Stats */}
        <Card className="mt-4 flex-row justify-around">
          <View style={styles.statItem}>
            <Text variant="h4" weight="bold" className="text-neutral-900">{profile.rating.toFixed(1)}</Text>
            <RatingStars rating={profile.rating} size={11} />
            <Text variant="caption" className="text-neutral-500 mt-1">{profile.review_count} reviews</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text variant="h4" weight="bold" className="text-neutral-900">{profile.completed_jobs}</Text>
            <Briefcase size={16} color="#94A3B8" strokeWidth={2} />
            <Text variant="caption" className="text-neutral-500 mt-1">Completed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text variant="h4" weight="bold" className="text-neutral-900">{skills.length}</Text>
            <Award size={16} color="#94A3B8" strokeWidth={2} />
            <Text variant="caption" className="text-neutral-500 mt-1">Skills</Text>
          </View>
        </Card>

        {/* Actions */}
        <View style={styles.actionRow}>
          <Button
            variant="primary"
            className="flex-1"
            onPress={handleMessage}
            accessibilityLabel={isGuest ? 'Sign in to message this user' : `Message ${profile.full_name}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Mail size={18} color="#fff" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-white ml-2">Message</Text>
            </View>
          </Button>
          <Button
            variant="outline"
            className="ml-3"
            onPress={() => {
              if (isGuest) { setShowGuestModal(true); return; }
              if (profile.phone) { Linking.openURL(`tel:${profile.phone}`).catch(() => {}); }
            }}
            accessibilityLabel={isGuest ? 'Sign in to call this user' : `Call ${profile.full_name}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Phone size={18} color={isGuest ? '#CBD5E1' : '#2563EB'} strokeWidth={2} />
              {isGuest ? <Lock size={12} color="#CBD5E1" strokeWidth={2.5} /> : null}
            </View>
          </Button>
        </View>

        {/* About */}
        {profile.bio ? (
          <>
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-2">About</Text>
            <Text variant="body" className="text-neutral-600 leading-6">{profile.bio}</Text>
          </>
        ) : null}

        {/* Skills */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Skills</Text>
        <View style={styles.skillsWrap}>
          {skills.length > 0 ? (
            skills.map((skill: string, i: number) => (
              <View key={i} style={styles.skillChip}><Text variant="caption" weight="medium" className="text-primary-700">{skill}</Text></View>
            ))
          ) : (
            <Text variant="body" className="text-neutral-500">No skills listed yet</Text>
          )}
        </View>

        {/* Experience */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Experience</Text>
        {experience.length > 0 ? (
          experience.map((exp: { title: string; company: string; period: string; description: string }, i: number) => (
            <Card key={i} className="mb-3">
              <View style={styles.expHeader}>
                <View style={styles.expIcon}><Briefcase size={18} color="#2563EB" strokeWidth={2} /></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text variant="label" weight="semiBold" className="text-neutral-900">{exp.title}</Text>
                  <Text variant="caption" className="text-neutral-500">{exp.company}</Text>
                  <View style={styles.expPeriod}>
                    <Calendar size={11} color="#94A3B8" strokeWidth={2} />
                    <Text variant="caption" className="text-neutral-400 ml-1">{exp.period}</Text>
                  </View>
                </View>
              </View>
              <Text variant="body" className="text-neutral-600 mt-2">{exp.description}</Text>
            </Card>
          ))
        ) : (
          <Text variant="body" className="text-neutral-500">No experience listed yet</Text>
        )}

        {/* Reviews */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Reviews</Text>
        {reviews.length > 0 ? (
          reviews.map((review) => {
            const author = getProfileById(review.author_id);
            return (
              <Card key={review.id} className="mb-3">
                <View style={styles.reviewHeader}>
                  <Avatar name={author?.full_name ?? 'User'} uri={author?.avatar_url} size={36} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900">{author?.full_name}</Text>
                    <RatingStars rating={review.rating} size={11} />
                  </View>
                </View>
                <Text variant="body" className="text-neutral-600 mt-2">{review.comment}</Text>
              </Card>
            );
          })
        ) : (
          <Text variant="body" className="text-neutral-500">No reviews yet</Text>
        )}
      </ScrollView>

      <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Message" message="Create an account to chat with other users on JACOM CONNECT." action="message" />
      <ReportModal visible={showReport} onClose={() => setShowReport(false)} targetType="user" targetId={profile.id} targetLabel="User" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  menuDropdown: { position: 'absolute', top: 40, right: 20, backgroundColor: '#fff', borderRadius: 12, padding: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 100, minWidth: 150 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statItem: { alignItems: 'center', flex: 1, gap: 4 },
  statDivider: { width: 1, height: 50, backgroundColor: '#E2E8F0' },
  actionRow: { flexDirection: 'row', marginTop: 16 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EFF6FF' },
  expHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  expIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  expPeriod: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center' },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
});
