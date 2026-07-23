import { View, StyleSheet, Pressable } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Briefcase, Wrench, Users, MapPin } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';

export default function WelcomeScreen() {
  const router = useRouter();
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);

  const handleGuest = () => {
    continueAsGuest();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <MapPin size={32} color="#fff" strokeWidth={2.5} />
          </View>
          <Text variant="h3" weight="bold" className="text-white mt-3">
            JACOM CONNECT
          </Text>
          <Text variant="caption" className="text-primary-100 mt-1">
            Connect. Work. Thrive.
          </Text>
        </View>

        <View style={styles.features}>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Briefcase size={20} color="#fff" strokeWidth={2} /></View>
            <View style={styles.featureText}>
              <Text variant="label" weight="semiBold" className="text-white">Find Jobs Nearby</Text>
              <Text variant="caption" className="text-primary-100">Discover opportunities around you</Text>
            </View>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Wrench size={20} color="#fff" strokeWidth={2} /></View>
            <View style={styles.featureText}>
              <Text variant="label" weight="semiBold" className="text-white">Hire Professionals</Text>
              <Text variant="caption" className="text-primary-100">Book skilled workers in seconds</Text>
            </View>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Users size={20} color="#fff" strokeWidth={2} /></View>
            <View style={styles.featureText}>
              <Text variant="label" weight="semiBold" className="text-white">Build Your Profile</Text>
              <Text variant="caption" className="text-primary-100">Get verified and stand out</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Link href="/sign-in" asChild>
          <Button variant="primary" size="lg" className="w-full">Sign In</Button>
        </Link>
        <Link href="/sign-up" asChild>
          <Button variant="outline" size="lg" className="w-full mt-3 border-white bg-transparent">
            <Text variant="label" weight="medium" className="text-white">Create Account</Text>
          </Button>
        </Link>
        <Pressable style={styles.guestLink} onPress={handleGuest}>
          <Text variant="caption" className="text-primary-100">
            Continue as guest
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2563EB' },
  hero: { flex: 1, paddingHorizontal: 28, justifyContent: 'center' },
  logoContainer: { alignItems: 'center', marginBottom: 48 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  features: { gap: 24 },
  featureRow: { flexDirection: 'row', alignItems: 'center' },
  featureIcon: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  featureText: { marginLeft: 14, flex: 1 },
  actions: { paddingHorizontal: 28, paddingBottom: 12 },
  guestLink: { alignItems: 'center', paddingVertical: 16 },
});
