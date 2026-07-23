import { View, StyleSheet } from 'react-native';
import { Link, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MailCheck, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useState } from 'react';

export default function VerifyEmailScreen() {
  const resendVerification = useAuthStore((s) => s.resendVerification);
  const isLoading = useAuthStore((s) => s.isLoading);
  const [email, setEmail] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleResend = async () => {
    if (!email) return;
    setSubmitError(null);
    try {
      await resendVerification(email);
      setSent(true);
    } catch (error) {
      setSubmitError(getAuthErrorMessage(error));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Link href="/sign-in" asChild>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Link>
      </View>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <MailCheck size={48} color="#2563EB" strokeWidth={1.5} />
        </View>

        <Text variant="h2" weight="bold" className="text-neutral-900 text-center mt-6">
          Verify your email
        </Text>
        <Text variant="body" className="text-neutral-500 text-center mt-3">
          We've sent a verification link to your email address. Click the link to activate your account.
        </Text>

        {submitError ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color="#EF4444" strokeWidth={2} />
            <Text variant="caption" className="text-danger-600 ml-2 flex-1">{submitError}</Text>
          </View>
        ) : null}

        {sent ? (
          <View style={styles.successBanner}>
            <CheckCircle2 size={18} color="#22C55E" strokeWidth={2} />
            <Text variant="caption" className="text-success-700 ml-2 flex-1">
              Verification email sent! Check your inbox.
            </Text>
          </View>
        ) : null}

        <View style={styles.form}>
          <Input
            label="Email"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!isLoading}
          />
          <Button
            variant="outline"
            className="w-full"
            loading={isLoading}
            disabled={isLoading || !email}
            onPress={handleResend}
          >
            Resend Verification Email
          </Button>
        </View>

        <View style={styles.actions}>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onPress={() => router.replace('/sign-in')}
          >
            I've Verified — Sign In
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 24, alignItems: 'center' },
  iconCircle: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA', width: '100%' },
  successBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', width: '100%' },
  form: { marginTop: 32, gap: 16, width: '100%' },
  actions: { marginTop: 12, width: '100%', paddingBottom: 16 },
});
