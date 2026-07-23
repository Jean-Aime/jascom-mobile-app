import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { useAuthStore } from '@/src/store/authStore';
import {
  Bell, Lock, Globe, Moon, HelpCircle, FileText,
  Shield, LogOut, ChevronRight, User, MapPin,
} from 'lucide-react-native';

export default function SettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const handleItemPress = (label: string) => {
    switch (label) {
      case 'Personal Information':
        router.push('/profile-setup');
        break;
      case 'Password & Security':
        router.push('/reset-password');
        break;
      case 'Verification':
        router.push(profile?.role === 'employer' ? '/company-verification' : '/professional-setup');
        break;
      case 'Notifications':
        router.push('/notifications');
        break;
      case 'Language & Region':
        Alert.alert('Language & Region', 'Language selection coming soon.');
        break;
      case 'Dark Mode':
        Alert.alert('Dark Mode', 'Dark mode is coming soon.');
        break;
      case 'Location Settings':
        Alert.alert('Location Settings', 'Location settings require device permissions.');
        break;
      case 'Help Center':
        Alert.alert('Help Center', 'Contact support@jacom.com for assistance.');
        break;
      case 'Terms & Privacy':
        Alert.alert('Terms & Privacy', 'Terms and privacy policy will be available soon.');
        break;
    }
  };

  const sections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Personal Information', color: '#2563EB' },
        { icon: Lock, label: 'Password & Security', color: '#14B8A6' },
        { icon: Shield, label: 'Verification', color: '#F59E0B' },
      ],
    },
    {
      title: 'Preferences',
      items: [
        { icon: Bell, label: 'Notifications', color: '#EF4444' },
        { icon: Globe, label: 'Language & Region', color: '#2563EB' },
        { icon: Moon, label: 'Dark Mode', color: '#64748B' },
        { icon: MapPin, label: 'Location Settings', color: '#14B8A6' },
      ],
    },
    {
      title: 'Support',
      items: [
        { icon: HelpCircle, label: 'Help Center', color: '#2563EB' },
        { icon: FileText, label: 'Terms & Privacy', color: '#64748B' },
      ],
    },
  ];

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Settings" subtitle="Manage your preferences" showActions />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* User card */}
        <Pressable onPress={() => router.push('/profile-setup')}>
          <Card className="mb-6 flex-row items-center">
            <Avatar name={profile?.full_name ?? user?.email ?? 'User'} uri={profile?.avatar_url} size={56} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text variant="label" weight="semiBold" className="text-neutral-900">
                {profile?.full_name ?? user?.email?.split('@')[0] ?? 'Guest User'}
              </Text>
              <Text variant="caption" className="text-neutral-500">{user?.email ?? 'Not signed in'}</Text>
            </View>
            <ChevronRight size={20} color="#CBD5E1" strokeWidth={2} />
          </Card>
        </Pressable>

        {sections.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text variant="overline" className="text-neutral-400 mb-2 ml-1">{section.title.toUpperCase()}</Text>
            <Card padded={false}>
              {section.items.map((item, index) => (
                <Pressable
                  key={item.label}
                  onPress={() => handleItemPress(item.label)}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  style={[
                    styles.settingRow,
                    index < section.items.length - 1 ? { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' } : {},
                  ]}
                >
                  <View style={[styles.settingIcon, { backgroundColor: item.color + '15' }]}>
                    <item.icon size={18} color={item.color} strokeWidth={2} />
                  </View>
                  <Text variant="body" weight="medium" className="text-neutral-900 flex-1">{item.label}</Text>
                  <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              ))}
            </Card>
          </View>
        ))}

        <Button variant="outline" className="mt-6 border-danger-200" onPress={handleSignOut}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <LogOut size={18} color="#EF4444" strokeWidth={2} />
            <Text variant="label" weight="medium" className="text-danger-500 ml-2">Sign Out</Text>
          </View>
        </Button>

        <Text variant="caption" className="text-neutral-400 text-center mt-6">JACOM CONNECT v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 24 },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
});
