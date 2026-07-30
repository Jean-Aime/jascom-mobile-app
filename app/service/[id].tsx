import { useState } from 'react';
import { View, ScrollView, Pressable, StyleSheet, Alert, Modal } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { RatingStars } from '@/src/components/ui/RatingStars';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, MapPin, Clock, ShieldCheck, Star, MessageCircle, Calendar, CheckCircle2, XCircle, AlertCircle, Heart, Flag } from 'lucide-react-native';
import { ReviewsSection } from '@/src/components/ui/ReviewsSection';
import { useServiceById, useCreateBooking } from '@/src/hooks/useServices';
import { useIsBookmarked, useToggleBookmark } from '@/src/hooks/useJobSeeker';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { ReportModal } from '@/src/components/feedback/ReportModal';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { useAuthStore } from '@/src/store/authStore';


const priceUnitLabels: Record<string, string> = {
  hour: 'per hour', day: 'per day', fixed: 'fixed price', project: 'per project',
};

export default function ServiceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const isGuest = useAuthStore((s) => s.isGuest);
  const profile = useAuthStore((s) => s.profile);
  const { data: service, isLoading, error } = useServiceById(id);
  const [showBooking, setShowBooking] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showReport, setShowReport] = useState(false);

  const { data: isFavorited } = useIsBookmarked(id, 'service');
  const toggleBookmark = useToggleBookmark();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16 }}>
          <ListSkeleton count={5} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (error || !service) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">Service not found</Text>
          <Button variant="primary" className="mt-4" onPress={() => router.back()}>Go Back</Button>
        </View>
      </SafeAreaView>
    );
  }

  const provider = service.provider;

  const handleBooking = () => {
    if (isGuest) {
      setShowGuestModal(true);
      return;
    }
    setShowBooking(true);
  };

  const handleFavorite = () => {
    if (isGuest) {
      setShowGuestModal(true);
      return;
    }
    toggleBookmark.mutate({ targetId: id, targetType: 'service', isBookmarked: !!isFavorited });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <View style={styles.headerActions}>
          <Pressable onPress={handleFavorite} hitSlop={8}>
            <Heart size={22} color={isFavorited ? '#EF4444' : '#475569'} strokeWidth={2} fill={isFavorited ? '#EF4444' : 'transparent'} />
          </Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => setShowReport(true)}>
            <Flag size={20} color="#475569" strokeWidth={2} />
          </Pressable>
          <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => {
            if (isGuest) { setShowGuestModal(true); return; }
            if (provider) router.push(`/chat/${provider.id}`);
          }}>
            <MessageCircle size={22} color="#475569" strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Provider card */}
        <Card className="mt-4">
          <Pressable onPress={() => provider && router.push(`/profile/${provider.id}`)}>
            <View style={styles.providerRow}>
              <View style={{ position: 'relative' }}>
                <Avatar name={provider?.full_name ?? 'Provider'} uri={provider?.avatar_url} size={64} />
                {provider?.verification_status === 'verified' ? (
                  <View style={styles.verifiedBadge}><ShieldCheck size={16} color="#2563EB" strokeWidth={2.5} fill="#fff" /></View>
                ) : null}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text variant="h4" weight="bold" className="text-neutral-900">{provider?.full_name ?? 'Provider'}</Text>
                {provider?.professional_title ? <Text variant="caption" className="text-neutral-500">{provider.professional_title}</Text> : null}
                {provider?.location ? <Text variant="caption" className="text-neutral-400">{provider.location}</Text> : null}
                <View style={styles.ratingRow}>
                  <RatingStars rating={service.rating} size={14} />
                  <Text variant="caption" className="text-neutral-600 ml-2">{service.rating.toFixed(1)} ({service.review_count} reviews)</Text>
                </View>
              </View>
            </View>
          </Pressable>
        </Card>

        {/* Service info */}
        <Text variant="h3" weight="bold" className="text-neutral-900 mt-5">{service.title}</Text>
        <Text variant="body" className="text-neutral-600 mt-2 leading-6">{service.description}</Text>

        {/* Price & availability */}
        <Card className="mt-5 flex-row items-center justify-around">
          <View style={styles.statItem}>
            <Text variant="h3" weight="bold" className="text-primary-600">${service.price}</Text>
            <Text variant="caption" className="text-neutral-500">{priceUnitLabels[service.price_unit]}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            {service.is_available ? <Badge variant="success">Available</Badge> : <Badge variant="neutral">Paused</Badge>}
            <Text variant="caption" className="text-neutral-500 mt-1">Status</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.statItem}>
            <Text variant="h4" weight="bold" className="text-neutral-900">{service.booking_count}</Text>
            <Text variant="caption" className="text-neutral-500">Bookings</Text>
          </View>
        </Card>

        {/* Service details */}
        {service.estimated_duration || service.service_area ? (
          <View style={styles.detailSection}>
            {service.estimated_duration ? (
              <View style={styles.detailRow}><Clock size={16} color="#94A3B8" strokeWidth={2} /><Text variant="body" className="text-neutral-700 ml-2">Duration: {service.estimated_duration}</Text></View>
            ) : null}
            {service.service_area ? (
              <View style={styles.detailRow}><MapPin size={16} color="#94A3B8" strokeWidth={2} /><Text variant="body" className="text-neutral-700 ml-2">Area: {service.service_area}</Text></View>
            ) : null}
          </View>
        ) : null}

        {/* Included/Excluded */}
        {service.included_items.length > 0 || service.excluded_items.length > 0 ? (
          <View style={styles.detailSection}>
            {service.included_items.length > 0 ? (
              <View>
                <Text variant="label" weight="semiBold" className="text-neutral-900 mb-2">What's Included</Text>
                {service.included_items.map((item, i) => (
                  <View key={i} style={styles.listItem}><CheckCircle2 size={16} color="#22C55E" strokeWidth={2} /><Text variant="body" className="text-neutral-600 ml-2">{item}</Text></View>
                ))}
              </View>
            ) : null}
            {service.excluded_items.length > 0 ? (
              <View style={{ marginTop: 12 }}>
                <Text variant="label" weight="semiBold" className="text-neutral-900 mb-2">What's Not Included</Text>
                {service.excluded_items.map((item, i) => (
                  <View key={i} style={styles.listItem}><XCircle size={16} color="#EF4444" strokeWidth={2} /><Text variant="body" className="text-neutral-600 ml-2">{item}</Text></View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Requirements */}
        {service.requirements.length > 0 ? (
          <View style={styles.detailSection}>
            <Text variant="label" weight="semiBold" className="text-neutral-900 mb-2">Requirements</Text>
            {service.requirements.map((req, i) => (
              <View key={i} style={styles.listItem}><Star size={14} color="#F59E0B" strokeWidth={2} /><Text variant="body" className="text-neutral-600 ml-2">{req}</Text></View>
            ))}
          </View>
        ) : null}

        {/* Reviews */}
        <View style={styles.detailSection}>
          <Text style={styles.sectionTitle}>Reviews</Text>
          <ReviewsSection targetType="service" targetId={id} canReview={!!user && !isGuest} />
        </View>
      </ScrollView>

      {/* Bottom action bar */}
      <View style={styles.bottomBar}>
        <Button variant="outline" className="mr-3" onPress={() => {
          if (isGuest) { setShowGuestModal(true); return; }
          if (provider) router.push(`/chat/${provider.id}`);
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MessageCircle size={18} color="#2563EB" strokeWidth={2} />
            <Text variant="label" weight="medium" className="text-primary-600 ml-2">Message</Text>
          </View>
        </Button>
        <Button variant="primary" size="lg" className="flex-1" onPress={handleBooking}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Calendar size={18} color="#fff" strokeWidth={2} />
            <Text variant="label" weight="semiBold" className="text-white ml-2">Book Now</Text>
          </View>
        </Button>
      </View>

      <BookingModal visible={showBooking} onClose={() => setShowBooking(false)} service={service} />
      <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Book" message="Create an account to book services, message providers, and save your favourites." action="book" />
      <ReportModal visible={showReport} onClose={() => setShowReport(false)} targetType="service" targetId={service.id} targetLabel="Service" />
    </SafeAreaView>
  );
}

function BookingModal({ visible, onClose, service }: { visible: boolean; onClose: () => void; service: { id: string; provider_id: string; price: number; price_unit: string; title: string } | null }) {
  const createBooking = useCreateBooking();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const handleBook = async () => {
    if (!service) return;
    if (!date || !time || !location) {
      Alert.alert('Missing Fields', 'Please fill in date, time, and location.');
      return;
    }
    const scheduledAt = new Date(`${date}T${time}`).toISOString();
    if (new Date(scheduledAt) < new Date()) {
      Alert.alert('Invalid Date', 'Cannot book in the past.');
      return;
    }
    try {
      await createBooking.mutateAsync({
        serviceId: service.id,
        providerId: service.provider_id,
        scheduledAt,
        location,
        notes: notes || undefined,
        totalPrice: service.price,
      });
      Alert.alert('Success', 'Booking request sent! The provider will respond shortly.', [{ text: 'OK', onPress: () => { onClose(); setDate(''); setTime(''); setLocation(''); setNotes(''); } }]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create booking');
    }
  };

  if (!service) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text variant="h4" weight="bold" className="text-neutral-900">Book: {service.title}</Text>
            <Pressable onPress={onClose} hitSlop={8}><XCircle size={24} color="#94A3B8" strokeWidth={2} /></Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Input label="Date (YYYY-MM-DD)" placeholder="2025-08-15" value={date} onChangeText={setDate} />
            <View style={{ height: 16 }} />
            <Input label="Time (HH:MM)" placeholder="14:30" value={time} onChangeText={setTime} />
            <View style={{ height: 16 }} />
            <Input label="Location" placeholder="Service address" value={location} onChangeText={setLocation} />
            <View style={{ height: 16 }} />
            <Input label="Notes (optional)" placeholder="Any special instructions..." value={notes} onChangeText={setNotes} multiline numberOfLines={3} style={{ minHeight: 80 }} />
            <View style={{ height: 24 }} />
            <View style={styles.priceRow}>
              <Text variant="body" className="text-neutral-600">Estimated Price:</Text>
              <Text variant="h4" weight="bold" className="text-primary-600">${service.price} /{service.price_unit}</Text>
            </View>
            <View style={{ height: 20 }} />
            <Button variant="primary" size="lg" className="w-full" loading={createBooking.isPending} onPress={handleBook}>
              <Text variant="label" weight="semiBold" className="text-white">Confirm Booking</Text>
            </Button>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  providerRow: { flexDirection: 'row', alignItems: 'center' },
  verifiedBadge: { position: 'absolute', bottom: -2, right: -2, backgroundColor: '#fff', borderRadius: 10, padding: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statItem: { alignItems: 'center', flex: 1 },
  divider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  detailSection: { marginTop: 20 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  bottomBar: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
