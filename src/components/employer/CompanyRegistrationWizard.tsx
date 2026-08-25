import { useState, useCallback, useMemo } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Text } from '@/src/components/ui/Text';
import {
  ArrowLeft, ArrowRight, CheckCircle2, Loader2,
  Building2, Target, Globe, Camera, Share2,
} from 'lucide-react-native';

import { CompanyStepBasics } from './CompanyStepBasics';
import { CompanyStepMission } from './CompanyStepMission';
import { CompanyStepContact } from './CompanyStepContact';
import { CompanyStepBranding } from './CompanyStepBranding';
import { CompanyStepSocial } from './CompanyStepSocial';
import {
  companyProfileSchema,
  type CompanyProfileValues,
} from '@/src/features/employer/schemas';
import {
  useMyCompany, useCreateCompany, useUpdateCompany,
  useUploadCompanyLogo, useUploadCompanyCover,
} from '@/src/hooks/useEmployer';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
import { rw, rh, hp, rf } from '@/src/utils/responsive';

// ── Step config ──

interface StepConfig {
  key: string;
  title: string;
  subtitle: string;
  icon: typeof Building2;
  color: string;
  bgColor: string;
}

const STEPS: StepConfig[] = [
  { key: 'basics',   title: 'Company',    subtitle: 'Basic info',     icon: Building2, color: colors.primary, bgColor: colors.primaryLight },
  { key: 'mission',  title: 'Purpose',    subtitle: 'Mission & vision', icon: Target,   color: colors.info, bgColor: colors.infoLight },
  { key: 'contact',  title: 'Contact',    subtitle: 'Reach & location', icon: Globe,    color: colors.warning, bgColor: colors.warningLight },
  { key: 'branding', title: 'Branding',   subtitle: 'Logo & cover',    icon: Camera,   color: colors.accent, bgColor: colors.accentLight },
  { key: 'social',   title: 'Socials',    subtitle: 'Online presence', icon: Share2,   color: '#EC4899', bgColor: '#FDF2F8' },
];

// ── Wizard Props ──

interface Props {
  mode: 'create' | 'edit';
}

