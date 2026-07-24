import { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, AlertCircle, CheckCircle2,
  Briefcase, Users, ShoppingBag, Wrench,
  Sparkles,
} from 'lucide-react-native';
import { signUpSchema, type SignUpValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';
import {
  rw, rh, rf, hp, gap, btnH, iconSz,
  isSmallPhone, isTablet,
} from '@/src/utils/responsive';

type SignUpRole = SignUpValues['role'];

const roleConfig: Record<SignUpRole, {
  icon: typeof Briefcase; label: string;
  color: string; bg: string; tagline: string;
}> = {
  job_seeker:   { icon: Briefcase,   label: 'Job Seeker',   color: '#2563EB', bg: '#EFF6FF', tagline: 'Find your dream job'   },
  employer:     { icon: Users,       label: 'Employer',     color: '#0D9488', bg: '#F0FDFA', tagline: 'Hire top talent'        },
  professional: { icon: Wrench,      label: 'Professional', color: '#16A34A', bg: '#F0FDF4', tagline: 'Grow your business'     },
  customer:     { icon: ShoppingBag, label: 'Customer',     color: '#D97706', bg: '#FFFBEB', tagline: 'Book services near you' },
};

const validRoles: SignUpRole[] = ['job_seeker', 'employer', 'customer', 'professional'];

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8)          score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const map = [
    { label: '',       color: '#E2E8F0' },
    { label: 'Weak',   color: '#EF4444' },
    { label: 'Fair',   color: '#F59E0B' },
    { label: 'Good',   color: '#3B82F6' },
    { label: 'Strong', color: '#22C55E' },
  ];
  return { score, ...map[score] };
}

