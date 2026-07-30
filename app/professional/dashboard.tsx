import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { Calendar, Wrench, Star, TrendingUp, Clock, CheckCircle2, AlertCircle, Plus, ChevronRight, Briefcase, User } from 'lucide-react-native';
import { useProfessionalDashboard, useMyServices, useMyBookings } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';

export default function ProfessionalDashboardScreen() {
  const profile = useAuthStore((s) => s.profile);
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const { data: stats, isLoading, error } = useProfessionalDashboard();
  const { data: services } = useMyServices();
  const { data: bookings } = useMyBookings('provider');

  if (isGuest) {
    return (
      <View style={styles.root}>
        <Header title="Dashboard" subtitle="Professional overview" showActions={false} />
        <View style={styles.guestCenter}>
          <View style={styles.guestIcon}><Wrench size={48} color="#2563EB" strokeWidth={1.5} /></View>
          <Text variant="h4" weight="bold" style={styles.guestTitle}>Sign in to access your dashboard</Text>
          <Text variant="body" style={styles.guestSub}>Manage your services, bookings, and professional profile.</Text>
          <Pressable onPress={() => { exitGuest(); router.replace('/sign-in'); }} style={styles.signInBtn}>
            <Text variant="label" weight="semiBold" style={styles.signInBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.root}>
        <Header title="Dashboard" subtitle="Professional overview" showActions />
        <EmptyState icon={<AlertCircle size={56} color="#EF4444" strokeWidth={1.5} />} title="Something went wrong" description="We couldn't load your dashboard." />
      </View>
    );
  }

  const statCards = [
    { icon: Calendar, label: 'Active Bookings', value: stats?.activeBookings ?? 0, color: '#2563EB', bgColor: '#EFF6FF' },
    { icon: Clock, label: "Today's Schedule", value: stats?.todaysSchedule ?? 0, color: '#F59E0B', bgColor: '#FFFBEB' },
    { icon: Wrench, label: 'Active Services', value: stats?.activeServices ?? 0, color: '#14B8A6', bgColor: '#F0FDFA' },
    { icon: CheckCircle2, label: 'Completed Jobs', value: stats?.completedJobs ?? 0, color: '#22C55E', bgColor: '#F0FDF4' },
  ];

  const pendingBookings = (bookings ?? []).filter((b) => b.status === 'pending').slice(0, 5);

  return (
    <View style={styles.root}>
      <Header title="Dashboard" subtitle={profile?.professional_title ?? 'Professional'} showAvatar avatarName={profile?.full_name ?? 'User'} avatarUri={profile?.avatar_url} />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Profile completion */}
        <Card className="mt-2">
          <View style={styles.completionRow}>
            <Text variant="label" weight="medium" className="text-neutral-700">Profile Completion</Text>
            <Text variant="label" weight="bold" className="text-primary-600">{stats?.profileCompletion ?? 0}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${stats?.profileCompletion ?? 0}%` }]} />
          </View>
          {stats && stats.profileCompletion < 100 ? (
            <Pressable onPress={() => router.push('/professional-setup')} style={styles.completeLink}>
              <Text variant="caption" weight="medium" className="text-primary-600">Complete your profile</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2} />
            </Pressable>
          ) : null}
        </Card>

        {/* Quick actions */}
        <View style={styles.quickActions}>
          <Pressable onPress={() => router.push('/professional/service-edit')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#EFF6FF' }]}><Plus size={20} color="#2563EB" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">New Service</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/professional/services')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#F0FDFA' }]}><Wrench size={20} color="#14B8A6" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">My Services</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/bookings')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FFFBEB' }]}><Calendar size={20} color="#F59E0B" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">Bookings</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/professional-setup')} style={styles.quickActionBtn}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#F0FDF4' }]}><User size={20} color="#22C55E" strokeWidth={2} /></View>
            <Text variant="caption" weight="medium" className="text-neutral-700">Profile</Text>
          </Pressable>
        </View>

        {/* Stats grid */}
        {isLoading ? (
          <Text variant="body" className="text-neutral-400 text-center mt-8">Loading stats...</Text>
        ) : (
          <View style={styles.statsGrid}>
            {statCards.map((stat) => (
              <Card key={stat.label} className="flex-1 items-center" padded={false}>
                <View style={[styles.statIcon, { backgroundColor: stat.bgColor }]}>
                  <stat.icon size={20} color={stat.color} strokeWidth={2} />
                </View>
                <Text variant="h3" weight="bold" className="text-neutral-900 mt-2">{stat.value}</Text>
                <Text variant="caption" className="text-neutral-500 text-center">{stat.label}</Text>
              </Card>
            ))}
          </View>
        )}

        {/* Rating & Reviews */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Star size={18} color="#F59E0B" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Reputation</Text>
          </View>
          <Card>
            <View style={styles.reputationRow}>
              <View style={styles.reputationItem}>
                <Text variant="h3" weight="bold" className="text-warning-600">{stats?.rating.toFixed(1) ?? '0.0'}</Text>
                <Text variant="caption" className="text-neutral-500">Rating</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.reputationItem}>
                <Text variant="h3" weight="bold" className="text-neutral-900">{stats?.reviewCount ?? 0}</Text>
                <Text variant="caption" className="text-neutral-500">Reviews</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.reputationItem}>
                <Text variant="h3" weight="bold" className="text-primary-600">{stats?.bookingRequests ?? 0}</Text>
                <Text variant="caption" className="text-neutral-500">Requests</Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Pending booking requests */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={18} color="#F59E0B" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Pending Requests</Text>
          </View>
          {pendingBookings.length > 0 ? (
            pendingBookings.map((b) => (
              <Pressable key={b.id} onPress={() => router.push('/bookings')}>
                <Card className="mb-3">
                  <View style={styles.bookingRow}>
                    <Avatar name={b.customer?.full_name ?? 'Customer'} uri={b.customer?.avatar_url} size={40} />
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{b.customer?.full_name ?? 'Unknown'}</Text>
                      <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{b.service?.title ?? 'Service'}</Text>
                    </View>
                    <Badge variant="warning">Pending</Badge>
                  </View>
                </Card>
              </Pressable>
            ))
          ) : (
            <Text variant="body" className="text-neutral-400 text-center mt-4">No pending requests.</Text>
          )}
        </View>

        {/* My services preview */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Briefcase size={18} color="#14B8A6" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">My Services</Text>
          </View>
          {services && services.length > 0 ? (
            services.slice(0, 3).map((s) => (
              <Pressable key={s.id} onPress={() => router.push(`/service/${s.id}`)}>
                <Card className="mb-3">
                  <View style={styles.serviceRow}>
                    <View style={{ flex: 1 }}>
                      <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{s.title}</Text>
                      <Text variant="caption" className="text-neutral-500 capitalize">{s.category.replace(/_/g, ' ')}</Text>
                    </View>
                    <Text variant="label" weight="bold" className="text-primary-600">${s.price}</Text>
                    <Badge variant={s.is_available ? 'success' : 'neutral'}>{s.is_available ? 'Active' : 'Paused'}</Badge>
                  </View>
                </Card>
              </Pressable>
            ))
          ) : (
            <Text variant="body" className="text-neutral-400 text-center mt-4">No services created yet.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  guestCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  guestIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  guestTitle: { color: '#0F172A', marginTop: 16 },
  guestSub: { color: '#64748B', textAlign: 'center', marginTop: 8 },
  signInBtn: { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  signInBtnText: { color: '#fff' },
  completionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressBar: { height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#2563EB', borderRadius: 3 },
  completeLink: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20, marginBottom: 20 },
  quickActionBtn: { alignItems: 'center', gap: 6 },
  quickActionIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  reputationRow: { flexDirection: 'row', alignItems: 'center' },
  reputationItem: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  bookingRow: { flexDirection: 'row', alignItems: 'center' },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
