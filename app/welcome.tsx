import { useRef, useEffect } from 'react';
import {
  View, StyleSheet, Pressable,
  Animated, StatusBar, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles, Briefcase, Wrench, Users, ShoppingBag, ArrowRight } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import {
  rw, rh, rf, hp, gap, btnH, col2, iconSz,
  isSmallPhone, isTablet, SCREEN_W, SCREEN_H,
} from '@/src/utils/responsive';

const features = [
  { icon: Briefcase,   label: 'Find Jobs',         sub: 'Thousands of opportunities near you', color: '#60A5FA', bg: 'rgba(96,165,250,0.15)'  },
  { icon: Wrench,      label: 'Hire Professionals', sub: 'Book verified experts in seconds',    color: '#34D399', bg: 'rgba(52,211,153,0.15)'  },
  { icon: Users,       label: 'Grow Business',      sub: 'Post jobs and find top talent',       color: '#FBBF24', bg: 'rgba(251,191,36,0.15)'  },
  { icon: ShoppingBag, label: 'Book Services',      sub: 'From plumbing to IT — all in one',   color: '#F472B6', bg: 'rgba(244,114,182,0.15)' },
];

const STATS: [string, string][] = [['12K+', 'Jobs'], ['8K+', 'Pros'], ['50K+', 'Users'], ['95%', 'Rated']];

export default function WelcomeScreen() {
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(rh(24))).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleGuest = () => {
    continueAsGuest();
    router.replace('/(tabs)');
  };

  // Logo mark size — smaller on tiny phones, bigger on tablets
  const logoMarkSz = isSmallPhone ? rw(60) : isTablet ? rw(80) : rw(72);
  const logoMarkR  = isSmallPhone ? rw(18) : rw(22);
  const cardW      = col2(gap(10));

  return (
    <View style={s.root}>
      <StatusBar barStyle="light-content" backgroundColor="#1D4ED8" />

      {/* Decorative circles — scale with screen */}
      <View style={[s.circle1, { width: rw(280), height: rw(280), borderRadius: rw(140), top: rh(-70), right: rw(-70) }]} />
      <View style={[s.circle2, { width: rw(180), height: rw(180), borderRadius: rw(90),  bottom: rh(90), left: rw(-50) }]} />
      <View style={[s.circle3, { width: rw(100), height: rw(100), borderRadius: rw(50),  top: SCREEN_H * 0.32, right: rw(16) }]} />

      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[s.scrollContent, { paddingHorizontal: hp() }]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

            {/* ── Logo ── */}
            <View style={s.logoSection}>
              <View style={[s.logoMark, { width: logoMarkSz, height: logoMarkSz, borderRadius: logoMarkR }]}>
                <Sparkles size={iconSz(28)} color="#fff" strokeWidth={1.8} />
              </View>
              <Text style={[s.logoText, { fontSize: rf(36, 28, 44) }]}>JACOM</Text>
              <Text style={[s.logoTagline, { fontSize: rf(13, 11, 15) }]}>Connect. Work. Thrive.</Text>
            </View>

            {/* ── Feature grid ── */}
            <View style={[s.featureGrid, { gap: gap(10) }]}>
              {features.map((f) => (
                <View
                  key={f.label}
                  style={[s.featureCard, {
                    width: cardW,
                    backgroundColor: f.bg,
                    padding: isSmallPhone ? 12 : 16,
                    borderRadius: isTablet ? 22 : 18,
                  }]}
                >
                  <View style={[s.featureIconWrap, { width: rw(38), height: rw(38), borderRadius: rw(11), marginBottom: rh(8) }]}>
                    <f.icon size={iconSz(18)} color={f.color} strokeWidth={2} />
                  </View>
                  <Text style={[s.featureLabel, { fontSize: rf(12, 11, 14) }]}>{f.label}</Text>
                  <Text style={[s.featureSub,   { fontSize: rf(10, 9, 12) }]}>{f.sub}</Text>
                </View>
              ))}
            </View>

            {/* ── Stats strip ── */}
            <View style={[s.statsStrip, { marginTop: gap(16), borderRadius: isTablet ? 20 : 16 }]}>
              {STATS.map(([val, lbl]) => (
                <View key={lbl} style={s.statItem}>
                  <Text style={[s.statVal, { fontSize: rf(17, 14, 22) }]}>{val}</Text>
                  <Text style={[s.statLbl, { fontSize: rf(10, 9, 12) }]}>{lbl}</Text>
                </View>
              ))}
            </View>

          </Animated.View>
        </ScrollView>

        {/* ── CTA buttons ── */}
        <Animated.View style={[s.actions, { opacity: fadeAnim, paddingHorizontal: hp(), gap: gap(10) }]}>
          <Pressable
            style={[s.primaryBtn, { borderRadius: isTablet ? 18 : 16, paddingVertical: btnH() * 0.3 }]}
            onPress={() => router.push('/onboarding')}
            accessibilityRole="button"
            accessibilityLabel="Get started"
          >
            <Text style={[s.primaryBtnText, { fontSize: rf(15, 14, 17) }]}>Get Started</Text>
            <ArrowRight size={iconSz(18)} color="#1D4ED8" strokeWidth={2.5} />
          </Pressable>

          <Pressable
            style={[s.secondaryBtn, { borderRadius: isTablet ? 18 : 16, paddingVertical: btnH() * 0.27 }]}
            onPress={() => router.push('/sign-in')}
            accessibilityRole="button"
            accessibilityLabel="Sign in to existing account"
          >
            <Text style={[s.secondaryBtnText, { fontSize: rf(14, 13, 16) }]}>I already have an account</Text>
          </Pressable>

          <Pressable
            style={s.guestBtn}
            onPress={handleGuest}
            accessibilityRole="button"
            accessibilityLabel="Continue as guest"
          >
            <Text style={[s.guestBtnText, { fontSize: rf(12, 11, 14) }]}>Browse as guest</Text>
          </Pressable>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1D4ED8' },
  safe: { flex: 1 },

  scrollContent: { paddingTop: rh(16), paddingBottom: rh(8) },

  circle1: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.04)' },
  circle2: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.03)' },
  circle3: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.05)' },

  // Logo
  logoSection: { alignItems: 'center', marginBottom: rh(28) },
  logoMark: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: rh(12),
  },
  logoText:    { fontWeight: '900', color: '#fff', letterSpacing: -1, lineHeight: rf(36, 28, 44) * 1.1 },
  logoTagline: { color: 'rgba(255,255,255,0.65)', fontWeight: '500', letterSpacing: 1.5, marginTop: rh(4) },

  // Feature grid
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: rh(4) },
  featureCard: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  featureIconWrap: { backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  featureLabel: { fontWeight: '700', color: '#fff', marginBottom: rh(3) },
  featureSub:   { color: 'rgba(255,255,255,0.6)', lineHeight: rh(15) },

  // Stats
  statsStrip: {
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: rh(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  statItem: { alignItems: 'center' },
  statVal:  { fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  statLbl:  { color: 'rgba(255,255,255,0.55)', fontWeight: '500', marginTop: rh(2) },

  // Actions
  actions: { paddingBottom: rh(8) },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 12, elevation: 6,
  },
  primaryBtnText: { fontWeight: '800', color: '#1D4ED8' },
  secondaryBtn: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  secondaryBtnText: { fontWeight: '600', color: '#fff' },
  guestBtn:     { alignItems: 'center', paddingVertical: rh(10) },
  guestBtnText: { color: 'rgba(255,255,255,0.5)', fontWeight: '500' },
});
