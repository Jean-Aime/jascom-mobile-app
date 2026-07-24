import { Modal, View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { useAuthStore } from '@/src/store/authStore';
import { Sparkles, CheckCircle2, X } from 'lucide-react-native';
import { useCallback } from 'react';

type GuestAction = 'apply' | 'book' | 'message' | 'save' | 'review' | 'default';

interface GuestSignInModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  action?: GuestAction;
}

const benefitsByAction: Record<GuestAction, string[]> = {
  apply: [
    'Apply for jobs with one tap',
    'Track all your applications in one place',
    'Get matched with the best opportunities',
    'Attach your CV and cover letter',
    'Receive interview invitations',
  ],
  book: [
    'Book verified professionals instantly',
    'Track your bookings and history',
    'Message providers directly',
    'Leave reviews after service',
    'Save your favourite providers',
  ],
  message: [
    'Chat with employers and professionals',
    'Receive booking and job notifications',
    'Share files and attachments',
    'See online status in real time',
    'Never miss an opportunity',
  ],
  save: [
    'Save jobs and services for later',
    'Build a shortlist of top companies',
    'Get notified of saved job updates',
    'Access your saved items anywhere',
    'Share listings with others',
  ],
  review: [
    'Share your experience with others',
    'Build your reputation on the platform',
    'Help professionals grow their business',
    'Earn trust badges for verified reviews',
    'Read reviews from the community',
  ],
  default: [
    'Apply for jobs and track applications',
    'Book services from verified professionals',
    'Message employers and service providers',
    'Save your favourite jobs and services',
    'Get matched with the best opportunities',
  ],
};

export function GuestSignInModal({ visible, onClose, title, message, action = 'default' }: GuestSignInModalProps) {
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const benefits = benefitsByAction[action] ?? benefitsByAction.default;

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
    <Modal visible={visible} animationType="fade" transparent statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Pressable
            onPress={onClose}
            style={styles.closeBtn}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <X size={20} color="#94A3B8" strokeWidth={2} />
          </Pressable>

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.iconWrap}>
              <Sparkles size={36} color="#2563EB" strokeWidth={1.8} />
            </View>

            <Text variant="h3" weight="bold" style={styles.title}>
              {title ?? 'Create an Account to Continue'}
            </Text>
            <Text variant="body" style={styles.message}>
              {message ?? 'Sign in to unlock all features and get the most out of JACOM CONNECT.'}
            </Text>

            <View style={styles.benefitsList}>
              {benefits.map((benefit, i) => (
                <View key={i} style={styles.benefitRow}>
                  <CheckCircle2 size={17} color="#22C55E" strokeWidth={2} />
                  <Text variant="body" style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}
            </View>

            <Button
              variant="primary"
              size="lg"
              onPress={handleSignIn}
              accessibilityLabel="Sign in to your account"
              className="w-full"
            >
              <Text variant="label" weight="semiBold" style={{ color: '#fff' }}>Sign In</Text>
            </Button>
            <Button
              variant="outline"
              size="lg"
              onPress={handleSignUp}
              accessibilityLabel="Create a free account"
              className="w-full mt-3"
            >
              <Text variant="label" weight="medium" style={{ color: '#2563EB' }}>Create Free Account</Text>
            </Button>

            <Pressable
              onPress={onClose}
              style={styles.laterLink}
              accessibilityRole="button"
              accessibilityLabel="Continue browsing as guest"
            >
              <Text variant="caption" style={styles.laterText}>Maybe later — continue browsing</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  scrollContent: {
    padding: 28,
    paddingTop: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  benefitsList: {
    width: '100%',
    gap: 10,
    marginBottom: 24,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  benefitText: {
    color: '#374151',
    flex: 1,
  },
  laterLink: {
    marginTop: 16,
    paddingVertical: 8,
  },
  laterText: {
    color: '#94A3B8',
    textAlign: 'center',
  },
});
