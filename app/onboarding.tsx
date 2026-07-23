import { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Briefcase, Wrench, Users, ShoppingBag, ArrowRight } from 'lucide-react-native';
import type { UserRole } from '@/src/types';

interface RoleOption {
  id: UserRole;
  icon: typeof Briefcase;
  title: string;
  description: string;
  color: string;
  bgColor: string;
}

const roles: RoleOption[] = [
  { id: 'job_seeker', icon: Briefcase, title: 'Job Seeker', description: 'Find jobs, apply, and track applications', color: '#2563EB', bgColor: '#EFF6FF' },
  { id: 'employer', icon: Users, title: 'Employer', description: 'Post jobs, review candidates, hire talent', color: '#14B8A6', bgColor: '#F0FDFA' },
  { id: 'customer', icon: ShoppingBag, title: 'Customer', description: 'Find and book local service professionals', color: '#F59E0B', bgColor: '#FFFBEB' },
  { id: 'professional', icon: Wrench, title: 'Professional', description: 'Offer services, get booked, earn money', color: '#22C55E', bgColor: '#F0FDF4' },
];

export default function OnboardingScreen() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const handleContinue = () => {
    if (!selectedRole) return;
    // Pass the selected role to the sign-up screen via query params
    router.push({ pathname: '/sign-up', params: { role: selectedRole } });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <Text variant="h2" weight="bold" className="text-neutral-900">
          Choose your role
        </Text>
        <Text variant="body" className="text-neutral-500 mt-2">
          Select how you want to use JACOM CONNECT. You can change this later in settings.
        </Text>

        <View style={styles.roles}>
          {roles.map((role) => {
            const isSelected = selectedRole === role.id;
            return (
              <Pressable
                key={role.id}
                onPress={() => setSelectedRole(role.id)}
                style={[
                  styles.roleCard,
                  isSelected && { borderColor: role.color, borderWidth: 2, backgroundColor: role.bgColor },
                ]}
              >
                <View style={[styles.roleIcon, { backgroundColor: role.bgColor }]}>
                  <role.icon size={24} color={role.color} strokeWidth={2} />
                </View>
                <View style={styles.roleInfo}>
                  <Text variant="label" weight="semiBold" className="text-neutral-900">
                    {role.title}
                  </Text>
                  <Text variant="caption" className="text-neutral-500 mt-0.5">
                    {role.description}
                  </Text>
                </View>
                <View style={[styles.radio, isSelected && { borderColor: role.color }]}>
                  {isSelected ? <View style={[styles.radioInner, { backgroundColor: role.color }]} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={!selectedRole}
          onPress={handleContinue}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text variant="label" weight="medium" className="text-white mr-2">Continue</Text>
            <ArrowRight size={18} color="#fff" strokeWidth={2} />
          </View>
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 20 },
  roles: { marginTop: 28, gap: 12 },
  roleCard: {
    flexDirection: 'row', alignItems: 'center', padding: 16,
    backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0',
  },
  roleIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  roleInfo: { flex: 1, marginLeft: 14 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5 },
  actions: { paddingHorizontal: 28, paddingBottom: 12 },
});
