import { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, Animated } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MailCheck, AlertCircle, CheckCircle2, ArrowRight, RefreshCw } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import {
  rw, rh, rf, hp, gap, btnH, iconSz,
  isSmallPhone, isTablet,
} from '@/src/utils/responsive';

export default function VerifyEmailScreen() {
  const resendVerification = useAuthStore((s) => s.resendVerification);
  const isLoading          = useAuthStore((s) => s.isLoading);
  const profile            = useAuthStore((s) => s.profile);

  const [email, setEmail]             = useState(profile?.email ?? '');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent]               = useState(false);
  const [countdown, setCountdown]     = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const handleResend = async () => {
    if (!email || countdown > 0) return;
    setSubmitError(null);
    try {
      await resendVerification(email);
      setSent(true);
      setCountdown(60);
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  // Icon sizes scale with device
  const outerSz = isSmallPhone ? rw(88)  : isTablet ? rw(120) : rw(110);
  const innerSz = isSmallPhone ? rw(70)  : isTablet ? rw(96)  : rw(88);
  const outerR  = isSmallPhone ? rw(24)  : rw(32);
  const innerR  = isSmallPhone ? rw(18)  : rw(24);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <Animated.View style={[s.content, { opacity: fadeAnim, paddingHorizontal: hp() }]}>

        {/* ── Animated icon ── */}
        <Animated.View style={[s.iconOuter, { width: outerSz, height: outerSz, borderRadius: outerR, marginBottom: rh(20) }, { transform: [{ scale: pulseAnim }] }]}>
          <View style={[s.iconInner, { width: innerSz, height: innerSz, borderRadius: innerR }]}>
            <MailCheck size={iconSz(isSmallPhone ? 36 : 44)} color="#2563EB" strokeWidth={1.5} />
          </View>
        </Animated.View>

        {/* ── Step progress ── */}
        <View style={[s.stepRow, { marginBottom: rh(24) }]}>
          {[
            { label: 'Account', done: true  },
            { label: 'Email',   active: true },
            { label: 'Phone'                },
            { label: 'Done'                 },
          ].map((step, i) => (
            <View key={i} style={[s.stepItem, { width: isSmallPhone ? rw(56) : rw(64) }]}>
              <View style={[
                s.stepDot,
                { width: rw(28), height: rw(28), borderRadius: rw(14), marginBottom: rh(4) },
                step.done   && s.stepDotDone,
                step.active && s.stepDotActive,
              ]}>
                {step.done
                  ? <CheckCircle2 size={iconSz(12)} color="#fff" strokeWidth={3} />
                  : <Text style={[s.stepDotText, { fontSize: rf(11, 10, 12) }, step.active && { color: '#fff' }]}>{i + 1}</Text>}
              </View>
              <Text style={[s.stepLabel, { fontSize: rf(10, 9, 11) }, step.active && s.stepLabelActive]}>{step.label}</Text>
              {i < 3 && <View style={[s.stepLine, step.done && s.stepLineDone]} />}
            </View>
          ))}
        </View>

        <Text style={[s.title,    { fontSize: rf(26, 20, 30) }]}>Check your email</Text>
        <Text style={[s.subtitle, { fontSize: rf(14, 12, 15), marginBottom: rh(24) }]}>
          We sent a verification link to{'\n'}
          <Text style={s.emailHighlight}>{email || 'your email address'}</Text>
        </Text>

        {/* ── Steps card ── */}
        <View style={[s.stepsCard, { padding: rw(16), gap: gap(14), marginBottom: rh(16), borderRadius: isTablet ? 20 : 16 }]}>
          {[
            'Open your email inbox (check spam too)',
            'Click the verification link in the email',
            'Return here and tap "I\'ve Verified"',
          ].map((text, i) => (
            <View key={i} style={[s.stepCardRow, { gap: rw(12) }]}>
              <View style={[s.stepCardNum, { width: rw(28), height: rw(28), borderRadius: rw(14) }]}>
                <Text style={[s.stepCardNumText, { fontSize: rf(13, 11, 14) }]}>{i + 1}</Text>
              </View>
              <Text style={[s.stepCardText, { fontSize: rf(14, 12, 15) }]}>{text}</Text>
            </View>
          ))}
        </View>

        {/* ── Alerts ── */}
        {submitError ? (
          <View style={[s.errorBanner, { marginBottom: rh(12) }]}>
            <AlertCircle size={iconSz(15)} color="#EF4444" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>{submitError}</Text>
          </View>
        ) : null}
        {sent ? (
          <View style={[s.successBanner, { marginBottom: rh(12) }]}>
            <CheckCircle2 size={iconSz(15)} color="#22C55E" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>Verification email sent! Check your inbox.</Text>
          </View>
        ) : null}

        {/* ── Resend ── */}
        <View style={[s.resendSection, { gap: gap(10) }]}>
          <Text style={[s.resendLabel, { fontSize: rf(13, 12, 14) }]}>Didn't receive it?</Text>
          {!profile?.email && (
            <Input
              placeholder="Enter your email to resend"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!isLoading}
            />
          )}
          <Pressable
            style={[s.resendBtn, { borderRadius: rw(12), paddingVertical: rh(11) }, (!email || countdown > 0 || isLoading) && s.resendBtnDisabled]}
            onPress={handleResend}
            disabled={!email || countdown > 0 || isLoading}
            accessibilityRole="button"
          >
            <RefreshCw size={iconSz(15)} color={(!email || countdown > 0) ? '#94A3B8' : '#2563EB'} strokeWidth={2} />
            <Text style={[s.resendBtnText, { fontSize: rf(14, 12, 15) }, (!email || countdown > 0) && { color: '#94A3B8' }]}>
              {countdown > 0 ? `Resend in ${countdown}s` : isLoading ? 'Sending…' : 'Resend Email'}
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      {/* ── Bottom CTA ── */}
      <View style={[s.bottomBar, { paddingHorizontal: hp(), gap: gap(10) }]}>
        <Pressable
          style={[s.primaryBtn, { borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29 }]}
          onPress={() => router.replace('/verify-phone')}
          accessibilityRole="button"
        >
          <CheckCircle2 size={iconSz(18)} color="#fff" strokeWidth={2.5} />
          <Text style={[s.primaryBtnText, { fontSize: rf(15, 13, 16) }]}>I've Verified My Email</Text>
          <ArrowRight size={iconSz(18)} color="#fff" strokeWidth={2.5} />
        </Pressable>
        <Pressable style={s.laterBtn} onPress={() => router.replace('/sign-in')}>
          <Text style={[s.laterBtnText, { fontSize: rf(13, 12, 14) }]}>Verify later</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content:   { flex: 1, paddingTop: rh(24), alignItems: 'center' },

  iconOuter: {
    backgroundColor: '#DBEAFE', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#2563EB', shadowOpacity: 0.2, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  iconInner: { backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },

  stepRow:         { flexDirection: 'row', alignItems: 'flex-start', width: '100%', justifyContent: 'center' },
  stepItem:        { alignItems: 'center', position: 'relative' },
  stepDot:         { backgroundColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  stepDotDone:     { backgroundColor: '#22C55E' },
  stepDotActive:   { backgroundColor: '#2563EB' },
  stepDotText:     { fontWeight: '700', color: '#94A3B8' },
  stepLabel:       { color: '#94A3B8', fontWeight: '500', textAlign: 'center' },
  stepLabelActive: { color: '#2563EB', fontWeight: '700' },
  stepLine:        { position: 'absolute', top: rw(13), left: rw(46), width: rw(18), height: rh(2), backgroundColor: '#E2E8F0' },
  stepLineDone:    { backgroundColor: '#22C55E' },

  title:          { fontWeight: '800', color: '#0F172A', textAlign: 'center', letterSpacing: -0.5, marginBottom: rh(8) },
  subtitle:       { color: '#64748B', textAlign: 'center', lineHeight: rh(22) },
  emailHighlight: { fontWeight: '700', color: '#2563EB' },

  stepsCard: {
    width: '100%', backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
  },
  stepCardRow:     { flexDirection: 'row', alignItems: 'center' },
  stepCardNum:     { backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  stepCardNumText: { fontWeight: '700', color: '#2563EB' },
  stepCardText:    { flex: 1, color: '#334155', fontWeight: '500' },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: rw(8),
    width: '100%', padding: rw(12), borderRadius: rw(12),
    backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA',
  },
  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: rw(8),
    width: '100%', padding: rw(12), borderRadius: rw(12),
    backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0',
  },
  alertText: { flex: 1, color: '#374151' },

  resendSection:     { width: '100%' },
  resendLabel:       { fontWeight: '600', color: '#64748B' },
  resendBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(7), backgroundColor: '#EFF6FF', borderWidth: 1.5, borderColor: '#BFDBFE' },
  resendBtnDisabled: { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
  resendBtnText:     { fontWeight: '600', color: '#2563EB' },

  bottomBar:      { paddingBottom: rh(12) },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  primaryBtnText: { fontWeight: '700', color: '#fff' },
  laterBtn:       { alignItems: 'center', paddingVertical: rh(10) },
  laterBtnText:   { color: '#94A3B8', fontWeight: '500' },
});
