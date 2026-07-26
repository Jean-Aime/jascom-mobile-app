import { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Pressable, Animated, ActivityIndicator, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MailCheck, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { supabase } from '@/src/lib/supabase';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import {
  rw, rh, rf, hp, gap, btnH, iconSz,
  isSmallPhone, isTablet,
} from '@/src/utils/responsive';

const OTP_LENGTH = 6;

export default function VerifyEmailScreen() {
  const resendVerification = useAuthStore((s) => s.resendVerification);
  const refreshProfile     = useAuthStore((s) => s.refreshProfile);
  const profile            = useAuthStore((s) => s.profile);
  const user               = useAuthStore((s) => s.user);

  // Read email from every possible source — profile may not be loaded yet
  const email = profile?.email ?? user?.email ?? useAuthStore.getState().user?.email ?? '';

  const [otp, setOtp]                 = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verifying, setVerifying]     = useState(false);
  const [resending, setResending]     = useState(false);
  const [countdown, setCountdown]     = useState(0);
  const [resent, setResent]           = useState(false);

  const inputRef  = useRef<TextInput>(null);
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

  const handleVerify = async () => {
    if (otp.length !== OTP_LENGTH || verifying) return;
    setVerifying(true);
    setSubmitError(null);
    try {
      // Always resolve email fresh — store may not have hydrated yet after signup
      const { data: { session: liveSession } } = await supabase.auth.getSession();
      const resolvedEmail = liveSession?.user?.email ?? email;
      console.log('[OTP] verifyOtp — email:', resolvedEmail, 'token:', otp);
      const { data, error } = await supabase.auth.verifyOtp({
        email: resolvedEmail,
        token: otp,
        type: 'signup',
      });
      console.log('[OTP] result — error:', JSON.stringify(error), 'user:', data?.user?.id);
      if (error) throw error;

      if (data.user) {
        const { error: updateErr } = await supabase
          .from('profiles')
          .update({ email_verified: true })
          .eq('id', data.user.id);
        console.log('[OTP] profile update error:', JSON.stringify(updateErr));

        // Poll until store reflects the update before navigating
        for (let i = 0; i < 8; i++) {
          await refreshProfile();
          const verified = useAuthStore.getState().profile?.email_verified;
          console.log('[OTP] poll', i, '— email_verified:', verified);
          if (verified) break;
          await new Promise((r) => setTimeout(r, 300));
        }
      }

      console.log('[OTP] navigating to /verify-phone');
      router.replace('/verify-phone');
    } catch (err: unknown) {
      console.log('[OTP] error:', JSON.stringify(err));
      setSubmitError(getAuthErrorMessage(err));
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email || countdown > 0 || resending) return;
    setResending(true);
    setSubmitError(null);
    setOtp('');
    try {
      await resendVerification(email);
      setResent(true);
      setCountdown(60);
    } catch (err: unknown) {
      setSubmitError(getAuthErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const outerSz = isSmallPhone ? rw(88)  : isTablet ? rw(120) : rw(110);
  const innerSz = isSmallPhone ? rw(70)  : isTablet ? rw(96)  : rw(88);
  const outerR  = isSmallPhone ? rw(24)  : rw(32);
  const innerR  = isSmallPhone ? rw(18)  : rw(24);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <Animated.View style={[s.content, { opacity: fadeAnim, paddingHorizontal: hp() }]}>

        {/* Icon */}
        <Animated.View style={[s.iconOuter, { width: outerSz, height: outerSz, borderRadius: outerR, marginBottom: rh(20) }, { transform: [{ scale: pulseAnim }] }]}>
          <View style={[s.iconInner, { width: innerSz, height: innerSz, borderRadius: innerR }]}>
            <MailCheck size={iconSz(isSmallPhone ? 36 : 44)} color="#2563EB" strokeWidth={1.5} />
          </View>
        </Animated.View>

        {/* Step progress */}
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

        <Text style={[s.title, { fontSize: rf(26, 20, 30) }]}>Verify your email</Text>
        <Text style={[s.subtitle, { fontSize: rf(14, 12, 15), marginBottom: rh(28) }]}>
          We sent a 6-digit code to{'\n'}
          <Text style={s.emailHighlight}>{email || 'your email address'}</Text>
        </Text>

        {/* OTP boxes */}
        <Pressable
          style={[s.otpRow, { gap: rw(8), marginBottom: rh(24) }]}
          onPress={() => inputRef.current?.focus()}
        >
          {Array.from({ length: OTP_LENGTH }).map((_, i) => (
            <View key={i} style={[
              s.otpBox,
              { width: rw(44), height: rw(52), borderRadius: rw(10) },
              otp.length === i && s.otpBoxActive,
              otp.length > i  && s.otpBoxFilled,
            ]}>
              <Text style={[s.otpChar, { fontSize: rf(22, 18, 26) }]}>
                {otp[i] ?? ''}
              </Text>
            </View>
          ))}
        </Pressable>

        {/* Hidden input */}
        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={(v) => {
            const clean = v.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
            setOtp(clean);
            setSubmitError(null);
          }}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          style={s.hiddenInput}
          autoFocus
        />

        {/* Alerts */}
        {submitError ? (
          <View style={[s.errorBanner, { marginBottom: rh(12) }]}>
            <AlertCircle size={iconSz(15)} color="#EF4444" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>{submitError}</Text>
          </View>
        ) : null}
        {resent ? (
          <View style={[s.successBanner, { marginBottom: rh(12) }]}>
            <CheckCircle2 size={iconSz(15)} color="#22C55E" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>New code sent! Check your inbox.</Text>
          </View>
        ) : null}

        {/* Resend */}
        <Pressable
          style={[s.resendBtn, { borderRadius: rw(12), paddingVertical: rh(11) }, (countdown > 0 || resending) && s.resendBtnDisabled]}
          onPress={handleResend}
          disabled={countdown > 0 || resending}
          accessibilityRole="button"
        >
          {resending
            ? <ActivityIndicator size="small" color="#2563EB" />
            : <RefreshCw size={iconSz(15)} color={countdown > 0 ? '#94A3B8' : '#2563EB'} strokeWidth={2} />}
          <Text style={[s.resendBtnText, { fontSize: rf(14, 12, 15) }, countdown > 0 && { color: '#94A3B8' }]}>
            {countdown > 0 ? `Resend in ${countdown}s` : resending ? 'Sending…' : 'Resend Code'}
          </Text>
        </Pressable>
      </Animated.View>

      {/* Verify button */}
      <View style={[s.bottomBar, { paddingHorizontal: hp(), gap: gap(10) }]}>
        <Pressable
          style={[
            s.primaryBtn,
            { borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29 },
            (otp.length !== OTP_LENGTH || verifying) && s.primaryBtnDisabled,
          ]}
          onPress={handleVerify}
          disabled={otp.length !== OTP_LENGTH || verifying}
          accessibilityRole="button"
        >
          {verifying
            ? <ActivityIndicator color="#fff" size="small" />
            : <CheckCircle2 size={iconSz(18)} color="#fff" strokeWidth={2.5} />}
          <Text style={[s.primaryBtnText, { fontSize: rf(15, 13, 16) }]}>
            {verifying ? 'Verifying…' : 'Verify Email'}
          </Text>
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

  otpRow:       { flexDirection: 'row', justifyContent: 'center' },
  otpBox:       { backgroundColor: '#fff', borderWidth: 2, borderColor: '#E2E8F0', alignItems: 'center', justifyContent: 'center' },
  otpBoxActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  otpBoxFilled: { borderColor: '#2563EB' },
  otpChar:      { fontWeight: '800', color: '#0F172A' },
  hiddenInput:  { position: 'absolute', opacity: 0, width: 1, height: 1 },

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

  resendBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(7), backgroundColor: '#EFF6FF', borderWidth: 1.5, borderColor: '#BFDBFE', width: '100%' },
  resendBtnDisabled: { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' },
  resendBtnText:     { fontWeight: '600', color: '#2563EB' },

  bottomBar: { paddingBottom: rh(12) },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8),
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB', shadowOpacity: 0.3, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  primaryBtnDisabled: { opacity: 0.5 },
  primaryBtnText:     { fontWeight: '700', color: '#fff' },
  laterBtn:           { alignItems: 'center', paddingVertical: rh(10) },
  laterBtnText:       { color: '#94A3B8', fontWeight: '500' },
});
