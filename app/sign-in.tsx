import { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react-native';
import { signInSchema, type SignInValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';
import {
  rw, rh, rf, hp, gap, btnH, iconSz,
  isSmallPhone, isTablet,
} from '@/src/utils/responsive';

export default function SignInScreen() {
  const signIn          = useAuthStore((s) => s.signIn);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const isLoading       = useAuthStore((s) => s.isLoading);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess]         = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: SignInValues) => {
    setSubmitError(null);
    try {
      await signIn(values.email, values.password);
      setSuccess(true);
      // Role-based routing is handled by the auth guard in _layout.tsx
      // after the profile is fetched. No manual redirect needed here.
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  const brandMarkSz = isSmallPhone ? rw(38) : isTablet ? rw(50) : rw(42);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Back ── */}
        <View style={[s.header, { paddingTop: rh(8), paddingBottom: rh(16) }]}>
          <Pressable
            onPress={() => router.back()}
            style={[s.backBtn, { width: rw(36), height: rw(36), borderRadius: rw(10) }]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={iconSz(20)} color="#334155" strokeWidth={2} />
          </Pressable>
        </View>

        {/* ── Brand ── */}
        <View style={[s.brandSection, { gap: rw(10), marginBottom: rh(28) }]}>
          <View style={[s.brandMark, { width: brandMarkSz, height: brandMarkSz, borderRadius: rw(12) }]}>
            <Sparkles size={iconSz(22)} color="#fff" strokeWidth={2} />
          </View>
          <Text style={[s.brandName, { fontSize: rf(22, 18, 26) }]}>JACOM</Text>
        </View>

        {/* ── Title ── */}
        <Text style={[s.title,    { fontSize: rf(28, 22, 34) }]}>Welcome back</Text>
        <Text style={[s.subtitle, { fontSize: rf(15, 13, 16), marginBottom: rh(28) }]}>
          Sign in to continue your journey
        </Text>

        {/* ── Alerts ── */}
        {submitError ? (
          <View style={[s.errorBanner, { marginBottom: rh(16) }]}>
            <AlertCircle size={iconSz(16)} color="#EF4444" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>{submitError}</Text>
          </View>
        ) : null}
        {success ? (
          <View style={[s.successBanner, { marginBottom: rh(16) }]}>
            <CheckCircle2 size={iconSz(16)} color="#22C55E" strokeWidth={2} />
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>Signed in successfully!</Text>
          </View>
        ) : null}

        {/* ── Form ── */}
        <View style={[s.form, { gap: gap(14), marginBottom: rh(28) }]}>
          <Controller
            control={control} name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email address"
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={value} onChangeText={onChange} onBlur={onBlur}
                error={errors.email?.message}
                editable={!isLoading}
              />
            )}
          />

          <Controller
            control={control} name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Password"
                placeholder="Enter your password"
                secureTextEntry
                value={value} onChangeText={onChange} onBlur={onBlur}
                error={errors.password?.message}
                editable={!isLoading}
              />
            )}
          />

          {/* Forgot password */}
          <View style={s.forgotRow}>
            <Link href="/forgot-password" asChild>
              <Pressable accessibilityRole="button" accessibilityLabel="Forgot password">
                <Text style={[s.forgotText, { fontSize: rf(13, 12, 14) }]}>Forgot password?</Text>
              </Pressable>
            </Link>
          </View>

          {/* Submit */}
          <Pressable
            style={[
              s.submitBtn,
              { borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29 },
              (isLoading || success) && { opacity: 0.7 },
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading || success}
            accessibilityRole="button"
            accessibilityLabel="Sign in"
          >
            <Text style={[s.submitBtnText, { fontSize: rf(15, 14, 16) }]}>
              {isLoading ? 'Signing in…' : success ? 'Signed in ✓' : 'Sign In →'}
            </Text>
          </Pressable>
        </View>

        {/* ── Divider ── */}
        <View style={[s.divider, { marginBottom: rh(16) }]}>
          <View style={s.dividerLine} />
          <Text style={[s.dividerText, { fontSize: rf(12, 11, 13) }]}>New to JACOM?</Text>
          <View style={s.dividerLine} />
        </View>

        {/* ── Sign up CTA ── */}
        <Pressable
          style={[s.signUpBtn, { borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.27, marginBottom: rh(10) }]}
          onPress={() => router.push('/onboarding')}
          accessibilityRole="button"
          accessibilityLabel="Create a new account"
        >
          <Text style={[s.signUpBtnText, { fontSize: rf(15, 14, 16) }]}>Create a Free Account</Text>
        </Pressable>

        {/* ── Guest ── */}
        <Pressable
          style={s.guestBtn}
          onPress={() => { continueAsGuest(); router.replace('/(tabs)'); }}
          accessibilityRole="button"
          accessibilityLabel="Continue as guest"
        >
          <Text style={[s.guestBtnText, { fontSize: rf(13, 12, 14) }]}>Browse as guest</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:    { paddingBottom: rh(40) },

  header: {},
  backBtn: { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },

  brandSection: { flexDirection: 'row', alignItems: 'center' },
  brandMark:    { backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  brandName:    { fontWeight: '900', color: '#0F172A', letterSpacing: -0.5 },

  title:    { fontWeight: '800', color: '#0F172A', letterSpacing: -0.5, marginBottom: rh(6) },
  subtitle: { color: '#64748B' },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: rw(8),
    padding: rw(12), borderRadius: rw(12),
    backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA',
  },
  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: rw(8),
    padding: rw(12), borderRadius: rw(12),
    backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0',
  },
  alertText: { flex: 1, color: '#374151' },

  form:       {},
  forgotRow:  { alignItems: 'flex-end' },
  forgotText: { fontWeight: '600', color: '#2563EB' },

  submitBtn: {
    backgroundColor: '#2563EB', alignItems: 'center',
    shadowColor: '#2563EB', shadowOpacity: 0.25, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 5,
    marginTop: rh(4),
  },
  submitBtnText: { fontWeight: '700', color: '#fff' },

  divider:     { flexDirection: 'row', alignItems: 'center', gap: rw(12) },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  dividerText: { color: '#94A3B8', fontWeight: '500' },

  signUpBtn:     { backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: '#E2E8F0', alignItems: 'center' },
  signUpBtnText: { fontWeight: '700', color: '#1D4ED8' },

  guestBtn:     { alignItems: 'center', paddingVertical: rh(10) },
  guestBtnText: { color: '#94A3B8', fontWeight: '500' },
});
