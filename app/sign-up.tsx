import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, Check, AlertCircle, CheckCircle2,
  Briefcase, Users, ShoppingBag, Wrench,
} from 'lucide-react-native';
import { signUpSchema, type SignUpValues } from '@/src/features/auth/schemas';
import { getAuthErrorMessage } from '@/src/features/auth/errors';
import { useAuthStore } from '@/src/store/authStore';
import { useState } from 'react';

type SignUpRole = SignUpValues['role'];

const roleOptions: { id: SignUpRole; icon: typeof Briefcase; label: string; color: string }[] = [
  { id: 'job_seeker', icon: Briefcase, label: 'Job Seeker', color: '#2563EB' },
  { id: 'employer', icon: Users, label: 'Employer', color: '#14B8A6' },
  { id: 'customer', icon: ShoppingBag, label: 'Customer', color: '#F59E0B' },
  { id: 'professional', icon: Wrench, label: 'Professional', color: '#22C55E' },
];

export default function SignUpScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const signUp = useAuthStore((s) => s.signUp);
  const isLoading = useAuthStore((s) => s.isLoading);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const validRoles: SignUpRole[] = ['job_seeker', 'employer', 'customer', 'professional'];
  const initialRole = params.role && validRoles.includes(params.role as SignUpRole)
    ? (params.role as SignUpRole)
    : 'job_seeker';

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: initialRole,
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: SignUpValues) => {
    setSubmitError(null);
    try {
      await signUp({
        email: values.email,
        password: values.password,
        firstName: values.firstName,
        lastName: values.lastName,
        phone: values.phone || undefined,
        role: values.role,
      });
      setSuccess(true);
      setTimeout(() => router.replace('/verify-email'), 800);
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
            Create your account
          </Text>
          <Text variant="body" className="text-neutral-500 mt-2">
            Join JACOM CONNECT and start your journey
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
              <Text variant="caption" className="text-success-700 ml-2 flex-1">Account created! Check your email to verify.</Text>
            </View>
          ) : null}

          {/* Role selection */}
          <Text variant="label" weight="medium" className="text-neutral-700 mt-6 mb-2">
            I am a...
          </Text>
          <View style={styles.roleGrid}>
            {roleOptions.map((opt) => {
              const isSelected = selectedRole === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setValue('role', opt.id, { shouldValidate: true })}
                  style={[
                    styles.roleChip,
                    isSelected && { borderColor: opt.color, backgroundColor: opt.color + '10' },
                  ]}
                >
                  <opt.icon size={20} color={opt.color} strokeWidth={2} />
                  <Text
                    variant="caption"
                    weight="medium"
                    className={isSelected ? 'text-neutral-900' : 'text-neutral-600'}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {errors.role ? (
            <Text variant="caption" className="text-danger-500 mt-1">{errors.role.message}</Text>
          ) : null}

          <View style={styles.form}>
            <View style={styles.nameRow}>
              <Controller
                control={control}
                name="firstName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="First name"
                    placeholder="John"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.firstName?.message}
                    editable={!isLoading}
                    className="flex-1"
                  />
                )}
              />
              <Controller
                control={control}
                name="lastName"
                render={({ field: { onChange, onBlur, value } }) => (
                  <Input
                    label="Last name"
                    placeholder="Doe"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={errors.lastName?.message}
                    editable={!isLoading}
                    className="flex-1"
                  />
                )}
              />
            </View>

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
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Phone (optional)"
                  placeholder="+1 555-0100"
                  keyboardType="phone-pad"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.phone?.message}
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
                  placeholder="Create a strong password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  editable={!isLoading}
                />
              )}
            />

            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Confirm password"
                  placeholder="Re-enter your password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                  editable={!isLoading}
                />
              )}
            />

            <View style={styles.benefits}>
              {['Free to join', 'Verified profiles', 'Smart job matching'].map((b) => (
                <View key={b} style={styles.benefitRow}>
                  <View style={styles.checkCircle}>
                    <Check size={14} color="#22C55E" strokeWidth={3} />
                  </View>
                  <Text variant="label" className="text-neutral-700">{b}</Text>
                </View>
              ))}
            </View>

            <Button
              variant="primary"
              size="lg"
              className="w-full mt-2"
              loading={isLoading}
              disabled={isLoading}
              onPress={handleSubmit(onSubmit)}
            >
              Create Account
            </Button>
          </View>

          <View style={styles.footer}>
            <Text variant="body" className="text-neutral-500">
              Already have an account?{' '}
            </Text>
            <Link href="/sign-in" asChild>
              <Text variant="body" weight="semiBold" className="text-primary-600">
                Sign in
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
  content: { flex: 1, paddingHorizontal: 28, paddingTop: 16, paddingBottom: 20 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  successBanner: { flexDirection: 'row', alignItems: 'center', marginTop: 20, padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0' },
  roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  form: { marginTop: 20, gap: 16 },
  nameRow: { flexDirection: 'row', gap: 12 },
  benefits: { marginTop: 8, gap: 10 },
  benefitRow: { flexDirection: 'row', alignItems: 'center' },
  checkCircle: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28, paddingBottom: 16 },
});
