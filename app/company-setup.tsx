import { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Alert, Pressable, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import {
  ArrowLeft, Building2, Globe, MapPin, Target, Eye,
  Camera, ImageIcon, CheckCircle2,
} from 'lucide-react-native';
import {
  useMyCompany, useCreateCompany, useUpdateCompany,
  useUploadCompanyLogo, useUploadCompanyCover,
} from '@/src/hooks/useEmployer';
import { companyProfileSchema, type CompanyProfileValues } from '@/src/features/employer/schemas';
import { rw, rh, hp } from '@/src/utils/responsive';

export default function CompanySetupScreen() {
  const insets = useSafeAreaInsets();
  const { data: company, isLoading } = useMyCompany();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const uploadLogo    = useUploadCompanyLogo();
  const uploadCover   = useUploadCompanyCover();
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

  const pickLogo = async () => {
    if (!company) { Alert.alert('Save First', 'Please save your company profile before uploading a logo.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      await uploadLogo.mutateAsync({ companyId: company.id, uri: asset.uri, fileName: asset.uri.split('/').pop() ?? 'logo.jpg', mimeType: asset.mimeType ?? 'image/jpeg' });
    } catch (e) {
      Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Failed to upload logo');
    }
  };

  const pickCover = async () => {
    if (!company) { Alert.alert('Save First', 'Please save your company profile before uploading a cover photo.'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [16, 9], quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      await uploadCover.mutateAsync({ companyId: company.id, uri: asset.uri, fileName: asset.uri.split('/').pop() ?? 'cover.jpg', mimeType: asset.mimeType ?? 'image/jpeg' });
    } catch (e) {
      Alert.alert('Upload Failed', e instanceof Error ? e.message : 'Failed to upload cover photo');
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      const payload = {
        ...values,
        employee_count: values.employee_count ?? null,
        founded_year:   values.founded_year ?? null,
        website:        values.website || null,
        email:          values.email || null,
        twitter_url:    values.twitter_url || null,
        linkedin_url:   values.linkedin_url || null,
        facebook_url:   values.facebook_url || null,
        instagram_url:  values.instagram_url || null,
      };
      if (isEditing && company) { await updateCompany.mutateAsync({ id: company.id, ...payload }); }
      else                      { await createCompany.mutateAsync(payload); }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save company');
    }
  });

  const logoUri  = company?.logo_url ?? null;
  const coverUri = company?.cover_photo_url ?? null;
  const isBusy   = createCompany.isPending || updateCompany.isPending || uploadLogo.isPending || uploadCover.isPending;

  const gradientHeader = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
        <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
      </Pressable>
      <Text style={styles.headerTitle}>
        {isLoading ? 'Company Setup' : isEditing ? 'Edit Company' : 'Create Company'}
      </Text>
    </LinearGradient>
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        {gradientHeader}
        <View style={styles.centered}>
          <Text variant="body" style={styles.mutedText}>Loading...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {gradientHeader}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Success banner */}
        {saved ? (
          <View style={styles.savedBanner}>
            <CheckCircle2 size={rw(16)} color="#15803D" strokeWidth={2} />
            <Text variant="caption" style={[styles.savedText, { marginLeft: rw(8) }]}>Company profile saved successfully!</Text>
          </View>
        ) : null}

        {/* Cover Photo */}
        <Pressable onPress={pickCover} style={styles.coverContainer}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={styles.coverPlaceholder}>
              <ImageIcon size={rw(32)} color="#94A3B8" strokeWidth={1.5} />
              <Text variant="caption" style={[styles.coverHint, { marginTop: rh(8) }]}>Tap to add cover photo</Text>
            </View>
          )}
          <View style={styles.coverEditBadge}>
            <Camera size={rw(14)} color="#fff" strokeWidth={2} />
          </View>
          {uploadCover.isPending ? (
            <View style={styles.uploadingOverlay}>
              <Text variant="caption" style={styles.uploadingText}>Uploading...</Text>
            </View>
          ) : null}
        </Pressable>

        {/* Logo */}
        <View style={styles.logoRow}>
          <Pressable onPress={pickLogo} style={styles.logoContainer}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logoImage} resizeMode="cover" />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Building2 size={rw(28)} color="#94A3B8" strokeWidth={1.5} />
              </View>
            )}
            <View style={styles.logoCameraBadge}>
              <Camera size={rw(12)} color="#fff" strokeWidth={2} />
            </View>
            {uploadLogo.isPending ? (
              <View style={styles.logoUploadingOverlay}>
                <Text variant="caption" style={styles.uploadingText}>...</Text>
              </View>
            ) : null}
          </Pressable>
          <View style={styles.logoHintBox}>
            <Text variant="label" weight="semiBold" style={styles.logoHintTitle}>Company Logo</Text>
            <Text variant="caption" style={[styles.mutedText, { marginTop: rh(4) }]}>Tap the circle to upload{'\n'}Recommended: 400×400px</Text>
          </View>
        </View>

        {/* ── Basic Info ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Building2 size={rw(16)} color="#2563EB" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Basic Information</Text>
          </View>
          <Controller control={control} name="name" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Company Name *" placeholder="e.g. TechFlow Solutions" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
          )} />
          <Controller control={control} name="industry" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Industry" placeholder="e.g. Technology" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={{ marginTop: rh(16) }} />
          )} />
          <View style={[styles.rowGap, { marginTop: rh(16) }]}>
            <Controller control={control} name="employee_count" render={({ field: { onChange, value } }) => (
              <Input label="Company Size" placeholder="50" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" style={styles.flex1} />
            )} />
            <Controller control={control} name="founded_year" render={({ field: { onChange, value } }) => (
              <Input label="Founded Year" placeholder="2015" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" style={[styles.flex1, { marginLeft: rw(12) }]} />
            )} />
          </View>
          <Controller control={control} name="description" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Company Description" placeholder="Tell us about your company..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={4} style={[styles.textArea, { marginTop: rh(16) }]} />
          )} />
        </View>

        {/* ── Mission & Vision ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Target size={rw(16)} color="#14B8A6" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Mission & Vision</Text>
          </View>
          <Controller control={control} name="mission" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Mission" placeholder="Your company mission..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={styles.textAreaSm} />
          )} />
          <Controller control={control} name="vision" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Vision" placeholder="Your company vision..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline numberOfLines={3} style={[styles.textAreaSm, { marginTop: rh(16) }]} />
          )} />
        </View>

        {/* ── Contact & Website ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Globe size={rw(16)} color="#F59E0B" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Contact & Website</Text>
          </View>
          <Controller control={control} name="email" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Company Email" placeholder="contact@company.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="email-address" />
          )} />
          <Controller control={control} name="phone" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Phone" placeholder="+1 234 567 890" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" style={{ marginTop: rh(16) }} />
          )} />
          <Controller control={control} name="website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Website" placeholder="https://company.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" style={{ marginTop: rh(16) }} />
          )} />
        </View>

        {/* ── Address ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <MapPin size={rw(16)} color="#EF4444" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Address</Text>
          </View>
          <Controller control={control} name="country" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Country" placeholder="e.g. United States" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
          )} />
          <View style={[styles.rowGap, { marginTop: rh(16) }]}>
            <Controller control={control} name="province" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Province / State" placeholder="California" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={styles.flex1} />
            )} />
            <Controller control={control} name="district" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="District / City" placeholder="SF" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={[styles.flex1, { marginLeft: rw(12) }]} />
            )} />
          </View>
          <Controller control={control} name="sector" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Sector" placeholder="Sector / Neighborhood" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={{ marginTop: rh(16) }} />
          )} />
          <Controller control={control} name="address" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Street Address" placeholder="123 Main St" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={{ marginTop: rh(16) }} />
          )} />
        </View>

        {/* ── Social Media ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Eye size={rw(16)} color="#8B5CF6" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Social Media</Text>
          </View>
          <Controller control={control} name="linkedin_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="LinkedIn" placeholder="https://linkedin.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" />
          )} />
          <Controller control={control} name="twitter_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Twitter / X" placeholder="https://twitter.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" style={{ marginTop: rh(16) }} />
          )} />
          <Controller control={control} name="facebook_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Facebook" placeholder="https://facebook.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" style={{ marginTop: rh(16) }} />
          )} />
          <Controller control={control} name="instagram_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Instagram" placeholder="https://instagram.com/company" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" keyboardType="url" style={{ marginTop: rh(16) }} />
          )} />
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + rh(12) }]}>
        <Pressable onPress={onSubmit} disabled={isBusy} style={[styles.submitBtn, isBusy && styles.submitBtnDisabled]}>
          <LinearGradient
            colors={['#1D4ED8', '#2563EB']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.submitBtnGradient}
          >
            <Text variant="label" weight="semiBold" style={styles.btnText}>
              {isBusy ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Company'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:            { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:               { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerBack:           {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  headerTitle:          { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },

  centered:             { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll:               { paddingBottom: rh(120) },
  mutedText:            { color: '#94A3B8' },

  savedBanner:          { flexDirection: 'row', alignItems: 'center', padding: rh(12), borderRadius: rw(12), backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', marginBottom: rh(16), marginTop: rh(12) },
  savedText:            { color: '#15803D' },

  // ── Cover ──
  coverContainer:       { height: rh(160), borderRadius: rw(16), overflow: 'hidden', backgroundColor: '#F1F5F9' },
  coverImage:           { width: '100%', height: '100%' },
  coverPlaceholder:     { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverHint:            { color: '#94A3B8' },
  coverEditBadge:       { position: 'absolute', bottom: rh(10), right: rw(10), width: rw(32), height: rw(32), borderRadius: rw(16), backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  uploadingOverlay:     { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  uploadingText:        { color: '#fff' },

  // ── Logo ──
  logoRow:              { flexDirection: 'row', alignItems: 'center', marginTop: rh(-28), marginBottom: rh(8), paddingHorizontal: rw(4) },
  logoContainer:        { width: rw(72), height: rw(72), borderRadius: rw(20), overflow: 'hidden', borderWidth: 3, borderColor: '#fff', backgroundColor: '#F1F5F9' },
  logoImage:            { width: '100%', height: '100%' },
  logoPlaceholder:      { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF' },
  logoCameraBadge:      { position: 'absolute', bottom: 0, right: 0, width: rw(22), height: rw(22), borderRadius: rw(11), backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  logoUploadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', borderRadius: rw(20) },
  logoHintBox:          { flex: 1, marginLeft: rw(12) },
  logoHintTitle:        { color: '#0F172A' },

  // ── Sections ──
  section:              { marginTop: rh(24) },
  sectionHeader:        { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionAccent:        { width: rw(4), height: rw(18), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:         { color: '#0F172A' },
  rowGap:               { flexDirection: 'row' },
  flex1:                { flex: 1 },
  textArea:             { minHeight: rh(100) },
  textAreaSm:           { minHeight: rh(80) },

  // ── Bottom ──
  bottomBar:            { paddingHorizontal: hp(), paddingTop: rh(12), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  submitBtn:            { borderRadius: rw(14), overflow: 'hidden' },
  submitBtnDisabled:    { opacity: 0.6 },
  submitBtnGradient:    { alignItems: 'center', justifyContent: 'center', paddingVertical: rh(16) },
  btnText:              { color: '#fff' },
});