export default function SignUpScreen() {
  const params    = useLocalSearchParams<{ role?: string }>();
  const signUp    = useAuthStore((s) => s.signUp);
  const isLoading = useAuthStore((s) => s.isLoading);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess]         = useState(false);
  const [pwValue, setPwValue]         = useState('');

  const initialRole: SignUpRole =
    params.role && validRoles.includes(params.role as SignUpRole)
      ? (params.role as SignUpRole)
      : 'job_seeker';

  const { control, handleSubmit, watch, formState: { errors } } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: '', lastName: '', email: '',
      phone: '', password: '', confirmPassword: '',
      role: initialRole,
    },
  });

  const role       = watch('role');
  const config     = roleConfig[role];
  const RoleIcon   = config.icon;
  const pwStrength = getPasswordStrength(pwValue);
  const isJobSeeker = role === 'job_seeker';

  const onSubmit = async (values: SignUpValues) => {
    setSubmitError(null);
    try {
      await signUp({
        email: values.email, password: values.password,
        firstName: values.firstName, lastName: values.lastName,
        phone: values.phone, role: values.role,
      });
      setSuccess(true);
      setTimeout(() => router.replace('/verify-email'), 800);
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  const brandMarkSz = isSmallPhone ? rw(32) : isTablet ? rw(44) : rw(36);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Header ── */}
        <View style={[s.header, { gap: rw(12), paddingTop: rh(8), paddingBottom: rh(20) }]}>
          <Pressable
            onPress={() => router.back()}
            style={[s.backBtn, { width: rw(36), height: rw(36), borderRadius: rw(10) }]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={iconSz(20)} color="#334155" strokeWidth={2} />
          </Pressable>
          <View style={s.progressBar}>
            <View style={[s.progressFill, { backgroundColor: config.color, width: '33%' }]} />
          </View>
          <Text style={[s.stepLabel, { fontSize: rf(11, 10, 12) }]}>Step 1 of 3</Text>
        </View>

        {/* ── Brand ── */}
        <View style={[s.brandRow, { gap: rw(10), marginBottom: rh(20) }]}>
          <View style={[s.brandMark, { width: brandMarkSz, height: brandMarkSz, borderRadius: rw(10) }]}>
            <Sparkles size={iconSz(18)} color="#fff" strokeWidth={2} />
          </View>
          <Text style={[s.brandName, { fontSize: rf(20, 17, 24) }]}>JACOM</Text>
        </View>

        {/* ── Role badge ── */}
        <View style={[s.roleBadge, { backgroundColor: config.bg, borderColor: config.color + '30', marginBottom: rh(24), borderRadius: isTablet ? 16 : 14, padding: rw(12) }]}>
          <View style={[s.roleBadgeIcon, { backgroundColor: config.color, width: rw(34), height: rw(34), borderRadius: rw(10) }]}>
            <RoleIcon size={iconSz(16)} color="#fff" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.roleBadgeTitle, { fontSize: rf(13, 12, 14), color: config.color }]}>{config.label}</Text>
            <Text style={[s.roleBadgeSub,   { fontSize: rf(11, 10, 12) }]}>{config.tagline}</Text>
          </View>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Change role">
            <Text style={[s.changeRole, { fontSize: rf(12, 11, 13), color: config.color }]}>Change</Text>
          </Pressable>
        </View>

        {/* ── Title ── */}
        <Text style={[s.title,    { fontSize: rf(26, 20, 32) }]}>Create your account</Text>
        <Text style={[s.subtitle, { fontSize: rf(14, 12, 15), marginBottom: rh(24) }]}>
          {isJobSeeker
            ? 'Quick setup — just the basics. Complete your profile after sign-in.'
            : `Set up your ${config.label.toLowerCase()} account in seconds.`}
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
            <Text style={[s.alertText, { fontSize: rf(13, 12, 14) }]}>Account created! Redirecting…</Text>
          </View>
        ) : null}

        {/* ── Form ── */}
        <View style={[s.form, { gap: gap(16) }]}>

          {/* Name row — stacks on very small phones */}
          <View style={[s.nameRow, { gap: rw(isSmallPhone ? 8 : 12), flexDirection: isSmallPhone ? 'column' : 'row' }]}>
            <View style={{ flex: 1 }}>
              <Controller control={control} name="firstName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="First name" placeholder="John"
                    value={value} onChangeText={onChange} onBlur={onBlur}
                    error={errors.firstName?.message} editable={!isLoading}
                    autoCapitalize="words" />
                )}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Controller control={control} name="lastName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Last name" placeholder="Doe"
                    value={value} onChangeText={onChange} onBlur={onBlur}
                    error={errors.lastName?.message} editable={!isLoading}
                    autoCapitalize="words" />
                )}
              />
            </View>
          </View>

          <Controller control={control} name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Email address" placeholder="you@example.com"
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                value={value} onChangeText={onChange} onBlur={onBlur}
                error={errors.email?.message} editable={!isLoading} />
            )}
          />

          <Controller control={control} name="phone"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Phone number" placeholder="+1 555-0100"
                keyboardType="phone-pad"
                value={value} onChangeText={onChange} onBlur={onBlur}
                error={errors.phone?.message} editable={!isLoading} />
            )}
          />

          {/* Password + strength meter */}
          <Controller control={control} name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <View>
                <Input label="Password" placeholder="Create a strong password"
                  secureTextEntry
                  value={value}
                  onChangeText={(v) => { onChange(v); setPwValue(v); }}
                  onBlur={onBlur}
                  error={errors.password?.message} editable={!isLoading}
                />
                {pwValue.length > 0 && (
                  <View style={[s.strengthRow, { gap: rw(4), marginTop: rh(6) }]}>
                    {[1, 2, 3, 4].map((i) => (
                      <View key={i} style={[s.strengthBar, { backgroundColor: i <= pwStrength.score ? pwStrength.color : '#E2E8F0' }]} />
                    ))}
                    {pwStrength.label ? (
                      <Text style={[s.strengthLabel, { fontSize: rf(11, 10, 12), color: pwStrength.color }]}>
                        {pwStrength.label}
                      </Text>
                    ) : null}
                  </View>
                )}
              </View>
            )}
          />

          <Controller control={control} name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Confirm password" placeholder="Re-enter your password"
                secureTextEntry
                value={value} onChangeText={onChange} onBlur={onBlur}
                error={errors.confirmPassword?.message} editable={!isLoading}
              />
            )}
          />

          {/* Job seeker "what's next" card */}
          {isJobSeeker && (
            <View style={[s.nextCard, { borderColor: config.color + '30', backgroundColor: config.bg, borderRadius: isTablet ? 16 : 14, padding: rw(14), gap: gap(10) }]}>
              <Text style={[s.nextCardTitle, { fontSize: rf(12, 11, 13), color: config.color }]}>What happens next</Text>
              {[
                'Verify your email address',
                'Verify your phone via OTP',
                'Access your dashboard immediately',
                'Complete your profile at your own pace',
              ].map((step, i) => (
                <View key={i} style={[s.nextRow, { gap: rw(10) }]}>
                  <View style={[s.nextNum, { backgroundColor: config.color, width: rw(20), height: rw(20), borderRadius: rw(10) }]}>
                    <Text style={[s.nextNumText, { fontSize: rf(10, 9, 11) }]}>{i + 1}</Text>
                  </View>
                  <Text style={[s.nextText, { fontSize: rf(13, 12, 14) }]}>{step}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Terms */}
          <Text style={[s.terms, { fontSize: rf(12, 11, 13) }]}>
            By continuing you agree to our{' '}
            <Text style={[s.termsLink, { color: config.color }]}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={[s.termsLink, { color: config.color }]}>Privacy Policy</Text>.
          </Text>

          {/* Submit */}
          <Pressable
            style={[
              s.submitBtn,
              { backgroundColor: config.color, borderRadius: isTablet ? 16 : 14, paddingVertical: btnH() * 0.29 },
              (isLoading || success) && { opacity: 0.7 },
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading || success}
            accessibilityRole="button"
            accessibilityLabel="Create account"
          >
            <Text style={[s.submitBtnText, { fontSize: rf(15, 14, 16) }]}>
              {isLoading ? 'Creating account…' : success ? 'Account Created ✓' : 'Create Account →'}
            </Text>
          </Pressable>
        </View>

        {/* ── Footer ── */}
        <View style={[s.footer, { marginTop: rh(28) }]}>
          <Text style={[s.footerText, { fontSize: rf(14, 13, 15) }]}>Already have an account? </Text>
          <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="button">
            <Text style={[s.footerLink, { fontSize: rf(14, 13, 15), color: config.color }]}>Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:    { paddingBottom: rh(40) },

  header:       { flexDirection: 'row', alignItems: 'center' },
  backBtn:      { backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  progressBar:  { flex: 1, height: rh(4), backgroundColor: '#E2E8F0', borderRadius: rh(2), overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: rh(2) },
  stepLabel:    { color: '#94A3B8', fontWeight: '600' },

  brandRow:  { flexDirection: 'row', alignItems: 'center' },
  brandMark: { backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  brandName: { fontWeight: '900', color: '#0F172A', letterSpacing: -0.5 },

  roleBadge:      { flexDirection: 'row', alignItems: 'center', gap: rw(10), borderWidth: 1 },
  roleBadgeIcon:  { alignItems: 'center', justifyContent: 'center' },
  roleBadgeTitle: { fontWeight: '700', lineHeight: rh(17) },
  roleBadgeSub:   { color: '#64748B', lineHeight: rh(15) },
  changeRole:     { fontWeight: '700' },

  title:    { fontWeight: '800', color: '#0F172A', letterSpacing: -0.5, marginBottom: rh(8) },
  subtitle: { color: '#64748B', lineHeight: rh(21) },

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

  form:    {},
  nameRow: {},

  strengthRow:  { flexDirection: 'row', alignItems: 'center' },
  strengthBar:  { flex: 1, height: rh(3), borderRadius: rh(2) },
  strengthLabel: { fontWeight: '600', marginLeft: rw(4), minWidth: rw(40) },

  nextCard:      { borderWidth: 1 },
  nextCardTitle: { fontWeight: '700', letterSpacing: 0.3, marginBottom: rh(2) },
  nextRow:       { flexDirection: 'row', alignItems: 'center' },
  nextNum:       { alignItems: 'center', justifyContent: 'center' },
  nextNumText:   { fontWeight: '800', color: '#fff' },
  nextText:      { color: '#475569', flex: 1 },

  terms:     { color: '#94A3B8', lineHeight: rh(18), textAlign: 'center' },
  termsLink: { fontWeight: '600' },

  submitBtn: {
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 5,
    marginTop: rh(4),
  },
  submitBtnText: { fontWeight: '700', color: '#fff' },

  footer:     { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { color: '#94A3B8' },
  footerLink: { fontWeight: '700' },
});
