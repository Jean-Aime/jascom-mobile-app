import { View, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { useAuthStore } from '@/src/store/authStore';
import { Sparkles, X, ArrowRight } from 'lucide-react-native';
import { useState } from 'react';

let _dismissed = false;

export function GuestBanner() {
  const isGuest   = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [dismissed, setDismissed] = useState(_dismissed);

  if (!isGuest || dismissed) return null;

  const handleDismiss = () => {
    _dismissed = true;
    setDismissed(true);
  };

  return (
    <View style={styles.banner} accessibilityLabel="Guest mode banner">
      {/* decorative circle */}
      <View style={styles.bgCircle} />

      <View style={styles.iconWrap}>
        <Sparkles size={14} color="#2563EB" strokeWidth={2.5} />
      </View>

      <View style={styles.textWrap}>
        <Text style={styles.title}>Guest Mode</Text>
        <Text style={styles.sub} numberOfLines={1}>
          Sign in to unlock all features
        </Text>
      </View>

      <Pressable
        style={styles.signInBtn}
        onPress={() => { exitGuest(); router.replace('/sign-in'); }}
        accessibilityRole="button"
        accessibilityLabel="Sign in to unlock all features"
        hitSlop={8}
      >
        <Text style={styles.signInText}>Sign In</Text>
        <ArrowRight size={12} color="#fff" strokeWidth={2.5} />
      </Pressable>

      <Pressable
        onPress={handleDismiss}
        hitSlop={12}
        style={styles.closeBtn}
        accessibilityLabel="Dismiss guest banner"
        accessibilityRole="button"
      >
        <X size={13} color="#64748B" strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#BFDBFE',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    overflow: 'hidden',
  },
  bgCircle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(37,99,235,0.06)',
    right: -20,
    top: -40,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
    lineHeight: 17,
  },
  sub: {
    fontSize: 11,
    color: '#3B82F6',
    fontWeight: '400',
    lineHeight: 15,
  },
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    shadowColor: '#2563EB',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  signInText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
