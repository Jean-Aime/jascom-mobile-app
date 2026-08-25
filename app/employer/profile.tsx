import { View, ScrollView, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { useAuthStore } from '@/src/store/authStore';
import { useMyCompany, useEmployerDashboard } from '@/src/hooks/useEmployer';
import {
  Settings, Building2, ShieldCheck, Bell, LogOut, ChevronRight,
  Briefcase, Users, Calendar, Edit3, MapPin, Globe, Phone, Mail,
  HelpCircle, FileText, MessageSquare, Star, Lock, Palette,
  BarChart3, ExternalLink,
} from 'lucide-react-native';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
import { rw, rh, hp, rf } from '@/src/utils/responsive';

// ── Menu Section Config ──

type MenuItem = {
  icon: React.ElementType;
  label: string;
  subtitle?: string;
  color: string;
  bg: string;
  route?: string;
  onPress?: () => void;
};

const COMPANY_ITEMS: MenuItem[] = [
  { icon: Building2,   label: 'Company Profile',   subtitle: 'Edit your company details', color: colors.primary, bg: colors.primaryLight, route: '/company-setup' },
  { icon: ShieldCheck, label: 'Verification',      subtitle: 'Verify your company', color: colors.success, bg: colors.successLight, route: '/company-verification' },
  { icon: Palette,     label: 'Branding',          subtitle: 'Logo, cover photo', color: colors.accent, bg: colors.accentLight, route: '/company-setup' },
];

const HIRING_ITEMS: MenuItem[] = [
  { icon: Briefcase,   label: 'Job Postings',      subtitle: 'Manage your jobs', color: colors.primary, bg: colors.primaryLight, route: '/employer/jobs' },
  { icon: Users,       label: 'Applicant Pipeline', subtitle: 'Review candidates', color: colors.info, bg: colors.infoLight, route: '/employer/applicants' },
  { icon: Calendar,    label: 'Interview Schedule',  subtitle: 'Upcoming interviews', color: colors.accent, bg: colors.accentLight, route: '/employer/interviews' },
  { icon: BarChart3,   label: 'Analytics',          subtitle: 'Recruitment insights', color: colors.warning, bg: colors.warningLight },
];

const APP_ITEMS: MenuItem[] = [
  { icon: Bell,        label: 'Notifications',     subtitle: 'Manage alerts', color: colors.danger, bg: colors.dangerLight, route: '/notifications' },
  { icon: Lock,        label: 'Privacy & Security', subtitle: 'Account security', color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
  { icon: Settings,    label: 'App Settings',      subtitle: 'Preferences', color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
];

const SUPPORT_ITEMS: MenuItem[] = [
  { icon: HelpCircle,  label: 'Help Center',       subtitle: 'FAQs and guides', color: colors.info, bg: colors.infoLight },
  { icon: MessageSquare, label: 'Contact Support',  subtitle: 'Get help', color: colors.accent, bg: colors.accentLight },
  { icon: Star,        label: 'Rate the App',       subtitle: 'Share feedback', color: colors.warning, bg: colors.warningLight },
  { icon: FileText,    label: 'Terms of Service',   subtitle: 'Legal', color: colors.neutral, bg: colors.neutralLight },
];

function MenuSection({ title, items }: { title: string; items: MenuItem[] }) {
  return (
    <View style={s.menuSection}>
      <Text style={s.sectionLabel}>{title}</Text>
      <View style={s.menuCard}>
        {items.map((item, i) => (
          <Pressable
            key={item.label}
            onPress={() => item.route ? router.push(item.route as any) : item.onPress?.()}
            style={({ pressed }) => [
              s.menuRow,
              i < items.length - 1 && s.menuRowBorder,
              pressed && { opacity: 0.7 },
            ]}
          >
            <View style={[s.menuIcon, { backgroundColor: item.bg }]}>
              <item.icon size={rw(18)} color={item.color} strokeWidth={2} />
            </View>
            <View style={s.menuTextWrap}>
              <Text style={s.menuLabel}>{item.label}</Text>
              {item.subtitle && (
                <Text style={s.menuSubtitle}>{item.subtitle}</Text>
              )}
            </View>
            <ChevronRight size={rw(16)} color={colors.border} strokeWidth={2} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function EmployerProfileScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const { data: company } = useMyCompany();
  const { data: stats } = useEmployerDashboard();

  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'Employer';
  const completion = company?.profile_completion ?? 0;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <View style={s.container}>
      <ScrollView contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]} showsVerticalScrollIndicator={false}>

        {/* ═══ PROFILE HEADER ═══ */}
        <View style={s.profileHeader}>
          {/* Gradient background overlay */}
          <View style={s.profileBg} />

          <View style={s.profileContent}>
            <Avatar name={displayName} uri={profile?.avatar_url} size={rw(80)} />
            <Text style={s.profileName} numberOfLines={1}>{displayName}</Text>
            {profile?.professional_title && (
              <Text style={s.profileTitle} numberOfLines={1}>{profile.professional_title}</Text>
            )}
            <Text style={s.profileEmail} numberOfLines={1}>{user?.email ?? ''}</Text>

            {/* Role + Company badges */}
            <View style={s.badgeRow}>
              <View style={s.roleBadge}>
                <Briefcase size={rw(11)} color={colors.primary} strokeWidth={2.5} />
                <Text style={s.roleBadgeText}>Employer</Text>
              </View>
              {company && (
                <Pressable onPress={() => router.push('/company-setup')} style={s.companyBadge}>
                  <Building2 size={rw(11)} color={colors.success} strokeWidth={2.5} />
                  <Text style={s.companyBadgeText} numberOfLines={1}>{company.name}</Text>
                  <Edit3 size={rw(10)} color={colors.success} strokeWidth={2} />
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* ═══ STATS ═══ */}
        <View style={s.statsRow}>
          {[
            { label: 'Active Jobs', value: stats?.activeJobs ?? 0, color: colors.primary, route: '/employer/jobs' },
            { label: 'Applicants', value: stats?.totalApplicants ?? 0, color: colors.info, route: '/employer/applicants' },
            { label: 'Interviews', value: stats?.interviewsScheduled ?? 0, color: colors.accent, route: '/employer/interviews' },
            { label: 'Hires', value: stats?.hiresMade ?? 0, color: colors.success, route: undefined },
          ].map((stat) => (
            <Pressable
              key={stat.label}
              onPress={() => stat.route && router.push(stat.route as any)}
              style={[s.statCard, { flex: 1 }]}
            >
              <Text style={[s.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={s.statLabel}>{stat.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* ═══ COMPLETION ═══ */}
        {completion < 100 && (
          <Pressable onPress={() => router.push('/company-setup')} style={s.completionCard}>
            <View style={s.completionHeader}>
              <View style={s.completionInfo}>
                <Text style={s.completionTitle}>Profile Completion</Text>
                <Text style={s.completionSub}>Complete your profile to improve visibility</Text>
              </View>
              <Text style={s.completionPct}>{completion}%</Text>
            </View>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, {
                width: `${completion}%` as `${number}%`,
                backgroundColor: completion >= 80 ? colors.success : completion >= 50 ? colors.warning : colors.primary,
              }]} />
            </View>
          </Pressable>
        )}

        {/* ═══ MENU SECTIONS ═══ */}
        <MenuSection title="Company" items={COMPANY_ITEMS} />
        <MenuSection title="Hiring" items={HIRING_ITEMS} />
        <MenuSection title="App" items={APP_ITEMS} />
        <MenuSection title="Support" items={SUPPORT_ITEMS} />

        {/* ═══ SIGN OUT ═══ */}
        <Pressable onPress={handleSignOut} style={({ pressed }) => [s.signOutBtn, pressed && { opacity: 0.8 }]}>
          <LogOut size={rw(18)} color={colors.danger} strokeWidth={2} />
          <Text style={s.signOutText}>Sign Out</Text>
        </Pressable>

        <Text style={s.version}>JACOM CONNECT v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll:    { paddingTop: spacing.lg, paddingBottom: rh(40) },

  // ── Profile Header ──
  profileHeader: { backgroundColor: colors.bgCard, borderRadius: radii['3xl'], overflow: 'hidden', marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  profileBg:     { height: rh(60), backgroundColor: colors.primaryLight },
  profileContent: { alignItems: 'center', paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, marginTop: -rw(40) },
  profileName:   { fontSize: rf(22, 18, 26), fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.4, marginTop: spacing.md },
  profileTitle:  { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  profileEmail:  { fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },

  badgeRow:      { flexDirection: 'row', gap: rw(8), marginTop: spacing.md },
  roleBadge:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: rh(5), gap: rw(4), borderWidth: 1, borderColor: colors.primaryBorder },
  roleBadgeText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  companyBadge:  { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.successLight, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: rh(5), gap: rw(4), borderWidth: 1, borderColor: colors.successBorder },
  companyBadgeText: { fontSize: 12, fontWeight: '600', color: colors.successDark, maxWidth: rw(120) },

  // ── Stats ──
  statsRow:  { flexDirection: 'row', gap: rw(6), marginBottom: spacing.md },
  statCard:  { backgroundColor: colors.bgCard, borderRadius: radii.xl, padding: rw(14), alignItems: 'center', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  statValue: { fontSize: rf(22, 18, 26), fontWeight: '800', letterSpacing: -0.5 },
  statLabel: { fontSize: 11, color: colors.textPlaceholder, fontWeight: '500', marginTop: rh(2) },

  // ── Completion ──
  completionCard:   { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  completionHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  completionInfo:   { flex: 1 },
  completionTitle:  { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  completionSub:    { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  completionPct:    { fontSize: 20, fontWeight: '800', color: colors.primary },
  progressTrack:    { height: 6, backgroundColor: colors.border, borderRadius: radii.pill, overflow: 'hidden' },
  progressFill:     { height: '100%', borderRadius: radii.pill },

  // ── Menu Sections ──
  menuSection: { marginBottom: spacing.md },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textPlaceholder, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: spacing.sm, marginLeft: rw(4) },
  menuCard:    { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  menuRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md + rh(2) },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  menuIcon:    { width: rw(38), height: rw(38), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  menuTextWrap: { flex: 1 },
  menuLabel:   { fontSize: 14, fontWeight: '600', color: colors.textPrimary, letterSpacing: -0.1 },
  menuSubtitle: { fontSize: 11, color: colors.textPlaceholder, fontWeight: '400', marginTop: 1 },

  // ── Sign Out ──
  signOutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14), borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.dangerBorder, backgroundColor: colors.dangerLight, marginBottom: spacing.md, gap: rw(8) },
  signOutText: { fontSize: 14, fontWeight: '600', color: colors.danger },
  version:     { fontSize: 12, color: colors.border, textAlign: 'center', marginBottom: spacing.sm },
});
