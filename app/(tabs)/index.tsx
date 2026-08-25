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
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';
import { rw, rh, rf, hp } from '@/src/utils/responsive';

const SCREEN_WIDTH = Platform.OS === 'web' ? 430 : require('react-native').Dimensions.get('window').width;

const categories = [
  { icon: Wrench,    label: 'Plumbing',   color: colors.primary, bg: colors.primaryLight, route: '/(tabs)/services' as const },
  { icon: Zap,       label: 'Electrical', color: colors.warning, bg: colors.warningLight, route: '/(tabs)/services' as const },
  { icon: Briefcase, label: 'Jobs',       color: colors.info,    bg: colors.infoLight,    route: '/(tabs)/jobs'     as const },
  { icon: TrendingUp,label: 'Finance',    color: colors.success, bg: colors.successLight, route: '/(tabs)/jobs'     as const },
  { icon: Building2, label: 'Cleaning',   color: colors.accent,  bg: colors.accentLight,  route: '/(tabs)/services' as const },
  { icon: Star,      label: 'Top Rated',  color: colors.danger,  bg: colors.dangerLight,  route: '/(tabs)/services' as const },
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
    <View style={[s.root, { paddingTop: insets.top }]}>

      {/* ── HEADER ─────────────────────────────────────────── */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <View style={s.logoMark}>
            <Sparkles size={16} color="#fff" strokeWidth={2} />
          </View>
          <View>
            <Text style={s.logoText}>JACOM</Text>
            <Text style={s.logoSub}>Connect. Work. Thrive.</Text>
          </View>
        </View>
        <View style={s.headerRight}>
          <Pressable
            style={s.iconBtn}
            onPress={() => router.push('/search')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Search"
          >
            <Search size={20} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
          <Pressable
            style={s.iconBtn}
            onPress={() => isGuest ? setShowGuestModal(true) : router.push('/notifications')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={colors.textSecondary} strokeWidth={2} />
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
        contentContainerStyle={[s.scroll, { paddingBottom: 48 }]}
      >

        {/* ── SEARCH BAR ─────────────────────────────────────── */}
        <View style={s.section}>
          <Pressable
            style={s.searchBar}
            onPress={() => router.push('/search')}
            accessibilityRole="button"
            accessibilityLabel="Search jobs, services, professionals"
          >
            <View style={s.searchIconWrap}>
              <Search size={18} color={colors.primary} strokeWidth={2.5} />
            </View>
            <Text style={s.searchPlaceholder}>
              Search jobs, services, professionals…
            </Text>
            <View style={s.searchFilter}>
              <MapPin size={14} color={colors.textMuted} strokeWidth={2} />
            </View>
          </Pressable>
        </View>

        {/* ── HERO ───────────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.heroCard}>
            <View style={s.heroBgCircle1} />
            <View style={s.heroBgCircle2} />

            <View style={s.heroContent}>
              <View style={s.heroLeft}>
                <View style={s.heroPill}>
                  <Sparkles size={11} color="#93C5FD" strokeWidth={2} />
                  <Text style={s.heroPillText}>
                    {isGuest ? 'EXPLORE JACOM' : 'WELCOME BACK'}
                  </Text>
                </View>
                <Text style={s.heroTitle}>
                  {isGuest
                    ? 'Browse jobs &\nservices near you'
                    : 'Find your next\nopportunity'}
                </Text>
                <Text style={s.heroSub}>
                  {isGuest
                    ? 'Sign in to apply, book, and connect'
                    : 'Discover jobs and services near you'}
                </Text>
                {isGuest && (
                  <Pressable
                    style={s.heroBtn}
                    onPress={() => { exitGuest(); router.replace('/sign-in'); }}
                    accessibilityRole="button"
                    accessibilityLabel="Sign in"
                  >
                    <LogIn size={14} color="#1D4ED8" strokeWidth={2.5} />
                    <Text style={s.heroBtnText}>Sign In Free</Text>
                  </Pressable>
                )}
              </View>
              <View style={s.heroRight}>
                <View style={s.heroIconRing}>
                  <Sparkles size={28} color="#fff" strokeWidth={1.5} />
                </View>
              </View>
            </View>

            <View style={s.statsRow}>
              {stats.map((stat, i) => (
                <View key={stat.label} style={[s.statItem, i < stats.length - 1 && s.statDivider]}>
                  <Text style={s.statValue}>{stat.value}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* ── CATEGORIES ─────────────────────────────────────── */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Popular Categories</Text>
            <Pressable
              style={s.seeAllBtn}
              onPress={() => router.push('/(tabs)/services')}
              accessibilityRole="button"
            >
              <Text style={s.seeAllText}>See all</Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2.5} />
            </Pressable>
          </View>
          <View style={s.categoryGrid}>
            {categories.map((cat) => (
              <Pressable
                key={cat.label}
                style={s.categoryItem}
                onPress={() => router.push(cat.route)}
                accessibilityRole="button"
                accessibilityLabel={`Browse ${cat.label}`}
              >
                <View style={[s.categoryIcon, { backgroundColor: cat.bg }]}>
                  <cat.icon size={22} color={cat.color} strokeWidth={2} />
                </View>
                <Text style={s.categoryLabel} numberOfLines={1}>
                  {cat.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* ── RECOMMENDED JOBS ───────────────────────────────── */}
        <View style={s.sectionNoH}>
          <View style={[s.sectionHeader, s.sectionHPad]}>
            <View style={s.sectionTitleRow}>
              <Text style={s.sectionTitle}>Recommended Jobs</Text>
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
              style={s.seeAllBtn}
              onPress={() => router.push('/(tabs)/jobs')}
              accessibilityRole="button"
            >
              <Text style={s.seeAllText}>See all</Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.hScroll}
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
        <View style={s.sectionNoH}>
          <View style={[s.sectionHeader, s.sectionHPad]}>
            <Text style={s.sectionTitle}>Featured Professionals</Text>
            <Pressable
              style={s.seeAllBtn}
              onPress={() => router.push('/search')}
              accessibilityRole="button"
            >
              <Text style={s.seeAllText}>See all</Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.hScroll}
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
          <View style={s.section}>
            <View style={s.ctaCard}>
              <View style={s.ctaIconRow}>
                <View style={s.ctaIconBubble}>
                  <Shield size={20} color={colors.primary} strokeWidth={2} />
                </View>
                <View style={[s.ctaIconBubble, { backgroundColor: colors.successLight, marginLeft: -8 }]}>
                  <Users size={20} color={colors.successDark} strokeWidth={2} />
                </View>
                <View style={[s.ctaIconBubble, { backgroundColor: colors.warningLight, marginLeft: -8 }]}>
                  <Star size={20} color={colors.warningDark} strokeWidth={2} />
                </View>
              </View>
              <Text style={s.ctaTitle}>Unlock the full experience</Text>
              <Text style={s.ctaSub}>
                Apply for jobs, book professionals, message employers, and track everything — all in one place.
              </Text>
              <View style={s.ctaBtnRow}>
                <Pressable
                  style={s.ctaPrimary}
                  onPress={() => { exitGuest(); router.replace('/sign-in'); }}
                  accessibilityRole="button"
                  accessibilityLabel="Sign in"
                >
                  <Text style={s.ctaPrimaryText}>Sign In</Text>
                </Pressable>
                <Pressable
                  style={s.ctaSecondary}
                  onPress={() => { exitGuest(); router.replace('/sign-up'); }}
                  accessibilityRole="button"
                  accessibilityLabel="Create account"
                >
                  <Text style={s.ctaSecondaryText}>Create Account</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* ── RECOMMENDED SERVICES ───────────────────────────── */}
        <View style={s.sectionNoH}>
          <View style={[s.sectionHeader, s.sectionHPad]}>
            <Text style={s.sectionTitle}>Recommended Services</Text>
            <Pressable
              style={s.seeAllBtn}
              onPress={() => router.push('/(tabs)/services')}
              accessibilityRole="button"
            >
              <Text style={s.seeAllText}>See all</Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2.5} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.hScroll}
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
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Text style={s.sectionTitle}>Latest Opportunities</Text>
            <Pressable
              style={s.seeAllBtn}
              onPress={() => router.push('/(tabs)/jobs')}
              accessibilityRole="button"
            >
              <Text style={s.seeAllText}>See all</Text>
              <ChevronRight size={14} color={colors.primary} strokeWidth={2.5} />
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

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  // ── HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: hp(),
    paddingVertical: spacing.md,
    backgroundColor: colors.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoMark: {
    width: rw(34),
    height: rw(34),
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: rf(18, 16, 22),
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    lineHeight: 22,
  },
  logoSub: {
    fontSize: 11,
    color: colors.textPlaceholder,
    fontWeight: '500',
    letterSpacing: 0.2,
    lineHeight: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: rw(36),
    height: rw(36),
    borderRadius: radii.lg,
    backgroundColor: colors.bgMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },

  // ── SCROLL
  scroll: {
    paddingTop: spacing.xs,
  },
  section: {
    paddingHorizontal: hp(),
    marginBottom: spacing.xxl,
  },
  sectionNoH: {
    marginBottom: spacing.xxl,
  },
  sectionHPad: {
    paddingHorizontal: hp(),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rh(14),
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: rf(17, 15, 20),
    fontWeight: '700',
    color: colors.textPrimary,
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
    color: colors.primary,
  },

  // ── SEARCH BAR
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: rw(14),
    paddingVertical: rh(13),
    marginTop: rh(4),
    ...shadows.card,
  },
  searchIconWrap: {
    width: rw(32),
    height: rw(32),
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rw(10),
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: colors.textPlaceholder,
    fontWeight: '400',
  },
  searchFilter: {
    width: rw(32),
    height: rw(32),
    borderRadius: radii.sm,
    backgroundColor: colors.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: rw(8),
  },

  // ── HERO
  heroCard: {
    borderRadius: radii['3xl'],
    backgroundColor: colors.primaryDark,
    overflow: 'hidden',
    padding: rw(22),
    ...shadows.strong,
  },
  heroBgCircle1: {
    position: 'absolute',
    width: rw(180),
    height: rw(180),
    borderRadius: rw(90),
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -60,
    right: -40,
  },
  heroBgCircle2: {
    position: 'absolute',
    width: rw(120),
    height: rw(120),
    borderRadius: rw(60),
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -30,
    left: 20,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: rh(20),
  },
  heroLeft: {
    flex: 1,
    paddingRight: rw(12),
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: radii.pill,
    paddingHorizontal: rw(10),
    paddingVertical: rh(4),
    alignSelf: 'flex-start',
    marginBottom: rh(10),
  },
  heroPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#BFDBFE',
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: rf(24, 20, 28),
    fontWeight: '800',
    color: '#fff',
    lineHeight: rw(30),
    letterSpacing: -0.5,
    marginBottom: rh(8),
  },
  heroSub: {
    fontSize: 13,
    color: '#BFDBFE',
    lineHeight: 19,
    fontWeight: '400',
    marginBottom: rh(16),
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderRadius: radii.lg,
    paddingHorizontal: rw(14),
    paddingVertical: rh(9),
    alignSelf: 'flex-start',
  },
  heroBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  heroRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconRing: {
    width: rw(72),
    height: rw(72),
    borderRadius: rw(36),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radii.lg,
    paddingVertical: rh(12),
    paddingHorizontal: spacing.sm,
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
    fontSize: rf(16, 14, 18),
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
    gap: rw(12),
  },
  categoryItem: {
    alignItems: 'center',
    width: (SCREEN_WIDTH - hp() * 2 - rw(12) * 2) / 3,
    minWidth: rw(80),
  },
  categoryIcon: {
    width: rw(56),
    height: rw(56),
    borderRadius: radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rh(7),
    ...shadows.sm,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },

  // ── HORIZONTAL SCROLL
  hScroll: {
    paddingHorizontal: hp(),
    gap: rw(12),
  },

  // ── GUEST CTA
  ctaCard: {
    backgroundColor: colors.bgCard,
    borderRadius: radii['3xl'],
    padding: rw(22),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
    ...shadows.card,
  },
  ctaIconRow: {
    flexDirection: 'row',
    marginBottom: rh(16),
  },
  ctaIconBubble: {
    width: rw(44),
    height: rw(44),
    borderRadius: rw(22),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  ctaTitle: {
    fontSize: rf(18, 16, 22),
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: rh(8),
  },
  ctaSub: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: rh(20),
    paddingHorizontal: rw(8),
  },
  ctaBtnRow: {
    flexDirection: 'row',
    gap: rw(10),
    width: '100%',
  },
  ctaPrimary: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    paddingVertical: rh(13),
    alignItems: 'center',
    ...shadows.button,
  },
  ctaPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  ctaSecondary: {
    flex: 1,
    backgroundColor: colors.bgSubtle,
    borderRadius: radii.lg,
    paddingVertical: rh(13),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  ctaSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
