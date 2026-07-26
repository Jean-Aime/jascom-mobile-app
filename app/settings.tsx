import {
  View, ScrollView, StyleSheet, TouchableOpacity,
  Alert, Platform, Switch, Text, SafeAreaView,
} from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { useAuthStore } from '@/src/store/authStore';
import {
  Bell, Lock, Globe, Moon, HelpCircle, FileText,
  Shield, LogOut, ChevronRight, User, MapPin,
} from 'lucide-react-native';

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
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const [darkMode,      setDarkMode]      = useState(false);
  const [notifEnabled,  setNotifEnabled]  = useState(true);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handlePress = (label: string) => {
    switch (label) {
      case 'Personal Information': router.push('/profile-setup'); break;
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
        { icon: Bell,   label: 'Notifications',    color: '#EF4444', bg: '#FEF2F2', toggle: true, value: notifEnabled, onToggle: setNotifEnabled },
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
  const roleLabel   = profile?.role?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) ?? 'User';

  return (
    <View style={s.root}>
      <Header title="Settings" subtitle="Manage your preferences" showActions />
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── User card ── */}
        <TouchableOpacity activeOpacity={0.85} style={s.userCard} onPress={() => router.push('/profile-setup')}>
          <Avatar name={displayName} uri={profile?.avatar_url} size={52} />
          <View style={s.userInfo}>
            <Text style={s.userName}>{displayName}</Text>
            <Text style={s.userEmail}>{user?.email ?? ''}</Text>
            <Text style={s.userRole}>{roleLabel}</Text>
          </View>
          <ChevronRight size={20} color="#CBD5E1" strokeWidth={2} />
        </TouchableOpacity>

        {/* ── Sections ── */}
        {sections.map((section) => (
          <View key={section.title} style={s.section}>
            <Text style={s.sectionLabel}>{section.title.toUpperCase()}</Text>
            <View style={s.sectionCard}>
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.label}
                  activeOpacity={item.toggle ? 1 : 0.7}
                  onPress={() => !item.toggle && handlePress(item.label)}
                  style={[s.row, i < section.items.length - 1 && s.rowBorder]}
                >
                  <View style={[s.rowIcon, { backgroundColor: item.bg }]}>
                    <item.icon size={18} color={item.color} strokeWidth={2} />
                  </View>
                  <Text style={s.rowLabel}>{item.label}</Text>
                  {item.toggle
                    ? <Switch
                        value={item.value}
                        onValueChange={item.onToggle}
                        trackColor={{ false: '#E2E8F0', true: '#BFDBFE' }}
                        thumbColor={item.value ? '#2563EB' : '#94A3B8'}
                      />
                    : <ChevronRight size={17} color="#CBD5E1" strokeWidth={2} />
                  }
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* ── Sign out ── */}
        <TouchableOpacity activeOpacity={0.8} style={s.signOutBtn} onPress={handleSignOut}>
          <LogOut size={18} color="#EF4444" strokeWidth={2} />
          <Text style={s.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={s.version}>JACOM CONNECT v1.0.0</Text>
        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F1F5F9' },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },

  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 20,
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10 },
      android: { elevation: 3 },
    }),
  },
  userInfo:  { flex: 1 },
  userName:  { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  userEmail: { fontSize: 12, color: '#64748B', marginTop: 2 },
  userRole:  { fontSize: 11, color: '#0F766E', fontWeight: '600', marginTop: 3 },

  section:      { marginBottom: 20 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  sectionCard:  {
    backgroundColor: '#fff',
    borderRadius: 14,
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 6 },
      android: { elevation: 1 },
    }),
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: '#fff',
    borderRadius: 14,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowLabel: { flex: 1, fontSize: 14, fontWeight: '500', color: '#1E293B' },

  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    backgroundColor: '#FFF5F5',
    gap: 8,
    marginBottom: 16,
  },
  signOutText: { fontSize: 14, fontWeight: '600', color: '#EF4444' },
  version:     { fontSize: 12, color: '#CBD5E1', textAlign: 'center', marginBottom: 8 },
});
