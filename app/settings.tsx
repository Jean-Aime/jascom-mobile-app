import {
  View, ScrollView, StyleSheet, Pressable,
  Alert, Platform, Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { Avatar } from '@/src/components/ui/Avatar';
import { Text } from '@/src/components/ui/Text';
import {
  Bell, Lock, Globe, Moon, HelpCircle, FileText,
  Shield, LogOut, ChevronRight, User, MapPin, Edit3,
} from 'lucide-react-native';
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
  const insets  = useSafeAreaInsets();
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const darkMode             = useSettingsStore((s) => s.darkMode);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setDarkMode             = useSettingsStore((s) => s.setDarkMode);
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
        { icon: User,   label: 'Personal Information', color: '#2563EB', bg: '#EFF6FF' },
        { icon: Lock,   label: 'Password & Security',  color: '#14B8A6', bg: '#F0FDFA' },
        { icon: Shield, label: 'Verification',          color: '#F59E0B', bg: '#FFFBEB' },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell,   label: 'Notifications',    color: '#EF4444', bg: '#FEF2F2', toggle: true, value: notificationsEnabled, onToggle: setNotificationsEnabled },
        { icon: Globe,  label: 'Language & Region', color: '#2563EB', bg: '#EFF6FF' },
        { icon: Moon,   label: 'Dark Mode',         color: '#64748B', bg: '#F8FAFC', toggle: true, value: darkMode, onToggle: setDarkMode },
        { icon: MapPin, label: 'Location Settings', color: '#14B8A6', bg: '#F0FDFA' },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center',    color: '#2563EB', bg: '#EFF6FF' },
        { icon: FileText,   label: 'Terms & Privacy', color: '#64748B', bg: '#F8FAFC' },
      ],
    },
  ];

  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const roleLabel   = profile?.role?.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ?? 'User';

  return (
    <View style={styles.container}>
      {/* Gradient hero header */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.hero, { paddingTop: insets.top + rh(16) }]}
      >
        <View style={styles.heroContent}>
          <Avatar name={displayName} uri={profile?.avatar_url} size={rw(64)} />
          <View style={styles.heroInfo}>
            <Text style={styles.heroName} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.heroEmail} numberOfLines={1}>{user?.email ?? ''}</Text>
            <View style={styles.heroRolePill}>
              <Text style={styles.heroRoleText}>{roleLabel}</Text>
            </View>
          </View>
          <Pressable onPress={() => router.push('/profile-edit')} style={styles.heroEditBtn} hitSlop={8}>
            <Edit3 size={rw(16)} color="#fff" strokeWidth={2} />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp(), paddingBottom: insets.bottom + rh(32) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Sections */}
        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionLabel}>{section.title.toUpperCase()}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, i) => (
                <Pressable
                  key={item.label}
                  onPress={() => !item.toggle && handlePress(item.label)}
                  style={({ pressed }) => [
                    styles.row,
                    i < section.items.length - 1 && styles.rowBorder,
                    !item.toggle && pressed && { opacity: 0.7 },
                  ]}
                >
                  <View style={[styles.rowIcon, { backgroundColor: item.bg }]}>
                    <item.icon size={rw(18)} color={item.color} strokeWidth={2} />
                  </View>
                  <Text style={styles.rowLabel}>{item.label}</Text>
                  {item.toggle ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
                      thumbColor={item.value ? '#2563EB' : '#94A3B8'}
                    />
                  ) : (
                    <ChevronRight size={rw(17)} color="#CBD5E1" strokeWidth={2} />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Sign out */}
        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.8 }]}
        >
          <LogOut size={rw(18)} color="#EF4444" strokeWidth={2} />
          <Text style={[styles.signOutText, { marginLeft: rw(8) }]}>Sign Out</Text>
        </Pressable>

        <Text style={styles.version}>JACOM CONNECT v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Hero ──
  hero:         { paddingHorizontal: hp(), paddingBottom: rh(24) },
  heroContent:  { flexDirection: 'row', alignItems: 'center' },
  heroInfo:     { flex: 1, marginLeft: rw(14) },
  heroName:     { fontSize: 18, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  heroEmail:    { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: rh(2) },
  heroRolePill: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: rw(8), paddingHorizontal: rw(8), paddingVertical: rh(2), marginTop: rh(6) },
  heroRoleText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  heroEditBtn:  {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },

  scroll:       { paddingTop: rh(20) },

  // ── Sections ──
  section:      { marginBottom: rh(20) },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.8, marginBottom: rh(8), marginLeft: rw(4) },
  sectionCard:  {
    backgroundColor: '#fff',
    borderRadius: rw(14),
    overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6 },
      android: { elevation: 1 },
      web:     { boxShadow: '0 1px 6px rgba(0,0,0,0.05)' },
    }),
  },
  row:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(14), paddingVertical: rh(13) },
  rowBorder:    { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowIcon:      { width: rw(36), height: rw(36), borderRadius: rw(10), alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  rowLabel:     { flex: 1, fontSize: 14, fontWeight: '500', color: '#1E293B' },

  // ── Sign out ──
  signOutBtn:   {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: rh(14), borderRadius: rw(14),
    borderWidth: 1.5, borderColor: '#FECACA', backgroundColor: '#FFF5F5',
    marginBottom: rh(16),
  },
  signOutText:  { fontSize: 14, fontWeight: '600', color: '#EF4444' },
  version:      { fontSize: 12, color: '#CBD5E1', textAlign: 'center', marginBottom: rh(8) },
});
