import { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, CheckCircle2, KeyRound, ArrowRight } from 'lucide-react-native';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';

export default function ForgotPasswordScreen() {
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const isLoading     = useAuthStore((s) => s.isLoading);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailSent, setEmailSent]     = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setSubmitError(null);
    try {
      await resetPassword(values.email);
      setEmailSent(true);
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color="#334155" strokeWidth={2} />
          </Pressable>
        </View>

        {/* Icon */}
        <View style={styles.iconWrap}>
          <KeyRound size={36} color="#2563EB" strokeWidth={1.5} />
        </View>

        <Text style={styles.title}>Forgot password?</Text>
        <Text style={styles.subtitle}>
          No worries — enter your email and we'll send you a reset link.
        </Text>

        {/* Alerts */}
        {submitError ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color="#EF4444" strokeWidth={2} />
            <Text style={styles.alertText}>{submitError}</Text>
          </View>
        ) : null}

        {emailSent ? (
          <View style={styles.successCard}>
            <View style={styles.successIconWrap}>
              <CheckCircle2 size={28} color="#16A34A" strokeWidth={2} />
            </View>
            <Text style={styles.successTitle}>Check your inbox</Text>
            <Text style={styles.successText}>
              If an account exists for that email, a password reset link is on its way. Check your spam folder too.
            </Text>
            <Pressable
              style={styles.backToSignIn}
              onPress={() => router.replace('/sign-in')}
              accessibilityRole="button"
            >
              <Text style={styles.backToSignInText}>Back to Sign In →</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email address"
                  placeholder="you@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  editable={!isLoading}
                />
              )}
            />

            <Pressable
              style={[styles.submitBtn, isLoading && { opacity: 0.7 }]}
              onPress={handleSubmit(onSubmit)}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Send reset link"
            >
              <Text style={styles.submitBtnText}>
                {isLoading ? 'Sending…' : 'Send Reset Link'}
              </Text>
              {!isLoading ? <ArrowRight size={18} color="#fff" strokeWidth={2.5} /> : null}
            </Pressable>
          </View>
        )}

        {/* Footer */}
        <Pressable
          style={styles.footer}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back to sign in"
        >
          <Text style={styles.footerText}>← Back to Sign In</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  scroll:    { paddingHorizontal: 28, paddingBottom: 40 },

  header: { paddingTop: 8, paddingBottom: 20 },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center',
  },

  iconWrap: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1, borderColor: '#BFDBFE',
    shadowColor: '#2563EB', shadowOpacity: 0.1, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },

  title:    { fontSize: 28, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5, marginBottom: 8 },
  subtitle: { fontSize: 15, color: '#64748B', lineHeight: 22, marginBottom: 28 },

  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    padding: 12, borderRadius: 12, marginBottom: 16,
    backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA',
  },
  alertText: { flex: 1, fontSize: 13, color: '#374151' },

  successCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 24,
    alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 }, elevation: 3,
    marginBottom: 24,
  },
  successIconWrap: {
    width: 60, height: 60, borderRadius: 18,
    backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 8 },
  successText:  { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 21, marginBottom: 20 },
  backToSignIn: {
    backgroundColor: '#2563EB', borderRadius: 12,
    paddingVertical: 12, paddingHorizontal: 24,
  },
  backToSignInText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  form: { gap: 14, marginBottom: 24 },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#2563EB', borderRadius: 14, paddingVertical: 15,
    shadowColor: '#2563EB', shadowOpacity: 0.25, shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  footer:     { alignItems: 'center', paddingVertical: 8 },
  footerText: { fontSize: 14, color: '#64748B', fontWeight: '500' },
});
