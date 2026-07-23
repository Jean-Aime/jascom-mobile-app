import { Modal, View, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { useAuthStore } from '@/src/store/authStore';
import { Sparkles, CheckCircle2, X } from 'lucide-react-native';
import { useState, useCallback } from 'react';
interface GuestSignInModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

const defaultBenefits = [
  'Apply for jobs and track applications',
  'Book services from verified professionals',
  'Message employers and service providers',
  'Save your favorite jobs, services, and providers',
  'Leave reviews and build your reputation',
  'Get matched with the best opportunities',
];

export function GuestSignInModal({ visible, onClose, title, message }: GuestSignInModalProps) {
  const exitGuest = useAuthStore((s) => s.exitGuest);

  const handleSignIn = useCallback(() => {
    onClose();
    exitGuest();
    router.replace('/sign-in');
  }, [onClose, exitGuest]);

  const handleSignUp = useCallback(() => {
    onClose();
    exitGuest();
    router.replace('/sign-up');
  }, [onClose, exitGuest]);

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <X size={22} color="#94A3B8" strokeWidth={2} />
          </Pressable>

          <View style={styles.iconWrap}>
            <Sparkles size={36} color="#2563EB" strokeWidth={1.8} />
          </View>

          <Text variant="h3" weight="bold" className="text-neutral-900 text-center mt-4">
            {title ?? 'Create an Account to Continue'}
          </Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2 leading-6">
            {message ?? 'Sign in to unlock all features and get the most out of JACOM CONNECT.'}
          </Text>

          <View style={styles.benefitsList}>
            {defaultBenefits.map((benefit, i) => (
              <View key={i} style={styles.benefitRow}>
                <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
                <Text variant="body" className="text-neutral-700 ml-3 flex-1">{benefit}</Text>
              </View>
            ))}
          </View>

          <View style={styles.actions}>
            <Button variant="primary" size="lg" className="w-full" onPress={handleSignIn}>
              <Text variant="label" weight="semiBold" className="text-white">Sign In</Text>
            </Button>
            <Button variant="outline" size="lg" className="w-full mt-3" onPress={handleSignUp}>
              <Text variant="label" weight="medium" className="text-primary-600">Create Account</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    maxWidth: 400,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  benefitsList: {
    marginTop: 20,
    marginBottom: 24,
    gap: 10,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actions: {
    marginTop: 4,
  },
});
