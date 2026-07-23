import { View, StyleSheet, ScrollView } from 'react-native';
import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Mail, AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { signInSchema, type SignInValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';
import { useState } from 'react';

export default function SignInScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const isLoading = useAuthStore((s) => s.isLoading);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: SignInValues) => {
    setSubmitError(null);
    try {
      await signIn(values.email, values.password);
      setSuccess(true);
      setTimeout(() => router.replace('/(tabs)'), 800);
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Link href="/welcome" asChild>
            <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
          </Link>
        </View>

        <View style={styles.content}>
          <Text variant="h2" weight="bold" className="text-neutral-900">
            Welcome back
          </Text>
          <Text variant="body" className="text-neutral-500 mt-2">
            Sign in to your account to continue
          </Text>

          {submitError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={18} color="#EF4444" strokeWidth={2} />
              <Text variant="caption" className="text-danger-600 ml-2 flex-1">{submitError}</Text>
            </View>
          ) : null}

          {success ? (
            <View style={styles.successBanner}>
              <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
              <Text variant="caption" className="text-success-700 ml-2">Signed in successfully</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email"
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
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Password"
                  placeholder="Enter your password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  editable={!isLoading}
                />
              )}
            />

            <View style={styles.forgotRow}>
              <Link href="/forgot-password" asChild>
                <Text variant="label" className="text-primary-600">
                  Forgot password?
                </Text>
              </Link>
            </View>

            <Button
              variant="primary"
              size="lg"
              className="w-full mt-2"
              loading={isLoading}
              disabled={isLoading}
              onPress={handleSubmit(onSubmit)}
            >
              Sign In
            </Button>
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text variant="caption" className="text-neutral-400 px-4">or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialRow}>
            <Button variant="outline" className="flex-1" disabled={isLoading} onPress={() => { setSubmitError('Email link sign-in is not available yet. Please use password sign-in.'); }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Mail size={18} color="#475569" strokeWidth={2} />
                <Text variant="label" weight="medium" className="text-neutral-700 ml-2">Email Link</Text>
              </View>
            </Button>
          </View>

          <View style={styles.footer}>
            <Text variant="body" className="text-neutral-500">
              Don't have an account?{' '}
            </Text>
            <Link href="/onboarding" asChild>
              <Text variant="body" weight="semiBold" className="text-primary-600">
                Sign up
              </Text>
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 16 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  successBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0' },
  form: { marginTop: 24, gap: 16 },
  forgotRow: { alignItems: 'flex-end', marginTop: 4 },
  divider: { flexDirection: 'row', alignItems: 'center', marginTop: 32, marginBottom: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  socialRow: { flexDirection: 'row', gap: 12 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 32, paddingBottom: 16 },
});
