import { useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { JobCard } from '@/src/components/cards/JobCard';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { ProfessionalCard } from '@/src/components/cards/ProfessionalCard';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import {
  Search,
  Bell,
  Briefcase,
  Wrench,
  TrendingUp,
  Star,
  Sparkles,
  Zap,
  Building2,
  MapPin,
  ChevronRight,
  LogIn,
  Shield,
  Users,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useRecommendedJobs, useRecommendedServices } from '@/src/hooks/useSmartPlatform';
import { useSearchProfessionals } from '@/src/hooks/useJobSeeker';
import { useServices } from '@/src/hooks/useServices';
import { MatchScoreBadge } from '@/src/components/ui/MatchScoreBadge';
import { calculateJobMatchScore } from '@/src/hooks/useSmartPlatform';

const SCREEN_WIDTH = Platform.OS === 'web' ? 430 : require('react-native').Dimensions.get('window').width;

const categories = [
  { icon: Wrench,    label: 'Plumbing',   color: '#2563EB', bg: '#EFF6FF', route: '/(tabs)/services' as const },
  { icon: Zap,       label: 'Electrical', color: '#F59E0B', bg: '#FFFBEB', route: '/(tabs)/services' as const },
  { icon: Briefcase, label: 'Jobs',       color: '#14B8A6', bg: '#F0FDFA', route: '/(tabs)/jobs'     as const },
  { icon: TrendingUp,label: 'Finance',    color: '#22C55E', bg: '#F0FDF4', route: '/(tabs)/jobs'     as const },
  { icon: Building2, label: 'Cleaning',   color: '#8B5CF6', bg: '#F5F3FF', route: '/(tabs)/services' as const },
  { icon: Star,      label: 'Top Rated',  color: '#EF4444', bg: '#FEF2F2', route: '/(tabs)/services' as const },
];

const stats = [
  { value: '12K+', label: 'Jobs Posted' },
  { value: '8K+',  label: 'Professionals' },
  { value: '95%',  label: 'Success Rate' },
];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const profile  = useAuthStore((s) => s.profile);
  const isGuest  = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const avatarName = isGuest ? 'G' : (profile?.full_name || profile?.first_name || 'User');
  const [showGuestModal, setShowGuestModal] = useState(false);

  const { data: recommendedJobs }     = useRecommendedJobs(5);
  const { data: recommendedServices } = useRecommendedServices(6);
  const { data: featuredProfessionals = [] } = useSearchProfessionals();
  const { data: fallbackServices = [] }      = useServices();

  const displayJobs         = recommendedJobs     ?? [];
  const displayServices     = (recommendedServices ?? fallbackServices).slice(0, 6);
  const displayProfessionals = featuredProfessionals.slice(0, 6);

  const handleGuestBookmark = () => setShowGuestModal(true);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>

      {/* ── HEADER ─────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoMark}>
            <Sparkles size={16} color="#fff" strokeWidth={2} />
          </View>
          <View>
            <Text style={styles.logoText}>JACOM</Text>
            <Text style={styles.logoSub}>Connect. Work. Thrive.</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable
            style={styles.iconBtn}
            onPress={() => router.push('/search')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Search"
          >
            <Search size={20} color="#334155" strokeWidth={2} />
          </Pressable>
          <Pressable
            style={styles.iconBtn}
            onPress={() => isGuest ? setShowGuestModal(true) : router.push('/notifications')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color="#334155" strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={() => isGuest ? setShowGuestModal(true) : router.push(`/profile/${profile?.id}`)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Avatar name={avatarName} uri={profile?.avatar_url} size={36} />
          </Pressable>
        </View>
      </View>

      {/* ── GUEST BANNER ───────────────────────────────────── */}
      <GuestBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: 48 }]}
      >

        {/* ── SEARCH BAR ─────────────────────────────────────── */}
        <View style={styles.section}>
          <Pressable
            style={styles.searchBar}
            onPress={() => router.push('/search')}
            accessibilityRole="button"
            accessibilityLabel="Search jobs, services, professionals"
          >
            <View style={styles.searchIconWrap}>
              <Search size={18} color="#2563EB" strokeWidth={2.5} />
            </View>
            <Text style={styles.searchPlaceholder}>
              Search jobs, services, professionals…
            </Text>
            <View style={styles.searchFilter}>
              <MapPin size={14} color="#64748B" strokeWidth={2} />
            </View>
          </Pressable>
        </View>

        {/* ── HERO ───────────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.heroCard}>
            {/* gradient-like layered background */}
            <View style={styles.heroBgCircle1} />
            <View style={styles.heroBgCircle2} />

            <View style={styles.heroContent}>
              <View style={styles.heroLeft}>
                <View style={styles.heroPill}>
                  <Sparkles size={11} color="#93C5FD" strokeWidth={2} />
                  <Text style={styles.heroPillText}>
                    {isGuest ? 'EXPLORE JACOM' : 'WELCOME BACK'}
                  </Text>
                </View>
                <Text style={styles.heroTitle}>
                  {isGuest
                    ? 'Browse jobs &\nservices near you'
                    : 'Find your next\nopportunity'}
                </Text>
                <Text style={styles.heroSub}>
                  {isGuest
                    ? 'Sign in to apply, book, and connect'
                    : 'Discover jobs and services near you'}
                </Text>
                {isGuest && (
                  <Pressable
                    style={styles.heroBtn}
                    onPress={() => { exitGuest(); router.replace('/sign-in'); }}
                    accessibilityRole="button"
                    accessibilityLabel="Sign in"
                  >
                    <LogIn size={14} color="#1D4ED8" strokeWidth={2.5} />
                    <Text style={styles.heroBtnText}>Sign In Free</Text>
                  </Pressable>
                )}
              </View>
              <View style={styles.heroRight}>
                <View style={styles.heroIconRing}>
                  <Sparkles size={28} color="#fff" strokeWidth={1.5} />
                </View>
              </View>
            </View>

            {/* stats row */}
            <View style={styles.statsRow}>
              {stats.map((s, i) => (
                <View key={s.label} style={[styles.statItem, i < stats.length - 1 && styles.statDivider]}>
                  <Text style={styles.statValue}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── CATEGORIES ─────────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Categories</Text>
            <Pressable
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/services')}
              accessibilityRole="button"
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat.label}
                style={styles.categoryItem}
                onPress={() => router.push(cat.route)}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${cat.label}`}
              >
                <View style={[styles.categoryIcon, { backgroundColor: cat.bg }]}>
                  <cat.icon size={22} color={cat.color} strokeWidth={2} />
                </View>
                <Text style={styles.categoryLabel} numberOfLines={1}>
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* ── RECOMMENDED JOBS ───────────────────────────────── */}
        <View style={styles.sectionNoH}>
          <View style={[styles.sectionHeader, styles.sectionHPad]}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>Recommended Jobs</Text>
              {!isGuest && profile && (
                <View style={{ marginLeft: 8 }}>
                  <MatchScoreBadge
                    match={displayJobs[0] ? calculateJobMatchScore(displayJobs[0], profile) : null}
                    size="sm"
                  />
                </View>
              )}
            </View>
            <Pressable
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/jobs')}
              accessibilityRole="button"
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {displayJobs.slice(0, 5).map((job) => (
              <JobCard
                key={job.id}
                job={job}
                company={job.company ?? undefined}
                variant="horizontal"
                onPress={() => router.push(`/job/${job.id}`)}
                onBookmark={handleGuestBookmark}
                isGuest={isGuest}
              />
            ))}
          </ScrollView>
        </View>

        {/* ── FEATURED PROFESSIONALS ─────────────────────────── */}
        <View style={styles.sectionNoH}>
          <View style={[styles.sectionHeader, styles.sectionHPad]}>
            <Text style={styles.sectionTitle}>Featured Professionals</Text>
            <Pressable
              style={styles.seeAllBtn}
              onPress={() => router.push('/search')}
              accessibilityRole="button"
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {displayProfessionals.map((prof) => (
              <ProfessionalCard
                key={prof.id}
                profile={prof}
                variant="horizontal"
                onPress={() => router.push(`/profile/${prof.id}`)}
              />
            ))}
          </ScrollView>
        </View>

        {/* ── GUEST CTA CARD ─────────────────────────────────── */}
        {isGuest && (
          <View style={styles.section}>
            <View style={styles.ctaCard}>
              <View style={styles.ctaIconRow}>
                <View style={styles.ctaIconBubble}>
                  <Shield size={20} color="#2563EB" strokeWidth={2} />
                </View>
                <View style={[styles.ctaIconBubble, { backgroundColor: '#F0FDF4', marginLeft: -8 }]}>
                  <Users size={20} color="#16A34A" strokeWidth={2} />
                </View>
                <View style={[styles.ctaIconBubble, { backgroundColor: '#FFFBEB', marginLeft: -8 }]}>
                  <Star size={20} color="#D97706" strokeWidth={2} />
                </View>
              </View>
              <Text style={styles.ctaTitle}>Unlock the full experience</Text>
              <Text style={styles.ctaSub}>
                Apply for jobs, book professionals, message employers, and track everything — all in one place.
              </Text>
              <View style={styles.ctaBtnRow}>
                <Pressable
                  style={styles.ctaPrimary}
                  onPress={() => { exitGuest(); router.replace('/sign-in'); }}
                  accessibilityRole="button"
                  accessibilityLabel="Sign in"
                >
                  <Text style={styles.ctaPrimaryText}>Sign In</Text>
                </Pressable>
                <Pressable
                  style={styles.ctaSecondary}
                  onPress={() => { exitGuest(); router.replace('/sign-up'); }}
                  accessibilityRole="button"
                  accessibilityLabel="Create account"
                >
                  <Text style={styles.ctaSecondaryText}>Create Account</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* ── RECOMMENDED SERVICES ───────────────────────────── */}
        <View style={styles.sectionNoH}>
          <View style={[styles.sectionHeader, styles.sectionHPad]}>
            <Text style={styles.sectionTitle}>Recommended Services</Text>
            <Pressable
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/services')}
              accessibilityRole="button"
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScroll}
          >
            {displayServices.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                provider={service.provider ?? undefined}
                variant="horizontal"
                onPress={() => router.push(`/service/${service.id}`)}
              />
            ))}
          </ScrollView>
        </View>

        {/* ── LATEST OPPORTUNITIES ───────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Latest Opportunities</Text>
            <Pressable
              style={styles.seeAllBtn}
              onPress={() => router.push('/(tabs)/jobs')}
              accessibilityRole="button"
            >
              <Text style={styles.seeAllText}>See all</Text>
              <ChevronRight size={14} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          {displayJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              company={job.company ?? undefined}
              onPress={() => router.push(`/job/${job.id}`)}
              onBookmark={handleGuestBookmark}
              isGuest={isGuest}
            />
          ))}
        </View>

      </ScrollView>

      <GuestSignInModal
        visible={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Sign in to Save Jobs"
        message="Create an account to bookmark jobs and get notified of new openings."
        action="save"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // ── HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
    lineHeight: 22,
  },
  logoSub: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    letterSpacing: 0.2,
    lineHeight: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  // ── SCROLL
  scroll: {
    paddingTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionNoH: {
    marginBottom: 24,
  },
  sectionHPad: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563EB',
  },

  // ── SEARCH BAR
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginTop: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '400',
  },
  searchFilter: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  // ── HERO
  heroCard: {
    borderRadius: 20,
    backgroundColor: '#1D4ED8',
    overflow: 'hidden',
    padding: 22,
    shadowColor: '#1D4ED8',
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  heroBgCircle1: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -60,
    right: -40,
  },
  heroBgCircle2: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -30,
    left: 20,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  heroLeft: {
    flex: 1,
    paddingRight: 12,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  heroPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#BFDBFE',
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    lineHeight: 30,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroSub: {
    fontSize: 13,
    color: '#BFDBFE',
    lineHeight: 19,
    fontWeight: '400',
    marginBottom: 16,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignSelf: 'flex-start',
  },
  heroBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  heroRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.15)',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 10,
    color: '#BFDBFE',
    fontWeight: '500',
    marginTop: 2,
    letterSpacing: 0.2,
  },

  // ── CATEGORIES
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryItem: {
    alignItems: 'center',
    width: (SCREEN_WIDTH - 40 - 12 * 2) / 3,
    minWidth: 80,
  },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },

  // ── HORIZONTAL SCROLL
  hScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },

  // ── GUEST CTA
  ctaCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaIconRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  ctaIconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  ctaSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  ctaBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  ctaPrimary: {
    flex: 1,
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    shadowColor: '#2563EB',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  ctaSecondary: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ctaSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D4ED8',
  },
});
