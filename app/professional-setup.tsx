import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Briefcase, DollarSign, MapPin, Languages, Clock, Plus, X } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useUpdateProfessionalProfile } from '@/src/hooks/useServices';
import { professionalProfileSchema, type ProfessionalProfileValues } from '@/src/features/customer/schemas';

export default function ProfessionalProfileSetupScreen() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfessionalProfile();
  const [languages, setLanguages] = useState<string[]>(profile?.languages ?? []);
  const [langInput, setLangInput] = useState('');
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit } = useForm<ProfessionalProfileValues>({
    resolver: zodResolver(professionalProfileSchema),
    defaultValues: {
      professional_title: profile?.professional_title ?? '',
      bio: profile?.bio ?? '',
      years_of_experience: profile?.years_of_experience ?? undefined,
      hourly_rate: profile?.hourly_rate ?? undefined,
      min_booking_fee: profile?.min_booking_fee ?? undefined,
      service_radius: profile?.service_radius ?? undefined,
      emergency_available: profile?.emergency_available ?? false,
      business_address: profile?.business_address ?? '',
      response_time: profile?.response_time ?? '',
      languages: profile?.languages ?? [],
      portfolio_website: profile?.portfolio_website ?? '',
      linkedin_url: profile?.linkedin_url ?? '',
      github_url: profile?.github_url ?? '',
    },
  });

  const addLanguage = () => {
    if (langInput.trim() && !languages.includes(langInput.trim())) {
      setLanguages([...languages, langInput.trim()]);
      setLangInput('');
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync({
        ...values,
        years_of_experience: values.years_of_experience ?? null,
        hourly_rate: values.hourly_rate ?? null,
        min_booking_fee: values.min_booking_fee ?? null,
        service_radius: values.service_radius ?? null,
        portfolio_website: values.portfolio_website || null,
        linkedin_url: values.linkedin_url || null,
        github_url: values.github_url || null,
        languages,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save profile');
    }
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Professional Profile</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {saved ? (
          <View style={styles.savedBanner}><Text variant="caption" className="text-success-700">Profile saved successfully!</Text></View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.sectionHeader}><Briefcase size={18} color="#2563EB" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Professional Info</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="professional_title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Professional Title" placeholder="e.g. Master Electrician" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="bio" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Bio" placeholder="Tell customers about your expertise..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={4} style={{ minHeight: 100 }} />
            )} />
            <Controller control={control} name="years_of_experience" render={({ field: { onChange, value } }) => (
              <Input label="Years of Experience" placeholder="10" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
            )} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><DollarSign size={18} color="#22C55E" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Pricing & Service Area</Text></View>
          <View style={styles.formGap}>
            <View style={styles.rowGap}>
              <Controller control={control} name="hourly_rate" render={({ field: { onChange, value } }) => (
                <Input label="Hourly Rate ($)" placeholder="75" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
              <Controller control={control} name="min_booking_fee" render={({ field: { onChange, value } }) => (
                <Input label="Min Booking ($)" placeholder="50" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
            </View>
            <Controller control={control} name="service_radius" render={({ field: { onChange, value } }) => (
              <Input label="Service Radius (km)" placeholder="25" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
            )} />
            <Controller control={control} name="emergency_available" render={({ field: { onChange, value } }) => (
              <Pressable onPress={() => onChange(!value)} style={styles.toggleRow}>
                <View style={[styles.checkbox, value && styles.checkboxActive]}>{value ? <View style={styles.checkboxInner} /> : null}</View>
                <Text variant="body" className="text-neutral-700 ml-3">Available for emergency callouts</Text>
              </Pressable>
            )} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><MapPin size={18} color="#EF4444" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Business Location</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="business_address" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Business Address" placeholder="123 Main St, City" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="response_time" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Typical Response Time" placeholder="Within 1 hour" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><Languages size={18} color="#8B5CF6" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Languages</Text></View>
          <View style={styles.inputRow}>
            <Input placeholder="Add a language..." value={langInput} onChangeText={setLangInput} className="flex-1" />
            <Pressable onPress={addLanguage} style={styles.addBtn}><Plus size={20} color="#2563EB" strokeWidth={2} /></Pressable>
          </View>
          <View style={styles.tagWrap}>
            {languages.map((l) => (
              <View key={l} style={styles.tag}>
                <Text variant="caption" weight="medium" className="text-primary-700">{l}</Text>
                <Pressable onPress={() => setLanguages(languages.filter((x) => x !== l))} hitSlop={8}><X size={14} color="#2563EB" strokeWidth={2.5} /></Pressable>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}><Clock size={18} color="#14B8A6" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Online Presence</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="portfolio_website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Portfolio Website" placeholder="https://myportfolio.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="linkedin_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="LinkedIn" placeholder="https://linkedin.com/in/me" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="github_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="GitHub" placeholder="https://github.com/me" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button variant="primary" size="lg" className="flex-1" loading={updateProfile.isPending} onPress={onSubmit}>
          <Text variant="label" weight="semiBold" className="text-white">Save Profile</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  formGap: { gap: 16 },
  rowGap: { flexDirection: 'row', gap: 12 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: '#2563EB', backgroundColor: '#2563EB' },
  checkboxInner: { width: 10, height: 6, borderRadius: 2, backgroundColor: '#fff' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EFF6FF' },
  savedBanner: { padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16 },
  bottomBar: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
});
