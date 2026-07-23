import { View, StyleSheet, ScrollView } from 'react-native';
import { Link } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';
import { useState } from 'react';

export default function ForgotPasswordScreen() {
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const isLoading = useAuthStore((s) => s.isLoading);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>({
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
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Link href="/sign-in" asChild>
            <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
          </Link>
        </View>

        <View style={styles.content}>
          <Text variant="h2" weight="bold" className="text-neutral-900">
            Reset password
          </Text>
          <Text variant="body" className="text-neutral-500 mt-2">
            Enter your email and we'll send you a link to reset your password
          </Text>

          {submitError ? (
            <View style={styles.errorBanner}>
              <AlertCircle size={18} color="#EF4444" strokeWidth={2} />
              <Text variant="caption" className="text-danger-600 ml-2 flex-1">{submitError}</Text>
            </View>
          ) : null}

          {emailSent ? (
            <View style={styles.successBanner}>
              <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
              <Text variant="caption" className="text-success-700 ml-2 flex-1">
                Check your inbox. If an account exists for that email, a reset link is on its way.
              </Text>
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
            <Button
              variant="primary"
              size="lg"
              className="w-full mt-2"
              loading={isLoading}
              disabled={isLoading}
              onPress={handleSubmit(onSubmit)}
            >
              Send Reset Link
            </Button>
          </View>

          <View style={styles.footer}>
            <Link href="/sign-in" asChild>
              <Text variant="label" className="text-primary-600">
                Back to sign in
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
  form: { marginTop: 32, gap: 16 },
  footer: { alignItems: 'center', marginTop: 28, paddingBottom: 16 },
});
