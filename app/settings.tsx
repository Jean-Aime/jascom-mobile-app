import { View, ScrollView, StyleSheet, Pressable, Alert, Switch } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { Avatar } from '@/src/components/ui/Avatar';
import { Text } from '@/src/components/ui/Text';
import {
  Bell, Lock, Globe, Moon, HelpCircle, FileText,
  Shield, LogOut, ChevronRight, User, MapPin, Edit3, ChevronLeft,
} from 'lucide-react-native';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
import { rw, rh, hp } from '@/src/utils/responsive';

type SettingItem = {
  icon: React.ElementType;
  label: string;
  color: string;
  bg: string;
  toggle?: boolean;
  value?: boolean;
  onToggle?: (v: boolean) => void;
};

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const darkMode = useSettingsStore((s) => s.darkMode);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setDarkMode = useSettingsStore((s) => s.setDarkMode);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handlePress = (label: string) => {
    switch (label) {
      case 'Personal Information': router.push('/profile-edit'); break;
      case 'Password & Security':  router.push('/reset-password'); break;
      case 'Verification':
        router.push(
          profile?.role === 'job_seeker' ? '/job-seeker/apply-check'
          : profile?.role === 'employer' ? '/company-verification'
          : '/professional-setup'
        );
        break;
      case 'Notifications':     router.push('/notifications'); break;
      case 'Language & Region': Alert.alert('Coming Soon', 'Language selection is coming soon.'); break;
      case 'Location Settings': Alert.alert('Location', 'Location settings require device permissions.'); break;
      case 'Help Center':       Alert.alert('Help Center', 'Contact support@jacom.com for assistance.'); break;
      case 'Terms & Privacy':   Alert.alert('Terms & Privacy', 'Terms and privacy policy coming soon.'); break;
    }
  };

  const sections: { title: string; items: SettingItem[] }[] = [
    {
      title: 'Account',
      items: [
        { icon: User,   label: 'Personal Information', color: colors.primary, bg: colors.primaryLight },
        { icon: Lock,   label: 'Password & Security',  color: colors.info, bg: colors.infoLight },
        { icon: Shield, label: 'Verification',          color: colors.warning, bg: colors.warningLight },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell,   label: 'Notifications',    color: colors.danger, bg: colors.dangerLight, toggle: true, value: notificationsEnabled, onToggle: setNotificationsEnabled },
        { icon: Globe,  label: 'Language & Region', color: colors.primary, bg: colors.primaryLight },
        { icon: Moon,   label: 'Dark Mode',         color: colors.neutral, bg: colors.neutralLight, toggle: true, value: darkMode, onToggle: setDarkMode },
        { icon: MapPin, label: 'Location Settings', color: colors.info, bg: colors.infoLight },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center',    color: colors.primary, bg: colors.primaryLight },
        { icon: FileText,   label: 'Terms & Privacy', color: colors.neutral, bg: colors.neutralLight },
      ],
    },
  ];

  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const roleLabel = profile?.role?.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? 'User';

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
            <ChevronLeft size={rw(22)} color={colors.textPrimary} strokeWidth={2.5} />
          </Pressable>
          <Text style={s.pageTitle}>Settings</Text>
          <View style={{ width: rw(36) }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={[s.scroll, { paddingHorizontal: hp(), paddingBottom: insets.bottom + rh(32) }]} showsVerticalScrollIndicator={false}>
        {/* ═══ PROFILE CARD ═══ */}
        <View style={s.profileCard}>
          <Avatar name={displayName} uri={profile?.avatar_url} size={rw(56)} />
          <View style={s.profileInfo}>
            <Text style={s.profileName} numberOfLines={1}>{displayName}</Text>
            <Text style={s.profileEmail} numberOfLines={1}>{user?.email ?? ''}</Text>
            <View style={s.roleBadge}>
              <Text style={s.roleBadgeText}>{roleLabel}</Text>
            </View>
          </View>
          <Pressable onPress={() => router.push('/profile-edit')} style={s.editBtn} hitSlop={8}>
            <Edit3 size={rw(16)} color={colors.primary} strokeWidth={2} />
          </Pressable>
        </View>

        {/* ═══ SECTIONS ═══ */}
        {sections.map((section) => (
          <View key={section.title} style={s.section}>
            <Text style={s.sectionLabel}>{section.title.toUpperCase()}</Text>
            <View style={s.sectionCard}>
              {section.items.map((item, i) => (
                <Pressable
                  key={item.label}
                  onPress={() => !item.toggle && handlePress(item.label)}
                  style={({ pressed }) => [
                    s.row,
                    i < section.items.length - 1 && s.rowBorder,
                    !item.toggle && pressed && { opacity: 0.7 },
                  ]}
                >
                  <View style={[s.rowIcon, { backgroundColor: item.bg }]}>
                    <item.icon size={rw(18)} color={item.color} strokeWidth={2} />
                  </View>
                  <Text style={s.rowLabel}>{item.label}</Text>
                  {item.toggle ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: colors.primaryBorder }}
                      thumbColor={item.value ? colors.primary : colors.textPlaceholder}
                    />
                  ) : (
                    <ChevronRight size={rw(17)} color={colors.border} strokeWidth={2} />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}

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

  // ── Header ──
  headerArea:{ paddingHorizontal: hp(), marginBottom: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn:   { width: rw(36), height: rw(36), borderRadius: radii.lg, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  pageTitle: { fontSize: 20, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.3 },

  // ── Scroll ──
  scroll:    { paddingTop: spacing.lg },

  // ── Profile Card ──
  profileCard:{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: spacing.lg, marginBottom: spacing.xl, borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  profileInfo:{ flex: 1, marginLeft: spacing.md },
  profileName:{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  profileEmail:{ fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },
  roleBadge:  { alignSelf: 'flex-start', backgroundColor: colors.infoLight, borderRadius: radii.sm, paddingHorizontal: spacing.sm, paddingVertical: rh(2), marginTop: rh(6) },
  roleBadgeText: { fontSize: 11, fontWeight: '600', color: colors.infoDark },
  editBtn:    { width: rw(36), height: rw(36), borderRadius: radii.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },

  // ── Sections ──
  section:      { marginBottom: spacing.xl },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: colors.textPlaceholder, letterSpacing: 0.8, marginBottom: spacing.sm, marginLeft: rw(4) },
  sectionCard:  { backgroundColor: colors.bgCard, borderRadius: radii.xl, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  row:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  rowBorder:    { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  rowIcon:      { width: rw(36), height: rw(36), borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  rowLabel:     { flex: 1, fontSize: 14, fontWeight: '500', color: colors.textSecondary },

  // ── Sign Out ──
  signOutBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14), borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.dangerBorder, backgroundColor: colors.dangerLight, marginBottom: spacing.lg, gap: rw(8) },
  signOutText:  { fontSize: 14, fontWeight: '600', color: colors.danger },
  version:      { fontSize: 12, color: colors.border, textAlign: 'center', marginBottom: spacing.sm },
});
