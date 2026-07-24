import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { useAuthStore } from '@/src/store/authStore';
import { LucideIcon, CheckCircle2, ArrowRight } from 'lucide-react-native';

interface GuestWallProps {
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  title: string;
  description: string;
  signInLabel?: string;
  features?: string[];
}

const defaultFeatures = [
  'Apply for jobs with one tap',
  'Book verified professionals',
  'Message employers & providers',
  'Save your favourites',
];

export function GuestWall({
  icon: Icon,
  iconColor = '#2563EB',
  iconBg = '#EFF6FF',
  title,
  description,
  signInLabel = 'Sign In',
  features,
}: GuestWallProps) {
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const featureList = features ?? defaultFeatures;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Icon */}
      <View style={[styles.iconOuter, { borderColor: iconBg }]}>
        <View style={[styles.iconInner, { backgroundColor: iconBg }]}>
          <Icon size={36} color={iconColor} strokeWidth={1.5} />
        </View>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      {/* Feature list */}
      <View style={styles.featureCard}>
        {featureList.map((f, i) => (
          <View key={i} style={[styles.featureRow, i < featureList.length - 1 && styles.featureRowBorder]}>
            <View style={styles.checkWrap}>
              <CheckCircle2 size={15} color="#16A34A" strokeWidth={2.5} />
            </View>
            <Text style={styles.featureText}>{f}</Text>
          </View>
        ))}
      </View>

      {/* CTA buttons */}
      <View style={styles.btnStack}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => { exitGuest(); router.replace('/sign-in'); }}
          accessibilityRole="button"
          accessibilityLabel={signInLabel}
        >
          <Text style={styles.primaryBtnText}>{signInLabel}</Text>
          <ArrowRight size={16} color="#fff" strokeWidth={2.5} />
        </Pressable>

        <Pressable
          style={styles.secondaryBtn}
          onPress={() => { exitGuest(); router.replace('/sign-up'); }}
          accessibilityRole="button"
          accessibilityLabel="Create a free account"
        >
          <Text style={styles.secondaryBtnText}>Create Free Account</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => router.back()}
        style={styles.backLink}
        accessibilityRole="button"
        accessibilityLabel="Continue browsing as guest"
      >
        <Text style={styles.backText}>Continue browsing as guest</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
  },
  iconOuter: {
    width: 96,
    height: 96,
    borderRadius: 32,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  iconInner: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  featureCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    marginBottom: 24,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  featureRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  checkWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
    lineHeight: 20,
  },
  btnStack: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    borderRadius: 14,
    paddingVertical: 15,
    shadowColor: '#2563EB',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  backLink: {
    paddingVertical: 10,
  },
  backText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
  },
});
