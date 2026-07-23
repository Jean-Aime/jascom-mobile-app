import { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, Alert } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Save, Power } from 'lucide-react-native';
import { useAdminSettings, useAdminSaveSetting } from '@/src/hooks/useAdmin';

export default function AdminSettingsScreen() {
  const { data: settings } = useAdminSettings();
  const saveSetting = useAdminSaveSetting();

  const [platformName, setPlatformName] = useState('JACOM CONNECT');
  const [contactEmail, setContactEmail] = useState('support@jacom.com');
  const [contactPhone, setContactPhone] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);

  useEffect(() => {
    if (settings) {
      const platformSetting = settings.find((s) => s.key === 'platform');
      if (platformSetting) {
        const val = platformSetting.value as Record<string, unknown>;
        setPlatformName((val.name as string) ?? 'JACOM CONNECT');
        setContactEmail((val.contactEmail as string) ?? '');
        setContactPhone((val.contactPhone as string) ?? '');
        setMaintenanceMode((val.maintenanceMode as boolean) ?? false);
      }
      const emailSetting = settings.find((s) => s.key === 'notifications');
      if (emailSetting) {
        setEmailNotifications(((emailSetting.value as Record<string, unknown>).emailEnabled as boolean) ?? true);
      }
    }
  }, [settings]);

  const handleSavePlatform = () => {
    saveSetting.mutate({
      key: 'platform',
      value: { name: platformName, contactEmail, contactPhone, maintenanceMode },
    });
  };

  const handleSaveNotifications = () => {
    saveSetting.mutate({
      key: 'notifications',
      value: { emailEnabled: emailNotifications },
    });
  };

  const handleMaintenanceToggle = () => {
    Alert.alert(
      maintenanceMode ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode',
      maintenanceMode ? 'The platform will be accessible again.' : 'The platform will be inaccessible to non-admin users.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => {
          setMaintenanceMode(!maintenanceMode);
          saveSetting.mutate({
            key: 'platform',
            value: { name: platformName, contactEmail, contactPhone, maintenanceMode: !maintenanceMode },
          });
        }},
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">System Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Platform Settings */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-4 mb-3">Platform</Text>
        <Card>
          <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Platform Name</Text>
          <TextInput style={styles.input} value={platformName} onChangeText={setPlatformName} placeholder="Platform name" placeholderTextColor="#94A3B8" />
          <View style={{ height: 12 }} />
          <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Contact Email</Text>
          <TextInput style={styles.input} value={contactEmail} onChangeText={setContactEmail} placeholder="support@example.com" placeholderTextColor="#94A3B8" autoCapitalize="none" />
          <View style={{ height: 12 }} />
          <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Contact Phone</Text>
          <TextInput style={styles.input} value={contactPhone} onChangeText={setContactPhone} placeholder="+1 234 567 890" placeholderTextColor="#94A3B8" />
          <View style={{ height: 16 }} />
          <Pressable onPress={handleSavePlatform} style={styles.saveBtn}>
            <Save size={16} color="#fff" strokeWidth={2} />
            <Text variant="label" weight="semiBold" className="text-white ml-2">Save Settings</Text>
          </Pressable>
        </Card>

        {/* Maintenance Mode */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Maintenance</Text>
        <Card>
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <View style={[styles.toggleIcon, { backgroundColor: maintenanceMode ? '#FEF2F2' : '#F0FDF4' }]}>
                <Power size={18} color={maintenanceMode ? '#EF4444' : '#22C55E'} strokeWidth={2} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text variant="label" weight="semiBold" className="text-neutral-900">Maintenance Mode</Text>
                <Text variant="caption" className="text-neutral-500">{maintenanceMode ? 'Platform is currently offline' : 'Platform is operational'}</Text>
              </View>
            </View>
            <Pressable onPress={handleMaintenanceToggle} style={[styles.toggle, maintenanceMode && styles.toggleOn]}>
              <View style={[styles.toggleKnob, maintenanceMode && styles.toggleKnobOn]} />
            </Pressable>
          </View>
        </Card>

        {/* Notification Settings */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Notifications</Text>
        <Card>
          <Pressable onPress={() => setEmailNotifications(!emailNotifications)} style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Text variant="label" weight="semiBold" className="text-neutral-900">Email Notifications</Text>
              <Text variant="caption" className="text-neutral-500">Send email notifications to users</Text>
            </View>
            <View style={[styles.toggle, emailNotifications && styles.toggleOn]}>
              <View style={[styles.toggleKnob, emailNotifications && styles.toggleKnobOn]} />
            </View>
          </Pressable>
          <View style={{ height: 16 }} />
          <Pressable onPress={handleSaveNotifications} style={styles.saveBtn}>
            <Save size={16} color="#fff" strokeWidth={2} />
            <Text variant="label" weight="semiBold" className="text-white ml-2">Save</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  input: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, fontSize: 16, color: '#0F172A', backgroundColor: '#F8FAFC' },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  toggleIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 48, height: 28, borderRadius: 14, backgroundColor: '#CBD5E1', padding: 2, justifyContent: 'center' },
  toggleOn: { backgroundColor: '#2563EB' },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' },
  toggleKnobOn: { alignSelf: 'flex-end' },
});
