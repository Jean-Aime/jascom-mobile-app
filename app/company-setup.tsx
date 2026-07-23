import { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Building2, Globe, MapPin, Target, Eye } from 'lucide-react-native';
import { useMyCompany, useCreateCompany, useUpdateCompany } from '@/src/hooks/useEmployer';
import { companyProfileSchema, type CompanyProfileValues } from '@/src/features/employer/schemas';

export default function CompanySetupScreen() {
  const { data: company, isLoading } = useMyCompany();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const [saved, setSaved] = useState(false);

  const isEditing = !!company;

  const { control, handleSubmit } = useForm<CompanyProfileValues>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: {
      name: company?.name ?? '',
      industry: company?.industry ?? '',
      employee_count: company?.employee_count ?? undefined,
      founded_year: company?.founded_year ?? undefined,
      description: company?.description ?? '',
      mission: company?.mission ?? '',
      vision: company?.vision ?? '',
      website: company?.website ?? '',
      email: company?.email ?? '',
      phone: company?.phone ?? '',
      country: company?.country ?? '',
      province: company?.province ?? '',
      district: company?.district ?? '',
      sector: company?.sector ?? '',
      address: company?.address ?? '',
      twitter_url: company?.twitter_url ?? '',
      linkedin_url: company?.linkedin_url ?? '',
      facebook_url: company?.facebook_url ?? '',
      instagram_url: company?.instagram_url ?? '',
    },
    values: company ? {
      name: company.name,
      industry: company.industry ?? '',
      employee_count: company.employee_count ?? undefined,
      founded_year: company.founded_year ?? undefined,
      description: company.description ?? '',
      mission: company.mission ?? '',
      vision: company.vision ?? '',
      website: company.website ?? '',
      email: company.email ?? '',
      phone: company.phone ?? '',
      country: company.country ?? '',
      province: company.province ?? '',
      district: company.district ?? '',
      sector: company.sector ?? '',
      address: company.address ?? '',
      twitter_url: company.twitter_url ?? '',
      linkedin_url: company.linkedin_url ?? '',
      facebook_url: company.facebook_url ?? '',
      instagram_url: company.instagram_url ?? '',
    } : undefined,
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload = {
        ...values,
        employee_count: values.employee_count ?? null,
        founded_year: values.founded_year ?? null,
        website: values.website || null,
        email: values.email || null,
        twitter_url: values.twitter_url || null,
        linkedin_url: values.linkedin_url || null,
        facebook_url: values.facebook_url || null,
        instagram_url: values.instagram_url || null,
      };

      if (isEditing && company) {
        await updateCompany.mutateAsync({ id: company.id, ...payload });
      } else {
        await createCompany.mutateAsync(payload);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save company');
    }
  });

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
          <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Company Setup</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="body" className="text-neutral-400">Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">{isEditing ? 'Edit Company' : 'Create Company'}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {saved ? (
          <View style={styles.savedBanner}>
            <Text variant="caption" className="text-success-700">Company profile saved successfully!</Text>
          </View>
        ) : null}

        {/* Basic Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Building2 size={18} color="#2563EB" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Basic Information</Text>
          </View>
          <View style={styles.formGap}>
            <Controller control={control} name="name" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Company Name" placeholder="e.g. TechFlow Solutions" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="industry" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Industry" placeholder="e.g. Technology" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <View style={styles.rowGap}>
              <Controller control={control} name="employee_count" render={({ field: { onChange, value } }) => (
                <Input label="Company Size" placeholder="50" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
              <Controller control={control} name="founded_year" render={({ field: { onChange, value } }) => (
                <Input label="Founded Year" placeholder="2015" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
            </View>
            <Controller control={control} name="description" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Company Description" placeholder="Tell us about your company..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={4} style={{ minHeight: 100 }} />
            )} />
          </View>
        </View>

        {/* Mission & Vision */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Target size={18} color="#14B8A6" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Mission & Vision</Text>
          </View>
          <View style={styles.formGap}>
            <Controller control={control} name="mission" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Mission" placeholder="Your company mission..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={{ minHeight: 80 }} />
            )} />
            <Controller control={control} name="vision" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Vision" placeholder="Your company vision..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={{ minHeight: 80 }} />
            )} />
          </View>
        </View>

        {/* Contact */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Globe size={18} color="#F59E0B" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Contact & Website</Text>
          </View>
          <View style={styles.formGap}>
            <Controller control={control} name="email" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Company Email" placeholder="contact@company.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="phone" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Phone" placeholder="+1 234 567 890" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Website" placeholder="https://company.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
          </View>
        </View>

        {/* Address */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MapPin size={18} color="#EF4444" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Address</Text>
          </View>
          <View style={styles.formGap}>
            <Controller control={control} name="country" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Country" placeholder="e.g. United States" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <View style={styles.rowGap}>
              <Controller control={control} name="province" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Province / State" placeholder="California" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} className="flex-1" />
              )} />
              <Controller control={control} name="district" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="District / City" placeholder="SF" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} className="flex-1" />
              )} />
            </View>
            <Controller control={control} name="sector" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Sector" placeholder="Sector / Neighborhood" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="address" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Street Address" placeholder="123 Main St" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
          </View>
        </View>

        {/* Social Media */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Eye size={18} color="#8B5CF6" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900">Social Media</Text>
          </View>
          <View style={styles.formGap}>
            <Controller control={control} name="linkedin_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="LinkedIn" placeholder="https://linkedin.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="twitter_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Twitter / X" placeholder="https://twitter.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="facebook_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Facebook" placeholder="https://facebook.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
            <Controller control={control} name="instagram_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Instagram" placeholder="https://instagram.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
            )} />
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button variant="primary" size="lg" className="flex-1" loading={createCompany.isPending || updateCompany.isPending} onPress={onSubmit}>
          <Text variant="label" weight="semiBold" className="text-white">{isEditing ? 'Save Changes' : 'Create Company'}</Text>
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
  savedBanner: { padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16 },
  bottomBar: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
});
