import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Switch, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Briefcase, DollarSign, MapPin, Languages, Clock, Plus, X, Check } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useUpdateProfessionalProfile } from '@/src/hooks/useServices';
import { professionalProfileSchema, type ProfessionalProfileValues } from '@/src/features/customer/schemas';

function Field({ label, error, ...rest }: { label: string; error?: string } & React.ComponentProps<typeof TextInput>) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={f.wrap}>
      <Text style={f.label}>{label}</Text>
      <TextInput
        style={[f.input, focused && f.inputFocused, error && f.inputError, rest.multiline && f.inputMulti]}
        placeholderTextColor="#94A3B8"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        textAlignVertical={rest.multiline ? 'top' : 'center'}
        {...rest}
      />
      {error ? <Text style={f.error}>{error}</Text> : null}
    </View>
  );
}

const f = StyleSheet.create({
  wrap:         { gap: 5, marginBottom: 14 },
  label:        { fontSize: 13, fontWeight: '600', color: '#334155' },
  input:        { borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#0F172A', backgroundColor: '#F8FAFC' },
  inputFocused: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  inputError:   { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
  inputMulti:   { minHeight: 100, paddingTop: 10 },
  error:        { fontSize: 12, color: '#EF4444', fontWeight: '500' },
});

export default function ProfessionalProfileSetupScreen() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfessionalProfile();
  const [languages, setLanguages] = useState<string[]>(profile?.languages ?? []);
  const [langInput, setLangInput] = useState('');
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit } = useForm<ProfessionalProfileValues>({
    resolver: zodResolver(professionalProfileSchema),
    defaultValues: {
      professional_title:  profile?.professional_title  ?? '',
      bio:                 profile?.bio                 ?? '',
      years_of_experience: profile?.years_of_experience ?? undefined,
      hourly_rate:         profile?.hourly_rate         ?? undefined,
      min_booking_fee:     profile?.min_booking_fee     ?? undefined,
      service_radius:      profile?.service_radius      ?? undefined,
      emergency_available: profile?.emergency_available ?? false,
      business_address:    profile?.business_address    ?? '',
      response_time:       profile?.response_time       ?? '',
      languages:           profile?.languages           ?? [],
      portfolio_website:   profile?.portfolio_website   ?? '',
      linkedin_url:        profile?.linkedin_url        ?? '',
      github_url:          profile?.github_url          ?? '',
    },
  });

  const addLanguage = useCallback(() => {
    const val = langInput.trim();
    if (val && !languages.includes(val)) {
      setLanguages((p) => [...p, val]);
      setLangInput('');
    }
  }, [langInput, languages]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync({
        ...values,
        years_of_experience: values.years_of_experience ?? null,
        hourly_rate:         values.hourly_rate         ?? null,
        min_booking_fee:     values.min_booking_fee     ?? null,
        service_radius:      values.service_radius      ?? null,
        portfolio_website:   values.portfolio_website   || null,
        linkedin_url:        values.linkedin_url        || null,
        github_url:          values.github_url          || null,
        languages,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save profile');
    }
  });

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={s.backBtn}>
          <ArrowLeft size={20} color="#334155" strokeWidth={2} />
        </Pressable>
        <Text style={s.headerTitle}>Professional Profile</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {saved ? (
          <View style={s.savedBanner}>
            <Check size={14} color="#16A34A" strokeWidth={3} />
            <Text style={s.savedText}>Profile saved successfully!</Text>
          </View>
        ) : null}

        {/* Professional Info */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Briefcase size={18} color="#2563EB" strokeWidth={2} />
            <Text style={s.sectionTitle}>Professional Info</Text>
          </View>
          <Controller control={control} name="professional_title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Field label="Professional Title" placeholder="e.g. Master Electrician" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
          )} />
          <Controller control={control} name="bio" render={({ field: { onChange, onBlur, value } }) => (
            <Field label="Bio" placeholder="Tell customers about your expertise..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={4} />
          )} />
          <Controller control={control} name="years_of_experience" render={({ field: { onChange, value } }) => (
            <Field label="Years of Experience" placeholder="10" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
          )} />
        </View>

        {/* Pricing */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <DollarSign size={18} color="#22C55E" strokeWidth={2} />
            <Text style={s.sectionTitle}>Pricing & Service Area</Text>
          </View>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Controller control={control} name="hourly_rate" render={({ field: { onChange, value } }) => (
                <Field label="Hourly Rate ($)" placeholder="75" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
              )} />
            </View>
            <View style={{ flex: 1 }}>
              <Controller control={control} name="min_booking_fee" render={({ field: { onChange, value } }) => (
                <Field label="Min Booking ($)" placeholder="50" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
              )} />
            </View>
          </View>
          <Controller control={control} name="service_radius" render={({ field: { onChange, value } }) => (
            <Field label="Service Radius (km)" placeholder="25" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
          )} />
          <Controller control={control} name="emergency_available" render={({ field: { onChange, value } }) => (
            <Pressable onPress={() => onChange(!value)} style={s.toggleRow}>
              <View style={[s.checkbox, value && s.checkboxActive]}>
                {value ? <View style={s.checkboxInner} /> : null}
              </View>
              <Text style={s.toggleLabel}>Available for emergency callouts</Text>
            </Pressable>
          )} />
        </View>

        {/* Location */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <MapPin size={18} color="#EF4444" strokeWidth={2} />
            <Text style={s.sectionTitle}>Business Location</Text>
          </View>
          <Controller control={control} name="business_address" render={({ field: { onChange, onBlur, value } }) => (
            <Field label="Business Address" placeholder="123 Main St, City" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
          )} />
          <Controller control={control} name="response_time" render={({ field: { onChange, onBlur, value } }) => (
            <Field label="Typical Response Time" placeholder="Within 1 hour" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
          )} />
        </View>

        {/* Languages */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Languages size={18} color="#8B5CF6" strokeWidth={2} />
            <Text style={s.sectionTitle}>Languages</Text>
          </View>
          <View style={s.langRow}>
            <TextInput
              style={s.langInput}
              placeholder="Add a language..."
              placeholderTextColor="#94A3B8"
              value={langInput}
              onChangeText={setLangInput}
              onSubmitEditing={addLanguage}
              returnKeyType="done"
            />
            <Pressable onPress={addLanguage} style={s.langAddBtn}>
              <Plus size={20} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          {languages.length > 0 ? (
            <View style={s.tagWrap}>
              {languages.map((l) => (
                <View key={l} style={s.tag}>
                  <Text style={s.tagText}>{l}</Text>
                  <Pressable onPress={() => setLanguages(languages.filter((x) => x !== l))} hitSlop={8}>
                    <X size={14} color="#2563EB" strokeWidth={2.5} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Online Presence */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Clock size={18} color="#14B8A6" strokeWidth={2} />
            <Text style={s.sectionTitle}>Online Presence</Text>
          </View>
          <Controller control={control} name="portfolio_website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Field label="Portfolio Website" placeholder="https://myportfolio.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" />
          )} />
          <Controller control={control} name="linkedin_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Field label="LinkedIn" placeholder="https://linkedin.com/in/me" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" />
          )} />
          <Controller control={control} name="github_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Field label="GitHub" placeholder="https://github.com/me" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" />
          )} />
        </View>
      </ScrollView>

      <View style={s.bottomBar}>
        <Pressable
          style={[s.saveBtn, updateProfile.isPending && s.saveBtnDisabled]}
          onPress={onSubmit}
          disabled={updateProfile.isPending}
        >
          {updateProfile.isPending
            ? <ActivityIndicator size={18} color="#fff" />
            : <Check size={18} color="#fff" strokeWidth={2.5} />}
          <Text style={s.saveBtnText}>
            {updateProfile.isPending ? 'Saving…' : 'Save Profile'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: '#F8FAFC' },
  header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backBtn:   { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: '#0F172A', textAlign: 'center' },
  scroll:    { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },

  savedBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F0FDF4', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16 },
  savedText:   { fontSize: 13, fontWeight: '600', color: '#16A34A' },

  section:       { marginBottom: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle:  { fontSize: 15, fontWeight: '700', color: '#0F172A' },

  row: { flexDirection: 'row', gap: 12 },

  toggleRow:      { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, marginBottom: 14 },
  checkbox:       { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { borderColor: '#2563EB', backgroundColor: '#2563EB' },
  checkboxInner:  { width: 10, height: 6, borderRadius: 2, backgroundColor: '#fff' },
  toggleLabel:    { fontSize: 14, color: '#334155', fontWeight: '500' },

  langRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  langInput:  { flex: 1, borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#0F172A', backgroundColor: '#F8FAFC' },
  langAddBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  tagWrap:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag:        { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EFF6FF' },
  tagText:    { fontSize: 13, fontWeight: '600', color: '#2563EB' },

  bottomBar:      { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  saveBtn:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, backgroundColor: '#2563EB' },
  saveBtnDisabled:{ opacity: 0.6 },
  saveBtnText:    { fontSize: 15, fontWeight: '700', color: '#fff' },
});
