import { useState, useEffect, useRef } from 'react';
import {
  View, StyleSheet, Pressable, Animated,
  TextInput, NativeSyntheticEvent, TextInputKeyPressEventData,
} from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Smartphone, CheckCircle2, AlertCircle,
  ArrowRight, RefreshCw, ArrowLeft, Shield,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { supabase } from '@/src/lib/supabase';
import {
  rw, rh, rf, hp, gap, btnH, iconSz,
  isSmallPhone, isTablet, SCREEN_W,
} from '@/src/utils/responsive';

const OTP_LENGTH = 6;

export default function VerifyPhoneScreen() {
  const profile        = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [otp, setOtp]             = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError]         = useState<string | null>(null);
  const [success, setSuccess]     = useState(false);
  const [loading, setLoading]     = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sent, setSent]           = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>([]);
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

  const handleChange = (val: string, idx: number) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < OTP_LENGTH - 1) inputRefs.current[idx + 1]?.focus();
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < OTP_LENGTH) { setError('Please enter the complete 6-digit code.'); return; }
    if (!profile?.phone)          { setError('No phone number found. Please go back and update your profile.'); return; }
    setError(null);
    setLoading(true);
    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({ phone: profile.phone, token: code, type: 'sms' });
      if (verifyError) throw verifyError;
      await supabase.from('profiles').update({ phone_verified: true, verification_level: 1 }).eq('id', profile.id);
      await refreshProfile();
      setSuccess(true);
      setTimeout(() => {
        if (profile.role === 'job_seeker') router.replace('/job-seeker/dashboard');
        else router.replace('/(tabs)');
      }, 1200);
    } catch (err: unknown) {
      setError((err as Error)?.message ?? 'Invalid code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!profile?.phone || countdown > 0) return;
    setError(null);
    setLoading(true);
    try {
      const { error: sendError } = await supabase.auth.signInWithOtp({ phone: profile.phone });
      if (sendError) throw sendError;
      setSent(true);
      setCountdown(60);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      setError((err as Error)?.message ?? 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const maskedPhone = profile?.phone
    ? profile.phone.replace(/(\+?\d{1,3})\d+(\d{4})/, '$1 ••••• $2')
    : 'your phone number';

  const otpComplete = otp.join('').length === OTP_LENGTH;

  // OTP box sizing — fits 6 boxes across all screen widths
  const totalGap   = gap(8) * (OTP_LENGTH - 1);
  const otpBoxW    = Math.floor((SCREEN_W - hp() * 2 - totalGap) / OTP_LENGTH);
  const otpBoxH    = Math.min(Math.floor(otpBoxW * 1.2), rh(64));
  const otpFontSz  = rf(22, 18, 28);

  const outerSz = isSmallPhone ? rw(88)  : isTablet ? rw(120) : rw(110);
  const innerSz = isSmallPhone ? rw(70)  : isTablet ? rw(96)  : rw(88);
  const outerR  = isSmallPhone ? rw(24)  : rw(32);
  const innerR  = isSmallPhone ? rw(18)  : rw(24);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <Animated.View style={[s.content, { opacity: fadeAnim, paddingHorizontal: hp() }]}>

        {/* ── Back ── */}
        <Pressable
          style={[s.backBtn, { width: rw(36), height: rw(36), borderRadius: rw(10), marginBottom: rh(16) }]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <ArrowLeft size={iconSz(20)} color="#334155" strokeWidth={2} />
        </Pressable>

        {/* ── Animated icon ── */}
        <Animated.View style={[s.iconOuter, { width: outerSz, height: outerSz, borderRadius: outerR, marginBottom: rh(20) }, { transform: [{ scale: pulseAnim }] }]}>
          <View style={[s.iconInner, { width: innerSz, height: innerSz, borderRadius: innerR }]}>
            <Smartphone size={iconSz(isSmallPhone ? 36 : 44)} color="#2563EB" strokeWidth={1.5} />
          </View>
        </Animated.View>

        {/* ── Step progress ── */}
        <View style={[s.stepRow, { marginBottom: rh(24) }]}>
          {[
            { label: 'Account', done: true  },
            { label: 'Email',   done: true  },
            { label: 'Phone',   active: true },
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

        <Text style={[s.title,    { fontSize: rf(26, 20, 30) }]}>Verify your phone</Text>
        <Text style={[s.subtitle, { fontSize: rf(14, 12, 15), marginBottom: rh(28) }]}>
          Enter the 6-digit code sent to{'\n'}
          <Text style={s.phoneHighlight}>{maskedPhone}</Text>
        </Text>

        {/* ── OTP inputs ── */}
        <View style={[s.otpRow, { gap: gap(8), marginBottom: rh(20) }]}>
          {otp.map((digit, idx) => (
            <TextInput
              key={idx}
              ref={(r) => { inputRefs.current[idx] = r; }}
              style={[
                s.otpInput,
                {
                  width: otpBoxW, height: otpBoxH,
                  borderRadius: rw(12), fontSize: otpFontSz,
                },
                digit        && s.otpInputFilled,
                success      && s.otpInputSuccess,
                error && !success && s.otpInputError,
              ]}
              value={digit}
              onChangeText={(v) => handleChange(v, idx)}
              onKeyPress={(e) => handleKeyPress(e, idx)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              editable={!loading && !success}
              accessibilityLabel={`OTP digit ${idx + 1}`}
            />
          ))}
        </View>

        {/* ── Alerts ── */}
        {error ? (
          <View style={[s.errorBanner, { marginBottom: rh(12) }]}>
            <AlertCircle size={iconSz(15)} color="#EF4444" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>{error}</Text>
          </View>
        ) : null}
        {success ? (
          <View style={[s.successBanner, { marginBottom: rh(12) }]}>
            <CheckCircle2 size={iconSz(15)} color="#22C55E" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>Phone verified! Taking you to your dashboard…</Text>
          </View>
        ) : null}
        {sent && !error ? (
          <View style={[s.infoBanner, { marginBottom: rh(12) }]}>
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>New code sent! Check your messages.</Text>
          </View>
        ) : null}

        {/* ── Resend ── */}
        <Pressable
          style={[s.resendBtn, { marginBottom: rh(16) }, (countdown > 0 || loading) && s.resendBtnDisabled]}
          onPress={handleResend}
          disabled={countdown > 0 || loading}
        >
          <RefreshCw size={iconSz(14)} color={countdown > 0 ? '#94A3B8' : '#2563EB'} strokeWidth={2} />
          <Text style={[s.resendText, { fontSize: rf(13, 12, 14) }, countdown > 0 && { color: '#94A3B8' }]}>
            {countdown > 0 ? `Resend code in ${countdown}s` : "Didn't receive it? Resend"}
          </Text>
        </Pressable>

        {/* ── Privacy ── */}
        <View style={s.privacyRow}>
          <Shield size={iconSz(13)} color="#94A3B8" strokeWidth={2} />
          <Text style={[s.privacyText, { fontSize: rf(12, 11, 13) }]}>Your phone number is never shared publicly.</Text>
        </View>
      </Animated.View>

      {/* ── Bottom CTA ── */}
      <View style={[s.bottomBar, { paddingHorizontal: hp() }]}>
        <Pressable
          style={[
            s.verifyBtn,
            { borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29 },
            (!otpComplete || loading || success) && s.verifyBtnDisabled,
          ]}
          onPress={handleVerify}
          disabled={!otpComplete || loading || success}
          accessibilityRole="button"
          accessibilityLabel="Verify phone number"
        >
          {success
            ? <CheckCircle2 size={iconSz(18)} color="#fff" strokeWidth={2.5} />
            : <Smartphone   size={iconSz(18)} color={otpComplete ? '#fff' : '#94A3B8'} strokeWidth={2} />}
          <Text style={[s.verifyBtnText, { fontSize: rf(15, 13, 16) }, !otpComplete && { color: '#94A3B8' }]}>
            {loading ? 'Verifying…' : success ? 'Verified ✓' : 'Verify Phone Number'}
          </Text>
          {!loading && !success && otpComplete && (
            <ArrowRight size={iconSz(18)} color="#fff" strokeWidth={2.5} />
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content:   { flex: 1, paddingTop: rh(16), alignItems: 'center' },

  backBtn: { alignSelf: 'flex-start', backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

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
  phoneHighlight: { fontWeight: '700', color: '#2563EB' },

  otpRow: { flexDirection: 'row' },
  otpInput: {
    borderWidth: 2, borderColor: '#E2E8F0',
    backgroundColor: '#fff', textAlign: 'center',
    fontWeight: '800', color: '#0F172A',
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  otpInputFilled:  { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  otpInputSuccess: { borderColor: '#22C55E', backgroundColor: '#F0FDF4' },
  otpInputError:   { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },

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
  infoBanner: {
    width: '100%', padding: rw(12), borderRadius: rw(12),
    backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE',
  },
  alertText: { flex: 1, color: '#374151' },

  resendBtn:         { flexDirection: 'row', alignItems: 'center', gap: rw(6), paddingVertical: rh(10), paddingHorizontal: rw(16), borderRadius: rw(10) },
  resendBtnDisabled: { opacity: 0.5 },
  resendText:        { fontWeight: '600', color: '#2563EB' },

  privacyRow:  { flexDirection: 'row', alignItems: 'center', gap: rw(6) },
  privacyText: { color: '#94A3B8', lineHeight: rh(18) },

  bottomBar: { paddingBottom: rh(12), paddingTop: rh(8) },
  verifyBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  verifyBtnDisabled: { backgroundColor: '#F1F5F9', shadowOpacity: 0, elevation: 0 },
  verifyBtnText:     { fontWeight: '700', color: '#fff' },
});