export function CompanyRegistrationWizard({ mode }: Props) {
  const insets = useSafeAreaInsets();
  const { data: company, isLoading: companyLoading } = useMyCompany();
  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const uploadLogo    = useUploadCompanyLogo();
  const uploadCover   = useUploadCompanyCover();

  const [step, setStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const isEditing = mode === 'edit' && !!company;

  const { control, handleSubmit, trigger, formState: { errors } } = useForm<CompanyProfileValues>({
    resolver: zodResolver(companyProfileSchema),
    mode: 'onBlur',
    defaultValues: {
      name:          company?.name ?? '',
      industry:      company?.industry ?? '',
      employee_count: company?.employee_count ?? undefined,
      founded_year:  company?.founded_year ?? undefined,
      description:   company?.description ?? '',
      mission:       company?.mission ?? '',
      vision:        company?.vision ?? '',
      email:         company?.email ?? '',
      phone:         company?.phone ?? '',
      website:       company?.website ?? '',
      country:       company?.country ?? '',
      province:      company?.province ?? '',
      district:      company?.district ?? '',
      sector:        company?.sector ?? '',
      address:       company?.address ?? '',
      linkedin_url:  company?.linkedin_url ?? '',
      twitter_url:   company?.twitter_url ?? '',
      facebook_url:  company?.facebook_url ?? '',
      instagram_url: company?.instagram_url ?? '',
    },
    values: company ? {
      name:          company.name ?? '',
      industry:      company.industry ?? '',
      employee_count: company.employee_count ?? undefined,
      founded_year:  company.founded_year ?? undefined,
      description:   company.description ?? '',
      mission:       company.mission ?? '',
      vision:        company.vision ?? '',
      email:         company.email ?? '',
      phone:         company.phone ?? '',
      website:       company.website ?? '',
      country:       company.country ?? '',
      province:      company.province ?? '',
      district:      company.district ?? '',
      sector:        company.sector ?? '',
      address:       company.address ?? '',
      linkedin_url:  company.linkedin_url ?? '',
      twitter_url:   company.twitter_url ?? '',
      facebook_url:  company.facebook_url ?? '',
      instagram_url: company.instagram_url ?? '',
    } : undefined,
  });

  // Fields to validate per step
  const stepFields: Record<string, (keyof CompanyProfileValues)[]> = useMemo(() => ({
    basics:  ['name'],
    mission: [],
    contact: [],
    branding: [],
    social:   [],
  }), []);

  const currentStep = STEPS[step];
  const isFirst = step === 0;
  const isLast  = step === STEPS.length - 1;
  const isBusy  = createCompany.isPending || updateCompany.isPending;
  const progress = Math.round(((step + 1) / STEPS.length) * 100);

  // ── Step navigation ──

  const goNext = useCallback(async () => {
    const fields = stepFields[currentStep.key];
    if (fields.length > 0) {
      const valid = await trigger(fields);
      if (!valid) return;
    }
    if (isLast) {
      handleSubmit(onSubmit)();
    } else {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    }
  }, [currentStep.key, isLast, stepFields, trigger, handleSubmit]);

  const goBack = useCallback(() => {
    if (isFirst) {
      router.back();
    } else {
      setStep((s) => Math.max(s - 1, 0));
    }
  }, [isFirst]);

  // ── Submit ──

  const onSubmit = async (values: CompanyProfileValues) => {
    setSubmitError(null);
    try {
      const payload = {
        name:          values.name,
        industry:      values.industry || null,
        employee_count: values.employee_count ?? null,
        founded_year:  values.founded_year ?? null,
        description:   values.description || null,
        mission:       values.mission || null,
        vision:        values.vision || null,
        email:         values.email || null,
        phone:         values.phone || null,
        website:       values.website || null,
        country:       values.country || null,
        province:      values.province || null,
        district:      values.district || null,
        sector:        values.sector || null,
        address:       values.address || null,
        linkedin_url:  values.linkedin_url || null,
        twitter_url:   values.twitter_url || null,
        facebook_url:  values.facebook_url || null,
        instagram_url: values.instagram_url || null,
      };

      if (isEditing && company) {
        await updateCompany.mutateAsync({ id: company.id, ...payload });
      } else {
        await createCompany.mutateAsync(payload);
      }

      setSaved(true);
      setTimeout(() => {
        router.replace('/employer/dashboard');
      }, 1500);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to save company');
    }
  };

  // ── Image pickers ──

  const pickLogo = async () => {
    if (!company) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      await uploadLogo.mutateAsync({
        companyId: company.id, uri: asset.uri,
        fileName: asset.uri.split('/').pop() ?? 'logo.jpg',
        mimeType: asset.mimeType ?? 'image/jpeg',
      });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Failed to upload logo');
    }
  };

  const pickCover = async () => {
    if (!company) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [16, 9], quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      await uploadCover.mutateAsync({
        companyId: company.id, uri: asset.uri,
        fileName: asset.uri.split('/').pop() ?? 'cover.jpg',
        mimeType: asset.mimeType ?? 'image/jpeg',
      });
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Failed to upload cover');
    }
  };

  // ── Loading state ──

  if (companyLoading) {
    return (
      <View style={s.container}>
        <View style={[s.header, { paddingTop: insets.top + rh(8) }]}>
          <View style={s.headerRow}>
            <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
              <ArrowLeft size={rw(20)} color={colors.textPrimary} strokeWidth={2.5} />
            </Pressable>
            <Text style={s.headerTitle}>
              {isEditing ? 'Edit Company' : 'Create Company'}
            </Text>
            <View style={{ width: rw(36) }} />
          </View>
        </View>
        <View style={s.centered}>
          <Loader2 size={24} color={colors.primary} />
          <Text style={s.loadingText}>Loading company data...</Text>
        </View>
      </View>
    );
  }

  // ── Render ──

  const StepIcon = currentStep.icon;

  return (
    <View style={s.container}>
      {/* ═══ LIGHT HEADER ═══ */}
      <View style={[s.header, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <Pressable onPress={goBack} style={s.backBtn} hitSlop={8}>
            <ArrowLeft size={rw(20)} color={colors.textPrimary} strokeWidth={2.5} />
          </Pressable>
          <View style={s.headerCenter}>
            <Text style={s.headerTitle}>
              {isEditing ? 'Edit Company' : 'Create Company'}
            </Text>
            <Text style={s.headerSubtitle}>Step {step + 1} of {STEPS.length}</Text>
          </View>
          <View style={s.progressBadge}>
            <Text style={s.progressText}>{progress}%</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={s.progressTrack}>
          <LinearGradient
            colors={[currentStep.color, currentStep.color]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[s.progressFill, { width: `${progress}%` as `${number}%` }]}
          />
        </View>
      </View>

      {/* ═══ STEP INDICATOR ═══ */}
      <View style={s.stepIndicatorWrap}>
        <View style={s.stepIndicator}>
          {STEPS.map((stp, i) => {
            const isActive = i === step;
            const isDone    = i < step;
            const StepIconItem = stp.icon;
            return (
              <View key={stp.key} style={s.stepDotWrap}>
                <View style={[
                  s.stepDot,
                  isActive && { backgroundColor: stp.color, borderColor: stp.color },
                  isDone && { backgroundColor: colors.success, borderColor: colors.success },
                ]}>
                  {isDone ? (
                    <CheckCircle2 size={rw(12)} color="#fff" strokeWidth={2.5} />
                  ) : isActive ? (
                    <StepIconItem size={rw(12)} color="#fff" strokeWidth={2.5} />
                  ) : (
                    <StepIconItem size={rw(12)} color={colors.textPlaceholder} strokeWidth={1.5} />
                  )}
                </View>
                <Text style={[
                  s.stepLabel,
                  isActive && { color: stp.color, fontWeight: '700' },
                  isDone && { color: colors.success, fontWeight: '600' },
                ]}>
                  {stp.title}
                </Text>
                {i < STEPS.length - 1 && (
                  <View style={[
                    s.stepLine,
                    i < step && { backgroundColor: colors.success },
                    i === step && { backgroundColor: currentStep.color + '40' },
                  ]} />
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* ═══ STEP CONTENT ═══ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        key={currentStep.key}
      >
        {/* Success banner */}
        {saved && (
          <View style={s.savedBanner}>
            <CheckCircle2 size={rw(16)} color={colors.successDark} strokeWidth={2} />
            <Text style={s.savedText}>
              {isEditing ? 'Company updated!' : 'Company created! Redirecting...'}
            </Text>
          </View>
        )}

        {/* Error banner */}
        {submitError && (
          <View style={s.errorBanner}>
            <Text style={s.errorText}>{submitError}</Text>
          </View>
        )}

        {/* Step title card */}
        <View style={[s.stepTitleCard, { borderLeftColor: currentStep.color }]}>
          <View style={[s.stepTitleIcon, { backgroundColor: currentStep.bgColor }]}>
            <StepIcon size={rw(20)} color={currentStep.color} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.stepTitleText}>{currentStep.title}</Text>
            <Text style={s.stepTitleSub}>{currentStep.subtitle}</Text>
          </View>
        </View>

        {/* Step components */}
        {step === 0 && <CompanyStepBasics control={control} errors={errors} />}
        {step === 1 && <CompanyStepMission control={control} errors={errors} />}
        {step === 2 && <CompanyStepContact control={control} errors={errors} />}
        {step === 3 && (
          <CompanyStepBranding
            logoUri={company?.logo_url ?? null}
            coverUri={company?.cover_photo_url ?? null}
            onPickLogo={pickLogo}
            onPickCover={pickCover}
            isUploadingLogo={uploadLogo.isPending}
            isUploadingCover={uploadCover.isPending}
          />
        )}
        {step === 4 && <CompanyStepSocial control={control} errors={errors} />}
      </ScrollView>

      {/* ═══ BOTTOM BAR ═══ */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + rh(12) }]}>
        {/* Buttons */}
        <View style={s.bottomButtons}>
          {!isFirst && (
            <Pressable onPress={goBack} style={s.backButton}>
              <ArrowLeft size={rw(16)} color={colors.textMuted} strokeWidth={2} />
              <Text style={s.backButtonText}>Back</Text>
            </Pressable>
          )}
          <Pressable
            onPress={goNext}
            disabled={isBusy || saved}
            style={[
              s.nextButton,
              isFirst && s.nextButtonFull,
              (isBusy || saved) && s.nextButtonDisabled,
            ]}
          >
            <LinearGradient
              colors={isLast ? [colors.success, '#22C55E'] : [currentStep.color, currentStep.color]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={s.nextButtonGradient}
            >
              {isBusy ? (
                <Loader2 size={rw(18)} color="#fff" />
              ) : isLast ? (
                <CheckCircle2 size={rw(18)} color="#fff" strokeWidth={2} />
              ) : null}
              <Text style={s.nextButtonText}>
                {isBusy ? 'Saving...' : isLast ? (isEditing ? 'Update Company' : 'Create Company') : 'Continue'}
              </Text>
              {!isLast && !isBusy && (
                <ArrowRight size={rw(18)} color="#fff" strokeWidth={2.5} />
              )}
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ── Styles ──

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: colors.bg },
  centered:      { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText:   { fontSize: 14, color: colors.textPlaceholder },

  // ── Header ──
  header:        { backgroundColor: colors.bgCard, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  headerRow:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(12) },
  backBtn:       { width: rw(36), height: rw(36), borderRadius: radii.lg, backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center' },
  headerCenter:  { flex: 1, alignItems: 'center' },
  headerTitle:   { fontSize: rf(18, 16, 22), fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.3 },
  headerSubtitle:{ fontSize: 12, color: colors.textPlaceholder, fontWeight: '500', marginTop: 2 },
  progressBadge: { backgroundColor: colors.primaryLight, borderRadius: radii.sm, paddingHorizontal: rw(10), paddingVertical: rh(4), borderWidth: 1, borderColor: colors.primaryBorder },
  progressText:  { fontSize: 12, fontWeight: '700', color: colors.primary },

  // Progress bar
  progressTrack: { height: 3, backgroundColor: colors.border, marginHorizontal: hp() },
  progressFill:  { height: '100%', borderRadius: 2 },

  // ── Step indicator ──
  stepIndicatorWrap: { paddingHorizontal: hp(), paddingTop: rh(16), paddingBottom: rh(8) },
  stepIndicator:     { flexDirection: 'row', alignItems: 'center' },
  stepDotWrap:       { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stepDot:           { width: rw(28), height: rw(28), borderRadius: rw(14), backgroundColor: colors.bgSubtle, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  stepLabel:         { fontSize: 10, color: colors.textPlaceholder, fontWeight: '500', marginTop: rh(4), textAlign: 'center', position: 'absolute', bottom: -rw(16), width: rw(50) },
  stepLine:          { flex: 1, height: 2, backgroundColor: colors.border, marginHorizontal: rw(2), marginTop: -rw(16) },

  // ── Scroll ──
  scroll:         { paddingTop: rh(12), paddingBottom: rh(16) },

  // ── Step Title Card ──
  stepTitleCard:  { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: rw(16), marginBottom: rh(16), borderWidth: 1, borderColor: colors.borderLight, borderLeftWidth: 4, ...shadows.card },
  stepTitleIcon:  { width: rw(44), height: rw(44), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: rw(14) },
  stepTitleText:  { fontSize: 16, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  stepTitleSub:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  // ── Banners ──
  savedBanner:    { flexDirection: 'row', alignItems: 'center', gap: rw(8), padding: rh(12), borderRadius: radii.lg, backgroundColor: colors.successLight, borderWidth: 1, borderColor: colors.successBorder, marginBottom: rh(16) },
  savedText:      { color: colors.successDark, fontSize: 13, fontWeight: '500' },
  errorBanner:    { flexDirection: 'row', alignItems: 'center', gap: rw(8), padding: rh(12), borderRadius: radii.lg, backgroundColor: colors.dangerLight, borderWidth: 1, borderColor: colors.dangerBorder, marginBottom: rh(16) },
  errorText:      { color: colors.dangerDark, fontSize: 13, flex: 1 },

  // ── Bottom bar ──
  bottomBar:      { paddingHorizontal: hp(), paddingTop: rh(12), backgroundColor: colors.bgCard, borderTopWidth: 1, borderTopColor: colors.borderLight },
  bottomButtons:  { flexDirection: 'row', gap: rw(12) },
  backButton:     { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14), borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.bgCard, gap: rw(6) },
  backButtonText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  nextButton:     { flex: 2, borderRadius: radii.xl, overflow: 'hidden' },
  nextButtonFull: { flex: 1 },
  nextButtonDisabled: { opacity: 0.6 },
  nextButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8), paddingVertical: rh(14) },
  nextButtonText: { fontSize: 15, fontWeight: '700', color: '#fff' },
});
