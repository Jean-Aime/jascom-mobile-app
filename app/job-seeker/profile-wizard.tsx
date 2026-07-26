import { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable,
  Animated, KeyboardAvoidingView, Platform, TextInput,
  ActivityIndicator, type TextInputProps,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import {
  ArrowLeft, ArrowRight, Check,
  User, MapPin, FileText, GraduationCap,
  Briefcase, Wrench, Upload, Award,
  Globe, Users, Settings,
  Plus, Pencil, Trash2, X,
} from 'lucide-react-native';
import { Switch, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthStore } from '@/src/store/authStore';
import {
  useUpdateProfile,
  useEducation, useSaveEducation, useDeleteEducation,
  useWorkExperience, useSaveWorkExperience, useDeleteWorkExperience,
  useUserSkills, useAddSkill, useDeleteSkill,
  useCertificates, useSaveCertificate, useDeleteCertificate,
} from '@/src/hooks/useJobSeeker';
import {
  useUploadAvatar, useUploadCV,
  useReferences, useSaveReference, useDeleteReference,
  useJobPreferences, useSaveJobPreferences,
  useUpdateSkill,
} from '@/src/hooks/useJobSeekerV2';

// ── Step definitions ──────────────────────────────────────────────────────────

const STEPS = [
  { id: 1,  key: 'personal',     label: 'Personal Info',       icon: User,          color: '#2563EB' },
  { id: 2,  key: 'address',      label: 'Address',             icon: MapPin,         color: '#0D9488' },
  { id: 3,  key: 'professional', label: 'Professional',        icon: FileText,       color: '#7C3AED' },
  { id: 4,  key: 'education',    label: 'Education',           icon: GraduationCap,  color: '#D97706' },
  { id: 5,  key: 'experience',   label: 'Experience',          icon: Briefcase,      color: '#DC2626' },
  { id: 6,  key: 'skills',       label: 'Skills',              icon: Wrench,         color: '#059669' },
  { id: 7,  key: 'documents',    label: 'Documents',           icon: Upload,         color: '#7C3AED' },
  { id: 8,  key: 'certificates', label: 'Certificates',        icon: Award,          color: '#D97706' },
  { id: 9,  key: 'portfolio',    label: 'Portfolio',           icon: Globe,          color: '#2563EB' },
  { id: 10, key: 'references',   label: 'References',          icon: Users,          color: '#0D9488' },
  { id: 11, key: 'preferences',  label: 'Job Preferences',     icon: Settings,       color: '#DC2626' },
] as const;

type StepKey = typeof STEPS[number]['key'];

// AsyncStorage key for persisting wizard progress
const WIZARD_PROGRESS_KEY = 'jacom_wizard_progress';

// ── Draft state ───────────────────────────────────────────────────────────────

type DraftState = Partial<Record<StepKey, Record<string, unknown>>>;

// ── Main component ────────────────────────────────────────────────────────────

export default function ProfileWizard() {
  const insets  = useSafeAreaInsets();
  const profile = useAuthStore((s) => s.profile);
  const params  = useLocalSearchParams<{ step?: string }>();

  const [currentStep, setCurrentStep] = useState(0); // 0-indexed
  const [draft, setDraft]             = useState<DraftState>({});
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [hydrated, setHydrated]       = useState(false);
  const [saving, setSaving]           = useState(false);

  // Each step registers its save fn here via useEffect
  const stepSaveRef = useRef<(() => Promise<void>) | null>(null);

  const progressAnim = useRef(new Animated.Value(0)).current;

  // ── Resolve initial step from URL param or AsyncStorage ──
  useEffect(() => {
    async function resolveInitialStep() {
      // 1. URL param takes highest priority: ?step=skills
      if (params.step) {
        const idx = STEPS.findIndex((s) => s.key === params.step);
        if (idx >= 0) {
          setCurrentStep(idx);
          progressAnim.setValue((idx + 1) / STEPS.length);
          setHydrated(true);
          return;
        }
      }
      // 2. Resume from AsyncStorage
      try {
        const saved = await AsyncStorage.getItem(WIZARD_PROGRESS_KEY);
        if (saved) {
          const { step, completed } = JSON.parse(saved) as {
            step: number;
            completed: number[];
          };
          const safeStep = Math.min(Math.max(step ?? 0, 0), STEPS.length - 1);
          setCurrentStep(safeStep);
          setCompletedSteps(new Set(completed ?? []));
          progressAnim.setValue((safeStep + 1) / STEPS.length);
        }
      } catch {
        // ignore storage errors — start from step 0
      }
      setHydrated(true);
    }
    resolveInitialStep();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Persist progress whenever step or completedSteps changes ──
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      WIZARD_PROGRESS_KEY,
      JSON.stringify({ step: currentStep, completed: [...completedSteps] }),
    ).catch(() => {});
  }, [currentStep, completedSteps, hydrated]);

  const step      = STEPS[currentStep];
  const isFirst   = currentStep === 0;
  const isLast    = currentStep === STEPS.length - 1;
  const progress  = (currentStep + 1) / STEPS.length;

  // Animate progress bar on step change
  const animateProgress = useCallback((toValue: number) => {
    Animated.timing(progressAnim, {
      toValue,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [progressAnim]);

  const goNext = useCallback(async () => {
    // Auto-save current step before advancing
    if (stepSaveRef.current) {
      setSaving(true);
      try { await stepSaveRef.current(); } catch { /* errors shown inside step */ }
      setSaving(false);
    }
    setCompletedSteps((prev) => new Set(prev).add(currentStep));
    if (isLast) {
      AsyncStorage.removeItem(WIZARD_PROGRESS_KEY).catch(() => {});
      router.replace('/job-seeker/dashboard');
      return;
    }
    const next = currentStep + 1;
    setCurrentStep(next);
    animateProgress((next + 1) / STEPS.length);
  }, [currentStep, isLast, animateProgress]);

  const goBack = useCallback(() => {
    if (isFirst) { router.back(); return; }
    const prev = currentStep - 1;
    setCurrentStep(prev);
    animateProgress((prev + 1) / STEPS.length);
  }, [currentStep, isFirst, animateProgress]);

  const saveDraft = useCallback((key: StepKey, values: Record<string, unknown>) => {
    setDraft((prev) => ({ ...prev, [key]: values }));
  }, []);

  const jumpToStep = useCallback((index: number) => {
    setCurrentStep(index);
    animateProgress((index + 1) / STEPS.length);
  }, [animateProgress]);

  const progressWidth = progressAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.root, { paddingTop: insets.top }]}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={goBack} hitSlop={8}>
            <ArrowLeft size={20} color="#334155" strokeWidth={2} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{step.label}</Text>
            <Text style={styles.headerSub}>Step {currentStep + 1} of {STEPS.length}</Text>
          </View>
          <Pressable
            style={styles.skipBtn}
            onPress={goNext}
            hitSlop={8}
          >
            <Text style={styles.skipText}>{isLast ? 'Finish' : 'Skip'}</Text>
          </Pressable>
        </View>

        {/* ── Progress bar ── */}
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, {
            width: progressWidth,
            backgroundColor: step.color,
          }]} />
        </View>

        {/* ── Step pills ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsRow}
          style={styles.pillsScroll}
        >
          {STEPS.map((s, i) => {
            const isActive    = i === currentStep;
            const isCompleted = completedSteps.has(i);
            const StepIcon    = s.icon;
            return (
              <Pressable
                key={s.key}
                style={[
                  styles.pill,
                  isActive    && { backgroundColor: s.color, borderColor: s.color },
                  isCompleted && !isActive && styles.pillDone,
                ]}
                onPress={() => jumpToStep(i)}
                hitSlop={4}
              >
                {isCompleted && !isActive
                  ? <Check size={12} color="#22C55E" strokeWidth={3} />
                  : <StepIcon size={12} color={isActive ? '#fff' : '#94A3B8'} strokeWidth={2} />
                }
                <Text style={[
                  styles.pillText,
                  isActive    && { color: '#fff' },
                  isCompleted && !isActive && { color: '#22C55E' },
                ]}>
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* ── Step content ── */}
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <StepContent
            stepKey={step.key}
            stepColor={step.color}
            draft={draft}
            saveDraft={saveDraft}
            profile={profile}
            registerSave={(fn) => { stepSaveRef.current = fn; }}
          />
        </ScrollView>

        {/* ── Bottom nav ── */}
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          {!isFirst && (
            <Pressable style={styles.backNavBtn} onPress={goBack} accessibilityRole="button">
              <ArrowLeft size={18} color="#64748B" strokeWidth={2} />
            </Pressable>
          )}
          <Pressable
            style={[styles.nextBtn, { backgroundColor: step.color }, saving && { opacity: 0.7 }]}
            onPress={goNext}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={isLast ? 'Finish profile' : 'Save and continue'}
          >
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : isLast
                ? <Check size={18} color="#fff" strokeWidth={2.5} />
                : null
            }
            <Text style={styles.nextBtnText}>
              {saving ? 'Saving…' : isLast ? 'Finish & Go to Dashboard' : 'Save & Continue'}
            </Text>
            {!saving && !isLast && <ArrowRight size={18} color="#fff" strokeWidth={2.5} />}
          </Pressable>
        </View>

      </View>
    </KeyboardAvoidingView>
  );
}

// ── Step content router ───────────────────────────────────────────────────────

function StepContent({
  stepKey, stepColor, draft, saveDraft, profile, registerSave,
}: {
  stepKey: StepKey;
  stepColor: string;
  draft: DraftState;
  saveDraft: (key: StepKey, values: Record<string, unknown>) => void;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
  registerSave: (fn: (() => Promise<void>) | null) => void;
}) {
  switch (stepKey) {
    case 'personal':     return <StepPersonal     color={stepColor} draft={draft.personal}     save={(v) => saveDraft('personal', v)}     profile={profile} registerSave={registerSave} />;
    case 'address':      return <StepAddress       color={stepColor} draft={draft.address}      save={(v) => saveDraft('address', v)}      profile={profile} registerSave={registerSave} />;
    case 'professional': return <StepProfessional  color={stepColor} draft={draft.professional} save={(v) => saveDraft('professional', v)} profile={profile} registerSave={registerSave} />;
    case 'education':    return <StepEducation     color={stepColor} />;
    case 'experience':   return <StepExperience    color={stepColor} />;
    case 'skills':       return <StepSkills        color={stepColor} />;
    case 'documents':    return <StepDocuments     color={stepColor} profile={profile} />;
    case 'certificates': return <StepCertificates  color={stepColor} />;
    case 'portfolio':    return <StepPortfolio     color={stepColor} draft={draft.portfolio}    save={(v) => saveDraft('portfolio', v)}    profile={profile} registerSave={registerSave} />;
    case 'references':   return <StepReferences    color={stepColor} />;
    case 'preferences':  return <StepPreferences   color={stepColor} registerSave={registerSave} />;
    default:             return null;
  }
}

// ── Shared step header ────────────────────────────────────────────────────────

function StepHeader({ icon: Icon, color, title, subtitle }: {
  icon: React.ComponentType<{ size: number; color: string; strokeWidth: number }>;
  color: string;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={stepStyles.header}>
      <View style={[stepStyles.iconWrap, { backgroundColor: color + '18' }]}>
        <Icon size={28} color={color} strokeWidth={1.5} />
      </View>
      <Text style={stepStyles.title}>{title}</Text>
      <Text style={stepStyles.subtitle}>{subtitle}</Text>
    </View>
  );
}

// ── Placeholder card ──────────────────────────────────────────────────────────

function PlaceholderCard({ label }: { label: string }) {
  return (
    <View style={stepStyles.placeholder}>
      <Text style={stepStyles.placeholderText}>{label}</Text>
    </View>
  );
}

// ── Field — reusable labelled text input ──────────────────────────────────────
// Used by every step that needs a plain text field.
// Supports single-line and multiline, optional char counter, error message.

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

function Field({ label, error, hint, required, style, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const isMultiline = rest.multiline === true;

  const borderColor = error
    ? '#EF4444'
    : focused
    ? '#2563EB'
    : '#E2E8F0';

  const bgColor = error ? '#FEF2F2' : focused ? '#EFF6FF' : '#F8FAFC';

  return (
    <View style={stepStyles.fieldWrap}>
      {/* Label row */}
      <View style={stepStyles.labelRow}>
        <Text style={stepStyles.label}>
          {label}
          {required && <Text style={stepStyles.labelRequired}> *</Text>}
        </Text>
        {rest.maxLength && isMultiline && typeof rest.value === 'string' && (
          <Text style={stepStyles.charCount}>
            {rest.value.length}/{rest.maxLength}
          </Text>
        )}
      </View>

      {/* Input */}
      <View
        style={[
          stepStyles.inputWrap,
          { borderColor, backgroundColor: bgColor },
          isMultiline && stepStyles.inputWrapMultiline,
        ]}
      >
        <TextInput
          style={[
            stepStyles.input,
            isMultiline && stepStyles.inputMultiline,
            style,
          ]}
          placeholderTextColor="#94A3B8"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          {...rest}
        />
      </View>

      {/* Error or hint */}
      {error ? (
        <Text style={stepStyles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={stepStyles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

// ── MonthYearPicker — replaces raw date text inputs ─────────────────────────
// Renders two scrollable selectors: Month and Year.
// Value format: 'YYYY-MM' or '' for empty.

const MONTHS = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec',
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 60 }, (_, i) => String(CURRENT_YEAR - i));

function MonthYearPicker({
  label, value, onChange, error, required,
}: {
  label: string;
  value: string;        // 'YYYY-MM' or ''
  onChange: (v: string) => void;
  error?: string;
  required?: boolean;
}) {
  const parts  = value ? value.split('-') : [];
  const selYear  = parts[0] ?? '';
  const selMonth = parts[1] ?? '';

  const setYear = (y: string) => {
    const m = selMonth || '01';
    onChange(y ? `${y}-${m}` : '');
  };
  const setMonth = (m: string) => {
    const y = selYear || String(CURRENT_YEAR);
    onChange(m ? `${y}-${m}` : '');
  };

  return (
    <View style={stepStyles.fieldWrap}>
      <View style={stepStyles.labelRow}>
        <Text style={stepStyles.label}>
          {label}{required && <Text style={stepStyles.labelRequired}> *</Text>}
        </Text>
      </View>
      <View style={pickerStyles.row}>
        {/* Month selector */}
        <View style={[pickerStyles.box, error && pickerStyles.boxError, { flex: 1.4 }]}>
          <Text style={pickerStyles.boxLabel}>Month</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={pickerStyles.scroll}
          >
            {MONTHS.map((m, i) => {
              const val  = String(i + 1).padStart(2, '0');
              const active = selMonth === val;
              return (
                <Pressable
                  key={val}
                  style={[pickerStyles.item, active && pickerStyles.itemActive]}
                  onPress={() => setMonth(val)}
                >
                  <Text style={[pickerStyles.itemText, active && pickerStyles.itemTextActive]}>
                    {m}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        {/* Year selector */}
        <View style={[pickerStyles.box, error && pickerStyles.boxError, { flex: 1 }]}>
          <Text style={pickerStyles.boxLabel}>Year</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={pickerStyles.scroll}
          >
            {YEARS.map((y) => {
              const active = selYear === y;
              return (
                <Pressable
                  key={y}
                  style={[pickerStyles.item, active && pickerStyles.itemActive]}
                  onPress={() => setYear(y)}
                >
                  <Text style={[pickerStyles.itemText, active && pickerStyles.itemTextActive]}>
                    {y}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
      {value ? (
        <Text style={stepStyles.fieldHint}>
          Selected: {MONTHS[parseInt(selMonth, 10) - 1]} {selYear}
        </Text>
      ) : null}
      {error ? <Text style={stepStyles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const pickerStyles = StyleSheet.create({
  row:           { flexDirection: 'row', gap: 10 },
  box:           { borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, backgroundColor: '#F8FAFC', overflow: 'hidden' },
  boxError:      { borderColor: '#EF4444' },
  boxLabel:      { fontSize: 11, fontWeight: '600', color: '#94A3B8', paddingHorizontal: 10, paddingTop: 7, textTransform: 'uppercase', letterSpacing: 0.4 },
  scroll:        { paddingHorizontal: 8, paddingBottom: 8, gap: 4, flexDirection: 'row', alignItems: 'center' },
  item:          { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  itemActive:    { backgroundColor: '#2563EB' },
  itemText:      { fontSize: 13, fontWeight: '600', color: '#64748B' },
  itemTextActive:{ color: '#fff' },
});

// ── Step 1: Personal Info ─────────────────────────────────────────────────────

// Field-level errors type for this step
type PersonalErrors = {
  firstName?: string;
  lastName?: string;
  dob?: string;
  bio?: string;
};

const GENDER_OPTIONS = [
  { value: 'male',   label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other',  label: 'Other' },
] as const;

function StepPersonal({ color, profile, registerSave }: {
  color: string;
  draft?: Record<string, unknown>;
  save: (v: Record<string, unknown>) => void;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
  registerSave: (fn: (() => Promise<void>) | null) => void;
}) {
  const updateProfile = useUpdateProfile();
  const user          = useAuthStore((s) => s.user);

  // ── Local form state — seeded from existing profile ──
  const [firstName,   setFirstName]   = useState(profile?.first_name    ?? '');
  const [lastName,    setLastName]    = useState(profile?.last_name     ?? '');
  const [dob,         setDob]         = useState(profile?.date_of_birth ? profile.date_of_birth.slice(0,7) : '');
  const [gender,      setGender]      = useState(profile?.gender        ?? '');
  const [nationality, setNationality] = useState(profile?.nationality   ?? '');
  const [bio,         setBio]         = useState(profile?.bio           ?? '');

  // ── UI state ──
  const [errors,  setErrors]  = useState<PersonalErrors>({});
  const [saved,   setSaved]   = useState(false);
  const [apiError, setApiError] = useState('');

  // ── Validation ──
  const validate = useCallback((): boolean => {
    const next: PersonalErrors = {};

    if (!firstName.trim())
      next.firstName = 'First name is required.';
    else if (firstName.trim().length < 2)
      next.firstName = 'First name must be at least 2 characters.';

    if (!lastName.trim())
      next.lastName = 'Last name is required.';
    else if (lastName.trim().length < 2)
      next.lastName = 'Last name must be at least 2 characters.';

    // Basic ISO date check — YYYY-MM-DD
    if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob))
      next.dob = 'Please select a valid month and year.';

    if (bio && bio.length > 500)
      next.bio = 'Bio must be 500 characters or less.';

    setErrors(next);
    return Object.keys(next).length === 0;
  }, [firstName, lastName, dob, bio]);

  // ── Save handler ──
  const handleSave = useCallback(async () => {
    if (!user) return;
    setApiError('');
    if (!validate()) return;

    try {
      await updateProfile.mutateAsync({
        id:            user.id,
        first_name:    firstName.trim(),
        last_name:     lastName.trim(),
        full_name:     `${firstName.trim()} ${lastName.trim()}`,
        date_of_birth: dob.trim() ? dob.trim() + '-01' : null,
        gender:        gender      || null,
        nationality:   nationality.trim() || null,
        bio:           bio.trim()  || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save. Please try again.';
      setApiError(msg);
    }
  }, [user, firstName, lastName, dob, gender, nationality, bio, validate, updateProfile]);

  // Register auto-save for Continue button
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { registerSave(handleSave); return () => { registerSave(null); }; }, []);

  // ── Render ──
  return (
    <View style={stepStyles.root}>

      {/* Section header */}
      <StepHeader
        icon={User}
        color={color}
        title="Personal Information"
        subtitle="This is how employers will identify you."
      />

      {/* ── Name row ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Full Name</Text>
        <View style={stepStyles.row}>
          <View style={{ flex: 1 }}>
            <Field
              label="First Name"
              required
              value={firstName}
              onChangeText={(t) => { setFirstName(t); setErrors((e) => ({ ...e, firstName: undefined })); }}
              placeholder="John"
              autoCapitalize="words"
              autoCorrect={false}
              error={errors.firstName}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Last Name"
              required
              value={lastName}
              onChangeText={(t) => { setLastName(t); setErrors((e) => ({ ...e, lastName: undefined })); }}
              placeholder="Doe"
              autoCapitalize="words"
              autoCorrect={false}
              error={errors.lastName}
            />
          </View>
        </View>
      </View>

      {/* ── Date of birth + Nationality ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Background</Text>
        <MonthYearPicker
          label="Date of Birth"
          value={dob}
          onChange={(v) => { setDob(v); setErrors((e) => ({ ...e, dob: undefined })); }}
          error={errors.dob}
        />
        <Field
          label="Nationality"
          value={nationality}
          onChangeText={setNationality}
          placeholder="e.g. Rwandan"
          autoCapitalize="words"
        />
      </View>

      {/* ── Gender ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Gender</Text>
        <Text style={stepStyles.cardSectionHint}>Optional — helps employers with diversity reporting.</Text>
        <View style={stepStyles.chipRow}>
          {GENDER_OPTIONS.map((opt) => {
            const active = gender === opt.value;
            return (
              <Pressable
                key={opt.value}
                style={[
                  stepStyles.chip,
                  active && { backgroundColor: color, borderColor: color },
                ]}
                onPress={() => setGender(active ? '' : opt.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={opt.label}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Bio ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Short Bio</Text>
        <Text style={stepStyles.cardSectionHint}>A brief intro shown on your public profile.</Text>
        <Field
          label="Bio"
          value={bio}
          onChangeText={(t) => { setBio(t); setErrors((e) => ({ ...e, bio: undefined })); }}
          placeholder="e.g. Passionate software engineer with 5 years of experience building mobile apps..."
          multiline
          maxLength={500}
          error={errors.bio}
        />
      </View>

      {/* ── API error ── */}
      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      {saved ? (
        <View style={stepStyles.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={stepStyles.savedBadgeText}>Personal info saved</Text>
        </View>
      ) : null}

    </View>
  );
}

// ── Step 2: Address ───────────────────────────────────────────────────────────

type AddressErrors = {
  country?: string;
};

function StepAddress({ color, profile, registerSave }: {
  color: string;
  draft?: Record<string, unknown>;
  save: (v: Record<string, unknown>) => void;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
  registerSave: (fn: (() => Promise<void>) | null) => void;
}) {
  const updateProfile = useUpdateProfile();
  const user          = useAuthStore((s) => s.user);

  const [country,   setCountry]   = useState(profile?.country   ?? '');
  const [province,  setProvince]  = useState(profile?.province  ?? '');
  const [district,  setDistrict]  = useState(profile?.district  ?? '');
  const [sector,    setSector]    = useState(profile?.sector    ?? '');
  const [address,   setAddress]   = useState(profile?.address   ?? '');
  const [location,  setLocation]  = useState(profile?.location  ?? '');

  const [errors,   setErrors]   = useState<AddressErrors>({});
  const [saved,    setSaved]    = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = useCallback((): boolean => {
    const next: AddressErrors = {};
    if (!country.trim()) next.country = 'Country is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [country]);

  const handleSave = useCallback(async () => {
    if (!user) return;
    setApiError('');
    if (!validate()) return;

    // Build a human-readable location string from the filled parts
    const parts = [sector, district, province, country].filter(Boolean);
    const derivedLocation = parts.join(', ');

    try {
      await updateProfile.mutateAsync({
        id:       user.id,
        country:  country.trim()  || null,
        province: province.trim() || null,
        district: district.trim() || null,
        sector:   sector.trim()   || null,
        address:  address.trim()  || null,
        location: location.trim() || derivedLocation || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save. Please try again.';
      setApiError(msg);
    }
  }, [user, country, province, district, sector, address, location, validate, updateProfile]);

  // Register auto-save for Continue button
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { registerSave(handleSave); return () => { registerSave(null); }; }, []);

  return (
    <View style={stepStyles.root}>

      <StepHeader
        icon={MapPin}
        color={color}
        title="Your Address"
        subtitle="Helps employers find candidates near their location."
      />

      {/* ── Country & Province ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Region</Text>
        <Field
          label="Country"
          required
          value={country}
          onChangeText={(t) => { setCountry(t); setErrors((e) => ({ ...e, country: undefined })); }}
          placeholder="e.g. Rwanda"
          autoCapitalize="words"
          error={errors.country}
        />
        <Field
          label="Province / State"
          value={province}
          onChangeText={setProvince}
          placeholder="e.g. Kigali"
          autoCapitalize="words"
        />
      </View>

      {/* ── District & Sector ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Local Area</Text>
        <View style={stepStyles.row}>
          <View style={{ flex: 1 }}>
            <Field
              label="District"
              value={district}
              onChangeText={setDistrict}
              placeholder="e.g. Gasabo"
              autoCapitalize="words"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Sector"
              value={sector}
              onChangeText={setSector}
              placeholder="e.g. Kimironko"
              autoCapitalize="words"
            />
          </View>
        </View>
      </View>

      {/* ── Street address & display location ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Details</Text>
        <Field
          label="Street Address"
          value={address}
          onChangeText={setAddress}
          placeholder="e.g. KG 123 St, House 4"
          autoCapitalize="sentences"
        />
        <Field
          label="Display Location"
          value={location}
          onChangeText={setLocation}
          placeholder="e.g. Kigali, Rwanda"
          hint="This is shown publicly on your profile and job applications. Leave blank to auto-generate."
          autoCapitalize="words"
        />
      </View>

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      {saved ? (
        <View style={stepStyles.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={stepStyles.savedBadgeText}>Address saved</Text>
        </View>
      ) : null}

    </View>
  );
}

// ── Step 3: Professional Info ─────────────────────────────────────────────────

type ProfessionalErrors = {
  headline?: string;
  summary?: string;
  yearsExp?: string;
};

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'employed',   label: 'Employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'freelance',  label: 'Freelance' },
  { value: 'student',    label: 'Student' },
] as const;

function StepProfessional({ color, profile, registerSave }: {
  color: string;
  draft?: Record<string, unknown>;
  save: (v: Record<string, unknown>) => void;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
  registerSave: (fn: (() => Promise<void>) | null) => void;
}) {
  const updateProfile = useUpdateProfile();
  const user          = useAuthStore((s) => s.user);

  const [headline,   setHeadline]   = useState(profile?.professional_title   ?? '');
  const [summary,    setSummary]    = useState(profile?.professional_summary ?? '');
  const [yearsExp,   setYearsExp]   = useState(
    profile?.years_of_experience != null ? String(profile.years_of_experience) : ''
  );
  const [empStatus,  setEmpStatus]  = useState(profile?.employment_status ?? '');

  const [errors,   setErrors]   = useState<ProfessionalErrors>({});
  const [saved,    setSaved]    = useState(false);
  const [apiError, setApiError] = useState('');

  // Live summary length for the progress indicator
  const summaryLen    = summary.length;
  const summaryMet    = summaryLen >= 50;
  const summaryColor  = summaryMet ? '#22C55E' : summaryLen > 0 ? '#F59E0B' : '#94A3B8';

  const validate = useCallback((): boolean => {
    const next: ProfessionalErrors = {};

    if (!headline.trim())
      next.headline = 'Professional headline is required.';
    else if (headline.trim().length < 2)
      next.headline = 'Headline must be at least 2 characters.';
    else if (headline.trim().length > 100)
      next.headline = 'Headline must be 100 characters or less.';

    if (!summary.trim())
      next.summary = 'Professional summary is required.';
    else if (summary.trim().length < 50)
      next.summary = `Summary must be at least 50 characters (${50 - summary.trim().length} more needed).`;
    else if (summary.trim().length > 2000)
      next.summary = 'Summary must be 2000 characters or less.';

    if (yearsExp !== '') {
      const n = Number(yearsExp);
      if (isNaN(n) || n < 0 || n > 50)
        next.yearsExp = 'Enter a number between 0 and 50.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }, [headline, summary, yearsExp]);

  const handleSave = useCallback(async () => {
    if (!user) return;
    setApiError('');
    if (!validate()) return;

    try {
      await updateProfile.mutateAsync({
        id:                   user.id,
        professional_title:   headline.trim(),
        professional_summary: summary.trim(),
        years_of_experience:  yearsExp !== '' ? Number(yearsExp) : null,
        employment_status:    empStatus || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save. Please try again.';
      setApiError(msg);
    }
  }, [user, headline, summary, yearsExp, empStatus, validate, updateProfile]);

  // Register auto-save for Continue button
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { registerSave(handleSave); return () => { registerSave(null); }; }, []);

  return (
    <View style={stepStyles.root}>

      <StepHeader
        icon={FileText}
        color={color}
        title="Professional Info"
        subtitle="Required to apply for jobs. Be specific and honest."
      />

      {/* ── Headline ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Professional Headline</Text>
        <Text style={stepStyles.cardSectionHint}>
          Your job title or the role you are targeting. Shown on every application.
        </Text>
        <Field
          label="Headline"
          required
          value={headline}
          onChangeText={(t) => { setHeadline(t); setErrors((e) => ({ ...e, headline: undefined })); }}
          placeholder="e.g. Senior React Native Developer"
          autoCapitalize="words"
          maxLength={100}
          error={errors.headline}
        />
      </View>

      {/* ── Summary ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Professional Summary</Text>
        <Text style={stepStyles.cardSectionHint}>
          Minimum 50 characters. Describe your background, strengths, and goals.
        </Text>

        {/* Live progress bar for the 50-char requirement */}
        <View style={stepStyles.summaryProgressTrack}>
          <View
            style={[
              stepStyles.summaryProgressFill,
              {
                width: `${Math.min((summaryLen / 50) * 100, 100)}%` as any,
                backgroundColor: summaryColor,
              },
            ]}
          />
        </View>
        <Text style={[stepStyles.summaryProgressLabel, { color: summaryColor }]}>
          {summaryMet
            ? `✓ Minimum met (${summaryLen} characters)`
            : `${summaryLen}/50 minimum characters`}
        </Text>

        <Field
          label="Summary"
          required
          value={summary}
          onChangeText={(t) => { setSummary(t); setErrors((e) => ({ ...e, summary: undefined })); }}
          placeholder="e.g. I am a results-driven software engineer with 5+ years of experience building scalable mobile applications..."
          multiline
          maxLength={2000}
          error={errors.summary}
        />
      </View>

      {/* ── Experience & Status ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Experience</Text>
        <Field
          label="Years of Experience"
          value={yearsExp}
          onChangeText={(t) => { setYearsExp(t.replace(/[^0-9]/g, '')); setErrors((e) => ({ ...e, yearsExp: undefined })); }}
          placeholder="e.g. 5"
          keyboardType="numeric"
          maxLength={2}
          hint="Total years of professional work experience."
          error={errors.yearsExp}
        />

        <View style={stepStyles.fieldWrap}>
          <Text style={stepStyles.label}>Employment Status</Text>
          <View style={stepStyles.chipRow}>
            {EMPLOYMENT_STATUS_OPTIONS.map((opt) => {
              const active = empStatus === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[
                    stepStyles.chip,
                    active && { backgroundColor: color, borderColor: color },
                  ]}
                  onPress={() => setEmpStatus(active ? '' : opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={opt.label}
                >
                  <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      {saved ? (
        <View style={stepStyles.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={stepStyles.savedBadgeText}>Professional info saved</Text>
        </View>
      ) : null}

    </View>
  );
}

// ── Step 4: Education ─────────────────────────────────────────────────────────

type EduForm = {
  id?: string;
  institution: string;
  degree: string;
  field_of_study: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
};

type EduErrors = {
  institution?: string;
  degree?: string;
  start_date?: string;
  end_date?: string;
};

const EMPTY_EDU: EduForm = {
  institution: '', degree: '', field_of_study: '',
  start_date: '', end_date: '', is_current: false,
};

function StepEducation({ color }: { color: string }) {
  const { data: records = [], isLoading } = useEducation();
  const saveEdu   = useSaveEducation();
  const deleteEdu = useDeleteEducation();

  const [form,     setForm]     = useState<EduForm | null>(null); // null = list view
  const [errors,   setErrors]   = useState<EduErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd  = useCallback(() => { setForm({ ...EMPTY_EDU }); setErrors({}); setApiError(''); }, []);
  const openEdit = useCallback((rec: EduForm) => { setForm({ ...rec }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);

  const set = useCallback(<K extends keyof EduForm>(key: K, val: EduForm[K]) => {
    setForm((f) => f ? { ...f, [key]: val } : f);
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: EduErrors = {};
    if (!form.institution.trim()) next.institution = 'Institution is required.';
    if (!form.degree.trim())      next.degree      = 'Degree is required.';
    if (form.start_date && !/^\d{4}-\d{2}$/.test(form.start_date))
      next.start_date = 'Use YYYY-MM format (e.g. 2019-09).';
    if (!form.is_current && form.end_date && !/^\d{4}-\d{2}$/.test(form.end_date))
      next.end_date = 'Use YYYY-MM format (e.g. 2023-06).';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  // Convert YYYY-MM to YYYY-MM-01 for Postgres date columns
  const toDbDate = (val: string) => {
    if (!val) return null;
    return /^\d{4}-\d{2}$/.test(val) ? `${val}-01` : val;
  };

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveEdu.mutateAsync({
        id:             form.id,
        institution:    form.institution.trim(),
        degree:         form.degree.trim(),
        field_of_study: form.field_of_study.trim() || null,
        start_date:     toDbDate(form.start_date.trim()),
        end_date:       form.is_current ? null : toDbDate(form.end_date.trim()),
        is_current:     form.is_current,
      });
      closeForm();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveEdu, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      await deleteEdu.mutateAsync(id);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  }, [deleteEdu]);

  // ── Form view ──
  if (form !== null) {
    return (
      <View style={stepStyles.root}>
        <StepHeader
          icon={GraduationCap}
          color={color}
          title={form.id ? 'Edit Education' : 'Add Education'}
          subtitle="Fill in your academic details."
        />

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Institution</Text>
          <Field
            label="School / University"
            required
            value={form.institution}
            onChangeText={(t) => set('institution', t)}
            placeholder="e.g. University of Rwanda"
            autoCapitalize="words"
            error={errors.institution}
          />
          <Field
            label="Degree"
            required
            value={form.degree}
            onChangeText={(t) => set('degree', t)}
            placeholder="e.g. Bachelor of Science"
            autoCapitalize="words"
            error={errors.degree}
          />
          <Field
            label="Field of Study"
            value={form.field_of_study}
            onChangeText={(t) => set('field_of_study', t)}
            placeholder="e.g. Computer Science"
            autoCapitalize="words"
          />
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Dates</Text>
          <View style={stepStyles.row}>
            <View style={{ flex: 1 }}>
              <MonthYearPicker
                label="Start Date"
                value={form.start_date}
                onChange={(v) => set('start_date', v)}
                error={errors.start_date}
              />
            </View>
            {!form.is_current && (
              <View style={{ flex: 1 }}>
                <MonthYearPicker
                  label="End Date"
                  value={form.end_date}
                  onChange={(v) => set('end_date', v)}
                  error={errors.end_date}
                />
              </View>
            )}
          </View>

          {/* Currently studying toggle */}
          <View style={stepStyles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={stepStyles.label}>Currently Studying</Text>
              <Text style={stepStyles.fieldHint}>Hides the end date field.</Text>
            </View>
            <Switch
              value={form.is_current}
              onValueChange={(v) => set('is_current', v)}
              trackColor={{ false: '#E2E8F0', true: color + '60' }}
              thumbColor={form.is_current ? color : '#94A3B8'}
            />
          </View>
        </View>

        {apiError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{apiError}</Text>
          </View>
        ) : null}

        <View style={stepStyles.row}>
          <Pressable style={[stepStyles.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <X size={16} color="#64748B" strokeWidth={2} />
            <Text style={stepStyles.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              stepStyles.saveBtn,
              { backgroundColor: color, flex: 2 },
              saveEdu.isPending && stepStyles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={saveEdu.isPending}
          >
            {saveEdu.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                  <Check size={16} color="#fff" strokeWidth={3} />
                  <Text style={stepStyles.saveBtnText}>Save Education</Text>
                </>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  // ── List view ──
  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={GraduationCap}
        color={color}
        title="Education"
        subtitle="At least 1 record required to apply for jobs."
      />

      {isLoading ? (
        <View style={stepStyles.card}>
          <ActivityIndicator color={color} />
        </View>
      ) : records.length === 0 ? (
        <View style={stepStyles.emptyCard}>
          <GraduationCap size={36} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={stepStyles.emptyTitle}>No education added yet</Text>
          <Text style={stepStyles.emptyHint}>Add your academic background to strengthen your profile.</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={stepStyles.recordCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={stepStyles.recordTitle}>{rec.institution}</Text>
              <Text style={stepStyles.recordSub}>{rec.degree}{rec.field_of_study ? ` · ${rec.field_of_study}` : ''}</Text>
              <Text style={stepStyles.recordMeta}>
                {rec.start_date ?? '?'} – {rec.is_current ? 'Present' : (rec.end_date ?? '?')}
              </Text>
            </View>
            <View style={stepStyles.recordActions}>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => openEdit(rec as unknown as EduForm)}
                hitSlop={6}
              >
                <Pencil size={15} color="#2563EB" strokeWidth={2} />
              </Pressable>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => handleDelete(rec.id)}
                disabled={deleting === rec.id}
                hitSlop={6}
              >
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Trash2 size={15} color="#EF4444" strokeWidth={2} />
                }
              </Pressable>
            </View>
          </View>
        ))
      )}

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <Pressable
        style={[stepStyles.addBtn, { borderColor: color }]}
        onPress={openAdd}
      >
        <Plus size={18} color={color} strokeWidth={2.5} />
        <Text style={[stepStyles.addBtnText, { color }]}>Add Education</Text>
      </Pressable>
    </View>
  );
}

// ── Step 5: Work Experience ───────────────────────────────────────────────────

type ExpForm = {
  id?: string;
  company: string;
  position: string;
  employment_type: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  responsibilities: string;
  achievements: string;
};

type ExpErrors = {
  company?: string;
  position?: string;
  start_date?: string;
  end_date?: string;
};

const EMPTY_EXP: ExpForm = {
  company: '', position: '', employment_type: '',
  start_date: '', end_date: '', is_current: false,
  responsibilities: '', achievements: '',
};

const EMP_TYPE_OPTIONS = [
  { value: 'full_time',  label: 'Full-time' },
  { value: 'part_time',  label: 'Part-time' },
  { value: 'contract',   label: 'Contract' },
  { value: 'internship', label: 'Internship' },
] as const;

function StepExperience({ color }: { color: string }) {
  const { data: records = [], isLoading } = useWorkExperience();
  const saveExp   = useSaveWorkExperience();
  const deleteExp = useDeleteWorkExperience();

  const [form,     setForm]     = useState<ExpForm | null>(null);
  const [errors,   setErrors]   = useState<ExpErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_EXP }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((rec: ExpForm) => { setForm({ ...rec }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);

  const set = useCallback(<K extends keyof ExpForm>(key: K, val: ExpForm[K]) => {
    setForm((f) => f ? { ...f, [key]: val } : f);
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: ExpErrors = {};
    if (!form.company.trim())  next.company  = 'Company is required.';
    if (!form.position.trim()) next.position = 'Position is required.';
    if (form.start_date && !/^\d{4}-\d{2}$/.test(form.start_date))
      next.start_date = 'Use YYYY-MM format (e.g. 2021-03).';
    if (!form.is_current && form.end_date && !/^\d{4}-\d{2}$/.test(form.end_date))
      next.end_date = 'Use YYYY-MM format (e.g. 2023-12).';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  // Convert YYYY-MM to YYYY-MM-01 for Postgres date columns
  const toDbDate = (val: string) => {
    if (!val) return null;
    return /^\d{4}-\d{2}$/.test(val) ? `${val}-01` : val;
  };

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveExp.mutateAsync({
        id:               form.id,
        company:          form.company.trim(),
        position:         form.position.trim(),
        employment_type:  form.employment_type || null,
        start_date:       toDbDate(form.start_date.trim()),
        end_date:         form.is_current ? null : toDbDate(form.end_date.trim()),
        is_current:       form.is_current,
        responsibilities: form.responsibilities.trim() || null,
        achievements:     form.achievements.trim()     || null,
      });
      closeForm();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveExp, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      await deleteExp.mutateAsync(id);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  }, [deleteExp]);

  // ── Form view ──
  if (form !== null) {
    return (
      <View style={stepStyles.root}>
        <StepHeader
          icon={Briefcase}
          color={color}
          title={form.id ? 'Edit Experience' : 'Add Experience'}
          subtitle="Describe your professional role."
        />

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Role</Text>
          <Field
            label="Company"
            required
            value={form.company}
            onChangeText={(t) => set('company', t)}
            placeholder="e.g. Andela Rwanda"
            autoCapitalize="words"
            error={errors.company}
          />
          <Field
            label="Position"
            required
            value={form.position}
            onChangeText={(t) => set('position', t)}
            placeholder="e.g. Software Engineer"
            autoCapitalize="words"
            error={errors.position}
          />
          <View style={stepStyles.fieldWrap}>
            <Text style={stepStyles.label}>Employment Type</Text>
            <View style={stepStyles.chipRow}>
              {EMP_TYPE_OPTIONS.map((opt) => {
                const active = form.employment_type === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                    onPress={() => set('employment_type', active ? '' : opt.value)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                  >
                    <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Dates</Text>
          <View style={stepStyles.row}>
            <View style={{ flex: 1 }}>
              <MonthYearPicker
                label="Start Date"
                value={form.start_date}
                onChange={(v) => set('start_date', v)}
                error={errors.start_date}
              />
            </View>
            {!form.is_current && (
              <View style={{ flex: 1 }}>
                <MonthYearPicker
                  label="End Date"
                  value={form.end_date}
                  onChange={(v) => set('end_date', v)}
                  error={errors.end_date}
                />
              </View>
            )}
          </View>
          <View style={stepStyles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={stepStyles.label}>Currently Working Here</Text>
              <Text style={stepStyles.fieldHint}>Hides the end date field.</Text>
            </View>
            <Switch
              value={form.is_current}
              onValueChange={(v) => set('is_current', v)}
              trackColor={{ false: '#E2E8F0', true: color + '60' }}
              thumbColor={form.is_current ? color : '#94A3B8'}
            />
          </View>
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Details</Text>
          <Field
            label="Responsibilities"
            value={form.responsibilities}
            onChangeText={(t) => set('responsibilities', t)}
            placeholder="e.g. Built and maintained REST APIs, led a team of 3 engineers..."
            multiline
            maxLength={1000}
          />
          <Field
            label="Achievements"
            value={form.achievements}
            onChangeText={(t) => set('achievements', t)}
            placeholder="e.g. Reduced API response time by 40%, shipped 3 major features..."
            multiline
            maxLength={1000}
          />
        </View>

        {apiError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{apiError}</Text>
          </View>
        ) : null}

        <View style={stepStyles.row}>
          <Pressable style={[stepStyles.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <X size={16} color="#64748B" strokeWidth={2} />
            <Text style={stepStyles.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              stepStyles.saveBtn,
              { backgroundColor: color, flex: 2 },
              saveExp.isPending && stepStyles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={saveExp.isPending}
          >
            {saveExp.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={stepStyles.saveBtnText}>Save Experience</Text></>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  // ── List view ──
  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Briefcase}
        color={color}
        title="Work Experience"
        subtitle="Add your professional history."
      />

      {isLoading ? (
        <View style={stepStyles.card}><ActivityIndicator color={color} /></View>
      ) : records.length === 0 ? (
        <View style={stepStyles.emptyCard}>
          <Briefcase size={36} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={stepStyles.emptyTitle}>No experience added yet</Text>
          <Text style={stepStyles.emptyHint}>Add your work history to stand out to employers.</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={stepStyles.recordCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={stepStyles.recordTitle}>{rec.position}</Text>
              <Text style={stepStyles.recordSub}>{rec.company}{rec.employment_type ? ` · ${rec.employment_type.replace('_', '-')}` : ''}</Text>
              <Text style={stepStyles.recordMeta}>
                {rec.start_date ?? '?'} – {rec.is_current ? 'Present' : (rec.end_date ?? '?')}
              </Text>
            </View>
            <View style={stepStyles.recordActions}>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => openEdit(rec as unknown as ExpForm)}
                hitSlop={6}
              >
                <Pencil size={15} color="#2563EB" strokeWidth={2} />
              </Pressable>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => handleDelete(rec.id)}
                disabled={deleting === rec.id}
                hitSlop={6}
              >
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Trash2 size={15} color="#EF4444" strokeWidth={2} />
                }
              </Pressable>
            </View>
          </View>
        ))
      )}

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <Pressable style={[stepStyles.addBtn, { borderColor: color }]} onPress={openAdd}>
        <Plus size={18} color={color} strokeWidth={2.5} />
        <Text style={[stepStyles.addBtnText, { color }]}>Add Experience</Text>
      </Pressable>
    </View>
  );
}

// ── Step 6: Skills ────────────────────────────────────────────────────────────

const SKILL_LEVEL_OPTIONS = [
  { value: 'beginner',     label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced',     label: 'Advanced' },
  { value: 'expert',       label: 'Expert' },
] as const;

type SkillForm = { id?: string; name: string; level: string; isPrimary: boolean };
type SkillFormErrors = { name?: string; level?: string };

const EMPTY_SKILL: SkillForm = { name: '', level: 'intermediate', isPrimary: false };

const LEVEL_COLOR: Record<string, string> = {
  beginner:     '#F59E0B',
  intermediate: '#3B82F6',
  advanced:     '#8B5CF6',
  expert:       '#10B981',
};

function StepSkills({ color }: { color: string }) {
  const { data: skills = [], isLoading } = useUserSkills();
  const addSkill    = useAddSkill();
  const updateSkill = useUpdateSkill();
  const deleteSkill = useDeleteSkill();

  const [form,     setForm]     = useState<SkillForm | null>(null); // null = list view
  const [errors,   setErrors]   = useState<SkillFormErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd  = useCallback(() => { setForm({ ...EMPTY_SKILL }); setErrors({}); setApiError(''); }, []);
  const openEdit = useCallback((sk: SkillForm) => {
    setForm({ id: sk.id, name: sk.name, level: sk.level, isPrimary: sk.isPrimary });
    setErrors({});
    setApiError('');
  }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);

  const set = useCallback(<K extends keyof SkillForm>(key: K, val: SkillForm[K]) => {
    setForm((f) => f ? { ...f, [key]: val } : f);
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: SkillFormErrors = {};
    if (!form.name.trim()) next.name = 'Skill name is required.';
    else if (form.name.trim().length < 2) next.name = 'Must be at least 2 characters.';
    else if (form.name.trim().length > 60) next.name = 'Must be 60 characters or less.';
    if (!form.level) next.level = 'Select a proficiency level.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      if (form.id) {
        // Edit existing skill
        await updateSkill.mutateAsync({
          id:        form.id,
          name:      form.name.trim(),
          level:     form.level,
          isPrimary: form.isPrimary,
        });
      } else {
        // Add new skill
        await addSkill.mutateAsync({
          name:      form.name.trim(),
          level:     form.level,
          isPrimary: form.isPrimary,
        });
      }
      closeForm();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, addSkill, updateSkill, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      await deleteSkill.mutateAsync(id);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  }, [deleteSkill]);

  const isPending = addSkill.isPending || updateSkill.isPending;

  // ── Add / Edit form view ──
  if (form !== null) {
    const isEdit = !!form.id;
    return (
      <View style={stepStyles.root}>
        <StepHeader
          icon={Wrench}
          color={color}
          title={isEdit ? 'Edit Skill' : 'Add Skill'}
          subtitle="Name the skill and rate your proficiency."
        />

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Skill</Text>
          <Field
            label="Skill Name"
            required
            value={form.name}
            onChangeText={(t) => set('name', t)}
            placeholder="e.g. React Native, Figma, Python"
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={60}
            error={errors.name}
          />
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Proficiency Level</Text>
          {errors.level ? <Text style={stepStyles.fieldError}>{errors.level}</Text> : null}
          <View style={stepStyles.chipRow}>
            {SKILL_LEVEL_OPTIONS.map((opt) => {
              const active = form.level === opt.value;
              const lvlColor = LEVEL_COLOR[opt.value] ?? color;
              return (
                <Pressable
                  key={opt.value}
                  style={[
                    stepStyles.chip,
                    active && { backgroundColor: lvlColor, borderColor: lvlColor },
                  ]}
                  onPress={() => set('level', opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                >
                  <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={stepStyles.card}>
          <View style={stepStyles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={stepStyles.label}>Primary Skill</Text>
              <Text style={stepStyles.fieldHint}>Highlighted on your profile and applications.</Text>
            </View>
            <Switch
              value={form.isPrimary}
              onValueChange={(v) => set('isPrimary', v)}
              trackColor={{ false: '#E2E8F0', true: color + '60' }}
              thumbColor={form.isPrimary ? color : '#94A3B8'}
            />
          </View>
        </View>

        {apiError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{apiError}</Text>
          </View>
        ) : null}

        <View style={stepStyles.row}>
          <Pressable style={[stepStyles.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <X size={16} color="#64748B" strokeWidth={2} />
            <Text style={stepStyles.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              stepStyles.saveBtn,
              { backgroundColor: color, flex: 2 },
              isPending && stepStyles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={isPending}
          >
            {isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={stepStyles.saveBtnText}>{isEdit ? 'Update Skill' : 'Add Skill'}</Text></>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  // ── List view ──
  const primarySkills = skills.filter((s) => s.is_primary);
  const otherSkills   = skills.filter((s) => !s.is_primary);
  const meetsMinimum  = skills.length >= 3;

  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Wrench}
        color={color}
        title="Skills"
        subtitle="Add at least 3 skills to unlock job applications."
      />

      {/* Progress indicator */}
      <View style={[stepStyles.card, { gap: 8 }]}>
        <View style={stepStyles.summaryProgressTrack}>
          <View
            style={[
              stepStyles.summaryProgressFill,
              {
                width: `${Math.min((skills.length / 3) * 100, 100)}%` as any,
                backgroundColor: meetsMinimum ? '#22C55E' : skills.length > 0 ? '#F59E0B' : '#E2E8F0',
              },
            ]}
          />
        </View>
        <Text style={[stepStyles.summaryProgressLabel, { color: meetsMinimum ? '#22C55E' : '#F59E0B' }]}>
          {meetsMinimum
            ? `✓ Minimum met — ${skills.length} skill${skills.length !== 1 ? 's' : ''} added`
            : `${skills.length}/3 minimum skills`}
        </Text>
      </View>

      {isLoading ? (
        <View style={stepStyles.card}><ActivityIndicator color={color} /></View>
      ) : skills.length === 0 ? (
        <View style={stepStyles.emptyCard}>
          <Wrench size={36} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={stepStyles.emptyTitle}>No skills added yet</Text>
          <Text style={stepStyles.emptyHint}>Add at least 3 skills to be eligible to apply for jobs.</Text>
        </View>
      ) : (
        <>
          {primarySkills.length > 0 && (
            <View style={stepStyles.card}>
              <Text style={stepStyles.cardSectionLabel}>Primary Skills</Text>
              <View style={stepStyles.chipRow}>
                {primarySkills.map((sk) => {
                  const lvlColor = LEVEL_COLOR[sk.level] ?? color;
                  return (
                    <View
                      key={sk.id}
                      style={[stepStyles.skillTag, { borderColor: lvlColor, backgroundColor: lvlColor + '15' }]}
                    >
                      <Pressable
                        onPress={() => openEdit({ id: sk.id, name: sk.name, level: sk.level, isPrimary: sk.is_primary })}
                        hitSlop={4}
                      >
                        <Text style={[stepStyles.skillTagName, { color: '#0F172A' }]}>{sk.name}</Text>
                      </Pressable>
                      <Text style={[stepStyles.skillTagLevel, { color: lvlColor }]}>{sk.level}</Text>
                      <Pressable
                        onPress={() => handleDelete(sk.id)}
                        disabled={deleting === sk.id}
                        hitSlop={6}
                        style={stepStyles.skillTagDelete}
                      >
                        {deleting === sk.id
                          ? <ActivityIndicator size="small" color={lvlColor} />
                          : <X size={12} color="#94A3B8" strokeWidth={2.5} />
                        }
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {otherSkills.length > 0 && (
            <View style={stepStyles.card}>
              <Text style={stepStyles.cardSectionLabel}>Other Skills</Text>
              <View style={stepStyles.chipRow}>
                {otherSkills.map((sk) => {
                  const lvlColor = LEVEL_COLOR[sk.level] ?? color;
                  return (
                    <View
                      key={sk.id}
                      style={[stepStyles.skillTag, { borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' }]}
                    >
                      <Pressable
                        onPress={() => openEdit({ id: sk.id, name: sk.name, level: sk.level, isPrimary: sk.is_primary })}
                        hitSlop={4}
                      >
                        <Text style={[stepStyles.skillTagName, { color: '#334155' }]}>{sk.name}</Text>
                      </Pressable>
                      <Text style={[stepStyles.skillTagLevel, { color: lvlColor }]}>{sk.level}</Text>
                      <Pressable
                        onPress={() => handleDelete(sk.id)}
                        disabled={deleting === sk.id}
                        hitSlop={6}
                        style={stepStyles.skillTagDelete}
                      >
                        {deleting === sk.id
                          ? <ActivityIndicator size="small" color="#94A3B8" />
                          : <X size={12} color="#94A3B8" strokeWidth={2.5} />
                        }
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </>
      )}

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <Pressable style={[stepStyles.addBtn, { borderColor: color }]} onPress={openAdd}>
        <Plus size={18} color={color} strokeWidth={2.5} />
        <Text style={[stepStyles.addBtnText, { color }]}>Add Skill</Text>
      </Pressable>
    </View>
  );
}

// ── Step 7: Documents ─────────────────────────────────────────────────────────

function StepDocuments({ color, profile }: {
  color: string;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
}) {
  const uploadAvatar = useUploadAvatar();
  const uploadCV     = useUploadCV();

  // Local preview URIs — fall back to existing profile values
  const [avatarUri, setAvatarUri] = useState<string | null>(profile?.avatar_url ?? null);
  const [cvName,    setCvName]    = useState<string | null>(
    profile?.cv_url ? decodeURIComponent(profile.cv_url.split('/').pop() ?? 'CV uploaded') : null
  );

  const [avatarError, setAvatarError] = useState('');
  const [cvError,     setCvError]     = useState('');

  // ── Avatar: camera ──
  const pickFromCamera = useCallback(async () => {
    setAvatarError('');
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setAvatarError('Camera permission is required.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const mime  = asset.mimeType ?? 'image/jpeg';
    if (!mime.startsWith('image/')) {
      setAvatarError('Only image files are allowed.');
      return;
    }
    try {
      const url = await uploadAvatar.mutateAsync({
        uri:      asset.uri,
        fileName: asset.fileName ?? `avatar_${Date.now()}.jpg`,
        mimeType: mime,
      });
      setAvatarUri(url);
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }, [uploadAvatar]);

  // ── Avatar: gallery ──
  const pickFromGallery = useCallback(async () => {
    setAvatarError('');
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setAvatarError('Photo library permission is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const mime  = asset.mimeType ?? 'image/jpeg';
    if (!mime.startsWith('image/')) {
      setAvatarError('Only image files are allowed.');
      return;
    }
    try {
      const url = await uploadAvatar.mutateAsync({
        uri:      asset.uri,
        fileName: asset.fileName ?? `avatar_${Date.now()}.jpg`,
        mimeType: mime,
      });
      setAvatarUri(url);
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }, [uploadAvatar]);

  // ── CV: document picker ──
  const pickCV = useCallback(async () => {
    setCvError('');
    const result = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const mime  = asset.mimeType ?? 'application/pdf';
    const allowed = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (!allowed.includes(mime)) {
      setCvError('Only PDF or Word documents (.pdf, .doc, .docx) are allowed.');
      return;
    }
    try {
      await uploadCV.mutateAsync({
        uri:      asset.uri,
        fileName: asset.name,
        mimeType: mime,
      });
      setCvName(asset.name);
    } catch (err: unknown) {
      setCvError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }, [uploadCV]);

  const avatarUploading = uploadAvatar.isPending;
  const cvUploading     = uploadCV.isPending;

  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Upload}
        color={color}
        title="Documents"
        subtitle="Both are required before you can apply for jobs."
      />

      {/* ── Profile Photo ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Profile Photo</Text>
        <Text style={stepStyles.cardSectionHint}>
          A clear headshot helps employers recognise you. JPG or PNG.
        </Text>

        {/* Avatar preview */}
        <View style={stepStyles.avatarRow}>
          <View style={[
            stepStyles.avatarCircle,
            avatarUri && { borderColor: color, borderWidth: 2 },
          ]}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={stepStyles.avatarImage} />
            ) : (
              <User size={36} color="#CBD5E1" strokeWidth={1.5} />
            )}
            {avatarUploading && (
              <View style={stepStyles.avatarOverlay}>
                <ActivityIndicator color="#fff" size="small" />
              </View>
            )}
          </View>

          <View style={{ flex: 1, gap: 8 }}>
            <Pressable
              style={[stepStyles.docPickerBtn, { borderColor: color }, avatarUploading && stepStyles.saveBtnDisabled]}
              onPress={pickFromGallery}
              disabled={avatarUploading}
            >
              {avatarUploading
                ? <><ActivityIndicator size="small" color={color} /><Text style={[stepStyles.docPickerText, { color }]}>Uploading…</Text></>
                : <><Upload size={15} color={color} strokeWidth={2} /><Text style={[stepStyles.docPickerText, { color }]}>Choose from Gallery</Text></>
              }
            </Pressable>
            <Pressable
              style={[stepStyles.docPickerBtn, { borderColor: '#64748B' }, avatarUploading && stepStyles.saveBtnDisabled]}
              onPress={pickFromCamera}
              disabled={avatarUploading}
            >
              <Upload size={15} color="#64748B" strokeWidth={2} />
              <Text style={[stepStyles.docPickerText, { color: '#64748B' }]}>Take a Photo</Text>
            </Pressable>
          </View>
        </View>

        {avatarUri && !avatarUploading && (
          <View style={stepStyles.uploadedBadge}>
            <Check size={13} color="#16A34A" strokeWidth={3} />
            <Text style={stepStyles.uploadedBadgeText}>Profile photo uploaded</Text>
          </View>
        )}
        {avatarError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{avatarError}</Text>
          </View>
        ) : null}
      </View>

      {/* ── CV / Resume ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>CV / Resume</Text>
        <Text style={stepStyles.cardSectionHint}>
          Accepted formats: PDF, DOC, DOCX. Max recommended size: 5 MB.
        </Text>

        <Pressable
          style={[
            stepStyles.cvPickerArea,
            cvName && { borderColor: color, borderStyle: 'solid' },
            cvUploading && stepStyles.saveBtnDisabled,
          ]}
          onPress={pickCV}
          disabled={cvUploading}
        >
          {cvUploading ? (
            <>
              <ActivityIndicator color={color} size="large" />
              <Text style={[stepStyles.cvPickerLabel, { color }]}>Uploading CV…</Text>
              <Text style={stepStyles.cvPickerHint}>Please wait</Text>
            </>
          ) : cvName ? (
            <>
              <View style={[stepStyles.cvIconWrap, { backgroundColor: color + '18' }]}>
                <Award size={28} color={color} strokeWidth={1.5} />
              </View>
              <Text style={[stepStyles.cvPickerLabel, { color: '#0F172A' }]} numberOfLines={2}>{cvName}</Text>
              <Text style={[stepStyles.cvPickerHint, { color }]}>Tap to replace</Text>
            </>
          ) : (
            <>
              <View style={stepStyles.cvIconWrap}>
                <Upload size={28} color="#94A3B8" strokeWidth={1.5} />
              </View>
              <Text style={stepStyles.cvPickerLabel}>Tap to upload your CV</Text>
              <Text style={stepStyles.cvPickerHint}>PDF, DOC or DOCX</Text>
            </>
          )}
        </Pressable>

        {cvName && !cvUploading && (
          <View style={stepStyles.uploadedBadge}>
            <Check size={13} color="#16A34A" strokeWidth={3} />
            <Text style={stepStyles.uploadedBadgeText}>CV uploaded successfully</Text>
          </View>
        )}
        {cvError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{cvError}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ── Step 8: Certificates ──────────────────────────────────────────────────────

type CertForm = {
  id?: string;
  title: string;
  issuing_organization: string;
  issue_date: string;
  expiration_date: string;
  credential_id: string;
};

type CertErrors = {
  title?: string;
  issuing_organization?: string;
  issue_date?: string;
  expiration_date?: string;
};

const EMPTY_CERT: CertForm = {
  title: '', issuing_organization: '',
  issue_date: '', expiration_date: '', credential_id: '',
};

function StepCertificates({ color }: { color: string }) {
  const { data: records = [], isLoading } = useCertificates();
  const saveCert   = useSaveCertificate();
  const deleteCert = useDeleteCertificate();

  const [form,     setForm]     = useState<CertForm | null>(null);
  const [errors,   setErrors]   = useState<CertErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_CERT }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((rec: CertForm) => { setForm({ ...rec }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);

  const set = useCallback(<K extends keyof CertForm>(key: K, val: CertForm[K]) => {
    setForm((f) => f ? { ...f, [key]: val } : f);
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const DATE_RE = /^\d{4}-\d{2}(-\d{2})?$/;

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: CertErrors = {};
    if (!form.title.trim())
      next.title = 'Certificate title is required.';
    if (!form.issuing_organization.trim())
      next.issuing_organization = 'Issuing organization is required.';
    if (form.issue_date && !DATE_RE.test(form.issue_date))
      next.issue_date = 'Use YYYY-MM or YYYY-MM-DD format.';
    if (form.expiration_date && !DATE_RE.test(form.expiration_date))
      next.expiration_date = 'Use YYYY-MM or YYYY-MM-DD format.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveCert.mutateAsync({
        id:                   form.id,
        title:                form.title.trim(),
        issuing_organization: form.issuing_organization.trim(),
        issue_date:           form.issue_date.trim()       || null,
        expiration_date:      form.expiration_date.trim()  || null,
        credential_id:        form.credential_id.trim()    || null,
      });
      closeForm();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveCert, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      await deleteCert.mutateAsync(id);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  }, [deleteCert]);

  // ── Form view ──
  if (form !== null) {
    return (
      <View style={stepStyles.root}>
        <StepHeader
          icon={Award}
          color={color}
          title={form.id ? 'Edit Certificate' : 'Add Certificate'}
          subtitle="Fill in your certification details."
        />

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Certificate</Text>
          <Field
            label="Title"
            required
            value={form.title}
            onChangeText={(t) => set('title', t)}
            placeholder="e.g. AWS Certified Solutions Architect"
            autoCapitalize="words"
            error={errors.title}
          />
          <Field
            label="Issuing Organization"
            required
            value={form.issuing_organization}
            onChangeText={(t) => set('issuing_organization', t)}
            placeholder="e.g. Amazon Web Services"
            autoCapitalize="words"
            error={errors.issuing_organization}
          />
          <Field
            label="Credential ID"
            value={form.credential_id}
            onChangeText={(t) => set('credential_id', t)}
            placeholder="e.g. ABC-123-XYZ"
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Dates</Text>
          <Text style={stepStyles.cardSectionHint}>Use YYYY-MM or YYYY-MM-DD format.</Text>
          <View style={stepStyles.row}>
            <View style={{ flex: 1 }}>
              <Field
                label="Issue Date"
                value={form.issue_date}
                onChangeText={(t) => set('issue_date', t)}
                placeholder="2023-06"
                keyboardType="numeric"
                maxLength={10}
                error={errors.issue_date}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Field
                label="Expiry Date"
                value={form.expiration_date}
                onChangeText={(t) => set('expiration_date', t)}
                placeholder="2026-06"
                keyboardType="numeric"
                maxLength={10}
                hint="Leave blank if no expiry."
                error={errors.expiration_date}
              />
            </View>
          </View>
        </View>

        {apiError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{apiError}</Text>
          </View>
        ) : null}

        <View style={stepStyles.row}>
          <Pressable style={[stepStyles.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <X size={16} color="#64748B" strokeWidth={2} />
            <Text style={stepStyles.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              stepStyles.saveBtn,
              { backgroundColor: color, flex: 2 },
              saveCert.isPending && stepStyles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={saveCert.isPending}
          >
            {saveCert.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={stepStyles.saveBtnText}>Save Certificate</Text></>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  // ── List view ──
  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Award}
        color={color}
        title="Certificates"
        subtitle="Add your professional certifications."
      />

      {isLoading ? (
        <View style={stepStyles.card}><ActivityIndicator color={color} /></View>
      ) : records.length === 0 ? (
        <View style={stepStyles.emptyCard}>
          <Award size={36} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={stepStyles.emptyTitle}>No certificates added yet</Text>
          <Text style={stepStyles.emptyHint}>Certifications help you stand out from other applicants.</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={stepStyles.recordCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={stepStyles.recordTitle}>{rec.title}</Text>
              <Text style={stepStyles.recordSub}>{rec.issuing_organization}</Text>
              <Text style={stepStyles.recordMeta}>
                {rec.issue_date ?? '—'}
                {rec.expiration_date ? ` · Expires ${rec.expiration_date}` : ' · No expiry'}
              </Text>
              {rec.credential_id ? (
                <Text style={stepStyles.recordMeta}>ID: {rec.credential_id}</Text>
              ) : null}
            </View>
            <View style={stepStyles.recordActions}>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => openEdit({
                  id:                   rec.id,
                  title:                rec.title,
                  issuing_organization: rec.issuing_organization,
                  issue_date:           rec.issue_date      ?? '',
                  expiration_date:      rec.expiration_date ?? '',
                  credential_id:        rec.credential_id   ?? '',
                })}
                hitSlop={6}
              >
                <Pencil size={15} color="#2563EB" strokeWidth={2} />
              </Pressable>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => handleDelete(rec.id)}
                disabled={deleting === rec.id}
                hitSlop={6}
              >
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Trash2 size={15} color="#EF4444" strokeWidth={2} />
                }
              </Pressable>
            </View>
          </View>
        ))
      )}

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <Pressable style={[stepStyles.addBtn, { borderColor: color }]} onPress={openAdd}>
        <Plus size={18} color={color} strokeWidth={2.5} />
        <Text style={[stepStyles.addBtnText, { color }]}>Add Certificate</Text>
      </Pressable>
    </View>
  );
}

// ── Step 9: Portfolio ─────────────────────────────────────────────────────────

type PortfolioErrors = {
  portfolio_website?: string;
  github_url?: string;
  linkedin_url?: string;
  behance_url?: string;
  dribbble_url?: string;
  personal_website?: string;
};

const URL_RE = /^https?:\/\/.+\..+/;

function validateUrl(val: string): string | undefined {
  if (val === '') return undefined;
  return URL_RE.test(val) ? undefined : 'Must be a valid URL starting with http:// or https://';
}

function StepPortfolio({ color, profile, registerSave }: {
  color: string;
  draft?: Record<string, unknown>;
  save: (v: Record<string, unknown>) => void;
  profile: ReturnType<typeof useAuthStore.getState>['profile'];
  registerSave: (fn: (() => Promise<void>) | null) => void;
}) {
  const updateProfile = useUpdateProfile();
  const user          = useAuthStore((s) => s.user);

  const [portfolioWebsite, setPortfolioWebsite] = useState(profile?.portfolio_website ?? '');
  const [githubUrl,        setGithubUrl]        = useState(profile?.github_url        ?? '');
  const [linkedinUrl,      setLinkedinUrl]      = useState(profile?.linkedin_url      ?? '');
  const [behanceUrl,       setBehanceUrl]       = useState(profile?.behance_url       ?? '');
  const [dribbbleUrl,      setDribbbleUrl]      = useState(profile?.dribbble_url      ?? '');
  const [personalWebsite,  setPersonalWebsite]  = useState(profile?.personal_website  ?? '');

  const [errors,   setErrors]   = useState<PortfolioErrors>({});
  const [saved,    setSaved]    = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = useCallback((): boolean => {
    const next: PortfolioErrors = {
      portfolio_website: validateUrl(portfolioWebsite),
      github_url:        validateUrl(githubUrl),
      linkedin_url:      validateUrl(linkedinUrl),
      behance_url:       validateUrl(behanceUrl),
      dribbble_url:      validateUrl(dribbbleUrl),
      personal_website:  validateUrl(personalWebsite),
    };
    // strip undefined keys so Object.keys check works
    (Object.keys(next) as (keyof PortfolioErrors)[]).forEach(
      (k) => next[k] === undefined && delete next[k]
    );
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [portfolioWebsite, githubUrl, linkedinUrl, behanceUrl, dribbbleUrl, personalWebsite]);

  const handleSave = useCallback(async () => {
    if (!user) return;
    setApiError('');
    if (!validate()) return;
    try {
      await updateProfile.mutateAsync({
        id:                user.id,
        portfolio_website: portfolioWebsite.trim() || null,
        github_url:        githubUrl.trim()        || null,
        linkedin_url:      linkedinUrl.trim()      || null,
        behance_url:       behanceUrl.trim()       || null,
        dribbble_url:      dribbbleUrl.trim()      || null,
        personal_website:  personalWebsite.trim()  || null,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [
    user, portfolioWebsite, githubUrl, linkedinUrl,
    behanceUrl, dribbbleUrl, personalWebsite, validate, updateProfile,
  ]);

  // Register auto-save for Continue button
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { registerSave(handleSave); return () => { registerSave(null); }; }, []);

  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Globe}
        color={color}
        title="Portfolio & Links"
        subtitle="All fields are optional. Add only what you have."
      />

      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Work Profiles</Text>
        <Field
          label="Portfolio Website"
          value={portfolioWebsite}
          onChangeText={(t) => { setPortfolioWebsite(t); setErrors((e) => ({ ...e, portfolio_website: undefined })); }}
          placeholder="https://myportfolio.com"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.portfolio_website}
        />
        <Field
          label="GitHub"
          value={githubUrl}
          onChangeText={(t) => { setGithubUrl(t); setErrors((e) => ({ ...e, github_url: undefined })); }}
          placeholder="https://github.com/username"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.github_url}
        />
        <Field
          label="LinkedIn"
          value={linkedinUrl}
          onChangeText={(t) => { setLinkedinUrl(t); setErrors((e) => ({ ...e, linkedin_url: undefined })); }}
          placeholder="https://linkedin.com/in/username"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.linkedin_url}
        />
      </View>

      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Creative Profiles</Text>
        <Field
          label="Behance"
          value={behanceUrl}
          onChangeText={(t) => { setBehanceUrl(t); setErrors((e) => ({ ...e, behance_url: undefined })); }}
          placeholder="https://behance.net/username"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.behance_url}
        />
        <Field
          label="Dribbble"
          value={dribbbleUrl}
          onChangeText={(t) => { setDribbbleUrl(t); setErrors((e) => ({ ...e, dribbble_url: undefined })); }}
          placeholder="https://dribbble.com/username"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.dribbble_url}
        />
        <Field
          label="Personal Website"
          value={personalWebsite}
          onChangeText={(t) => { setPersonalWebsite(t); setErrors((e) => ({ ...e, personal_website: undefined })); }}
          placeholder="https://mysite.com"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          error={errors.personal_website}
        />
      </View>

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      {saved ? (
        <View style={stepStyles.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={stepStyles.savedBadgeText}>Links saved</Text>
        </View>
      ) : null}

    </View>
  );
}

// ── Step 10: References ───────────────────────────────────────────────────────

type RefForm = {
  id?: string;
  full_name: string;
  company: string;
  position: string;
  phone: string;
  email: string;
  relationship: string;
};

type RefErrors = {
  full_name?: string;
  email?: string;
};

const EMPTY_REF: RefForm = {
  full_name: '', company: '', position: '',
  phone: '', email: '', relationship: '',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function StepReferences({ color }: { color: string }) {
  const { data: records = [], isLoading } = useReferences();
  const saveRef   = useSaveReference();
  const deleteRef = useDeleteReference();

  const [form,     setForm]     = useState<RefForm | null>(null);
  const [errors,   setErrors]   = useState<RefErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_REF }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((rec: RefForm) => { setForm({ ...rec }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);

  const set = useCallback(<K extends keyof RefForm>(key: K, val: RefForm[K]) => {
    setForm((f) => f ? { ...f, [key]: val } : f);
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: RefErrors = {};
    if (!form.full_name.trim())
      next.full_name = 'Full name is required.';
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim()))
      next.email = 'Enter a valid email address.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveRef.mutateAsync({
        id:           form.id,
        full_name:    form.full_name.trim(),
        company:      form.company.trim()      || null,
        position:     form.position.trim()     || null,
        phone:        form.phone.trim()        || null,
        email:        form.email.trim()        || null,
        relationship: form.relationship.trim() || null,
      });
      closeForm();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveRef, closeForm]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try {
      await deleteRef.mutateAsync(id);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to delete.');
    } finally {
      setDeleting(null);
    }
  }, [deleteRef]);

  // ── Form view ──
  if (form !== null) {
    return (
      <View style={stepStyles.root}>
        <StepHeader
          icon={Users}
          color={color}
          title={form.id ? 'Edit Reference' : 'Add Reference'}
          subtitle="Someone who can vouch for your work."
        />

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Contact</Text>
          <Field
            label="Full Name"
            required
            value={form.full_name}
            onChangeText={(t) => set('full_name', t)}
            placeholder="e.g. Jane Smith"
            autoCapitalize="words"
            error={errors.full_name}
          />
          <Field
            label="Company"
            value={form.company}
            onChangeText={(t) => set('company', t)}
            placeholder="e.g. Andela Rwanda"
            autoCapitalize="words"
          />
          <Field
            label="Position"
            value={form.position}
            onChangeText={(t) => set('position', t)}
            placeholder="e.g. Engineering Manager"
            autoCapitalize="words"
          />
        </View>

        <View style={stepStyles.card}>
          <Text style={stepStyles.cardSectionLabel}>Reach</Text>
          <Field
            label="Phone"
            value={form.phone}
            onChangeText={(t) => set('phone', t)}
            placeholder="e.g. +250 788 000 000"
            keyboardType="phone-pad"
            autoCorrect={false}
          />
          <Field
            label="Email"
            value={form.email}
            onChangeText={(t) => set('email', t)}
            placeholder="e.g. jane@company.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />
          <Field
            label="Relationship"
            value={form.relationship}
            onChangeText={(t) => set('relationship', t)}
            placeholder="e.g. Former Manager, Colleague"
            autoCapitalize="words"
          />
        </View>

        {apiError ? (
          <View style={stepStyles.apiErrorBox}>
            <Text style={stepStyles.apiErrorText}>{apiError}</Text>
          </View>
        ) : null}

        <View style={stepStyles.row}>
          <Pressable style={[stepStyles.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <X size={16} color="#64748B" strokeWidth={2} />
            <Text style={stepStyles.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable
            style={[
              stepStyles.saveBtn,
              { backgroundColor: color, flex: 2 },
              saveRef.isPending && stepStyles.saveBtnDisabled,
            ]}
            onPress={handleSave}
            disabled={saveRef.isPending}
          >
            {saveRef.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={stepStyles.saveBtnText}>Save Reference</Text></>
            }
          </Pressable>
        </View>
      </View>
    );
  }

  // ── List view ──
  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Users}
        color={color}
        title="References"
        subtitle="Add people who can vouch for your work."
      />

      {isLoading ? (
        <View style={stepStyles.card}><ActivityIndicator color={color} /></View>
      ) : records.length === 0 ? (
        <View style={stepStyles.emptyCard}>
          <Users size={36} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={stepStyles.emptyTitle}>No references added yet</Text>
          <Text style={stepStyles.emptyHint}>References help employers verify your background.</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={stepStyles.recordCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={stepStyles.recordTitle}>{rec.full_name}</Text>
              {(rec.position || rec.company) ? (
                <Text style={stepStyles.recordSub}>
                  {[rec.position, rec.company].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
              {rec.relationship ? (
                <Text style={stepStyles.recordMeta}>{rec.relationship}</Text>
              ) : null}
              {(rec.phone || rec.email) ? (
                <Text style={stepStyles.recordMeta}>
                  {[rec.phone, rec.email].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
            </View>
            <View style={stepStyles.recordActions}>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => openEdit({
                  id:           rec.id,
                  full_name:    rec.full_name,
                  company:      rec.company      ?? '',
                  position:     rec.position     ?? '',
                  phone:        rec.phone        ?? '',
                  email:        rec.email        ?? '',
                  relationship: rec.relationship ?? '',
                })}
                hitSlop={6}
              >
                <Pencil size={15} color="#2563EB" strokeWidth={2} />
              </Pressable>
              <Pressable
                style={stepStyles.recordActionBtn}
                onPress={() => handleDelete(rec.id)}
                disabled={deleting === rec.id}
                hitSlop={6}
              >
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Trash2 size={15} color="#EF4444" strokeWidth={2} />
                }
              </Pressable>
            </View>
          </View>
        ))
      )}

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      <Pressable style={[stepStyles.addBtn, { borderColor: color }]} onPress={openAdd}>
        <Plus size={18} color={color} strokeWidth={2.5} />
        <Text style={[stepStyles.addBtnText, { color }]}>Add Reference</Text>
      </Pressable>
    </View>
  );
}

// ── Step 11: Job Preferences ──────────────────────────────────────────────────

const INDUSTRY_OPTIONS = [
  'Technology', 'Finance', 'Healthcare', 'Education', 'Construction',
  'Retail', 'Hospitality', 'Manufacturing', 'Agriculture', 'Media',
  'NGO / Non-profit', 'Government', 'Transport & Logistics', 'Other',
];

const CATEGORY_OPTIONS = [
  'Software Development', 'Design & Creative', 'Marketing', 'Sales',
  'Customer Service', 'Finance & Accounting', 'Human Resources',
  'Project Management', 'Engineering', 'Data & Analytics',
  'Legal', 'Operations', 'Teaching & Training', 'Other',
];

const JOB_TYPE_OPTIONS = [
  { value: 'full_time',  label: 'Full-time' },
  { value: 'part_time',  label: 'Part-time' },
  { value: 'contract',   label: 'Contract' },
  { value: 'temporary',  label: 'Temporary' },
  { value: 'internship', label: 'Internship' },
];

const WORK_ARRANGEMENT_OPTIONS = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'onsite', label: 'On-site' },
];

const AVAILABILITY_OPTIONS = [
  { value: 'immediate',  label: 'Immediately' },
  { value: '2_weeks',    label: '2 Weeks' },
  { value: '1_month',    label: '1 Month' },
  { value: 'negotiable', label: 'Negotiable' },
];

type PrefErrors = {
  preferred_industries?: string;
  preferred_categories?: string;
  preferred_job_types?: string;
  preferred_work_arrangements?: string;
  availability?: string;
  salary?: string;
};

function toggleItem(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

function StepPreferences({ color, registerSave }: { color: string; registerSave: (fn: (() => Promise<void>) | null) => void }) {
  const { data: existing } = useJobPreferences();
  const savePrefs = useSaveJobPreferences();

  const [industries,    setIndustries]    = useState<string[]>([]);
  const [categories,    setCategories]    = useState<string[]>([]);
  const [jobTypes,      setJobTypes]      = useState<string[]>([]);
  const [arrangements,  setArrangements]  = useState<string[]>([]);
  const [locations,     setLocations]     = useState<string[]>([]);
  const [locationInput, setLocationInput] = useState('');
  const [salaryMin,     setSalaryMin]     = useState('');
  const [salaryMax,     setSalaryMax]     = useState('');
  const [currency,      setCurrency]      = useState('USD');
  const [availability,  setAvailability]  = useState('');
  const [relocate,      setRelocate]      = useState(false);
  const [seeded,        setSeeded]        = useState(false);

  // Seed form once existing preferences load from DB
  useEffect(() => {
    if (existing && !seeded) {
      setIndustries(existing.preferred_industries ?? []);
      setCategories(existing.preferred_categories ?? []);
      setJobTypes(existing.preferred_job_types ?? []);
      setArrangements(existing.preferred_work_arrangements ?? []);
      setLocations(existing.preferred_locations ?? []);
      setSalaryMin(existing.salary_min != null ? String(existing.salary_min) : '');
      setSalaryMax(existing.salary_max != null ? String(existing.salary_max) : '');
      setCurrency(existing.salary_currency ?? 'USD');
      setAvailability(existing.availability ?? '');
      setRelocate(existing.willing_to_relocate ?? false);
      setSeeded(true);
    }
  }, [existing, seeded]);

  const [errors,   setErrors]   = useState<PrefErrors>({});
  const [saved,    setSaved]    = useState(false);
  const [apiError, setApiError] = useState('');

  const addLocation = useCallback(() => {
    const val = locationInput.trim();
    if (!val || locations.includes(val)) return;
    setLocations((prev) => [...prev, val]);
    setLocationInput('');
  }, [locationInput, locations]);

  const removeLocation = useCallback((loc: string) => {
    setLocations((prev) => prev.filter((l) => l !== loc));
  }, []);

  const validate = useCallback((): boolean => {
    const next: PrefErrors = {};
    if (industries.length === 0)   next.preferred_industries        = 'Select at least one industry.';
    if (categories.length === 0)   next.preferred_categories        = 'Select at least one category.';
    if (jobTypes.length === 0)     next.preferred_job_types         = 'Select at least one job type.';
    if (arrangements.length === 0) next.preferred_work_arrangements = 'Select at least one arrangement.';
    if (!availability)             next.availability                = 'Select your availability.';
    if (salaryMin !== '' && salaryMax !== '' && Number(salaryMin) > Number(salaryMax))
      next.salary = 'Minimum salary cannot exceed maximum.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [industries, categories, jobTypes, arrangements, availability, salaryMin, salaryMax]);

  const handleSave = useCallback(async () => {
    setApiError('');
    if (!validate()) return;
    try {
      await savePrefs.mutateAsync({
        preferred_industries:        industries,
        preferred_categories:        categories,
        preferred_job_types:         jobTypes,
        preferred_work_arrangements: arrangements,
        preferred_locations:         locations,
        salary_min:                  salaryMin !== '' ? Number(salaryMin) : undefined,
        salary_max:                  salaryMax !== '' ? Number(salaryMax) : undefined,
        salary_currency:             currency,
        availability:                availability as 'immediate' | '2_weeks' | '1_month' | 'negotiable',
        willing_to_relocate:         relocate,
        is_completed:                true,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [industries, categories, jobTypes, arrangements, locations, salaryMin, salaryMax, currency, availability, relocate, validate, savePrefs]);

  // Register auto-save for Continue button
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { registerSave(handleSave); return () => { registerSave(null); }; }, []);

  return (
    <View style={stepStyles.root}>
      <StepHeader
        icon={Settings}
        color={color}
        title="Job Preferences"
        subtitle="Required to apply. Tell employers what you are looking for."
      />

      {/* ── Industries ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Industries</Text>
        <Text style={stepStyles.cardSectionHint}>Select all that apply.</Text>
        {errors.preferred_industries ? <Text style={stepStyles.fieldError}>{errors.preferred_industries}</Text> : null}
        <View style={stepStyles.chipRow}>
          {INDUSTRY_OPTIONS.map((opt) => {
            const active = industries.includes(opt);
            return (
              <Pressable
                key={opt}
                style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => { setIndustries((p) => toggleItem(p, opt)); setErrors((e) => ({ ...e, preferred_industries: undefined })); }}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Categories ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Job Categories</Text>
        <Text style={stepStyles.cardSectionHint}>Select all that apply.</Text>
        {errors.preferred_categories ? <Text style={stepStyles.fieldError}>{errors.preferred_categories}</Text> : null}
        <View style={stepStyles.chipRow}>
          {CATEGORY_OPTIONS.map((opt) => {
            const active = categories.includes(opt);
            return (
              <Pressable
                key={opt}
                style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => { setCategories((p) => toggleItem(p, opt)); setErrors((e) => ({ ...e, preferred_categories: undefined })); }}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Job Types ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Job Types</Text>
        {errors.preferred_job_types ? <Text style={stepStyles.fieldError}>{errors.preferred_job_types}</Text> : null}
        <View style={stepStyles.chipRow}>
          {JOB_TYPE_OPTIONS.map((opt) => {
            const active = jobTypes.includes(opt.value);
            return (
              <Pressable
                key={opt.value}
                style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => { setJobTypes((p) => toggleItem(p, opt.value)); setErrors((e) => ({ ...e, preferred_job_types: undefined })); }}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Work Arrangements ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Work Arrangement</Text>
        {errors.preferred_work_arrangements ? <Text style={stepStyles.fieldError}>{errors.preferred_work_arrangements}</Text> : null}
        <View style={stepStyles.chipRow}>
          {WORK_ARRANGEMENT_OPTIONS.map((opt) => {
            const active = arrangements.includes(opt.value);
            return (
              <Pressable
                key={opt.value}
                style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => { setArrangements((p) => toggleItem(p, opt.value)); setErrors((e) => ({ ...e, preferred_work_arrangements: undefined })); }}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Preferred Locations ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Preferred Locations</Text>
        <Text style={stepStyles.cardSectionHint}>Optional. Type a city or country and press Add.</Text>
        <View style={stepStyles.locationInputRow}>
          <View style={{ flex: 1 }}>
            <Field
              label=""
              value={locationInput}
              onChangeText={setLocationInput}
              placeholder="e.g. Kigali, Rwanda"
              autoCapitalize="words"
              onSubmitEditing={addLocation}
              returnKeyType="done"
            />
          </View>
          <Pressable style={[stepStyles.locationAddBtn, { backgroundColor: color }]} onPress={addLocation}>
            <Plus size={18} color="#fff" strokeWidth={2.5} />
          </Pressable>
        </View>
        {locations.length > 0 && (
          <View style={stepStyles.chipRow}>
            {locations.map((loc) => (
              <Pressable
                key={loc}
                style={[stepStyles.chip, { backgroundColor: color + '18', borderColor: color + '40' }]}
                onPress={() => removeLocation(loc)}
              >
                <Text style={[stepStyles.chipText, { color }]}>{loc}</Text>
                <X size={12} color={color} strokeWidth={2.5} />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* ── Salary ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Salary Expectation</Text>
        <Text style={stepStyles.cardSectionHint}>Optional. Monthly figures in your chosen currency.</Text>
        {errors.salary ? <Text style={stepStyles.fieldError}>{errors.salary}</Text> : null}
        <View style={stepStyles.row}>
          <View style={{ flex: 1 }}>
            <Field
              label="Minimum"
              value={salaryMin}
              onChangeText={(t) => { setSalaryMin(t.replace(/[^0-9]/g, '')); setErrors((e) => ({ ...e, salary: undefined })); }}
              placeholder="e.g. 500"
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Maximum"
              value={salaryMax}
              onChangeText={(t) => { setSalaryMax(t.replace(/[^0-9]/g, '')); setErrors((e) => ({ ...e, salary: undefined })); }}
              placeholder="e.g. 1500"
              keyboardType="numeric"
            />
          </View>
        </View>
        <Field
          label="Currency"
          value={currency}
          onChangeText={setCurrency}
          placeholder="USD"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={3}
          hint="3-letter code, e.g. USD, RWF, EUR"
        />
      </View>

      {/* ── Availability ── */}
      <View style={stepStyles.card}>
        <Text style={stepStyles.cardSectionLabel}>Availability</Text>
        {errors.availability ? <Text style={stepStyles.fieldError}>{errors.availability}</Text> : null}
        <View style={stepStyles.chipRow}>
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = availability === opt.value;
            return (
              <Pressable
                key={opt.value}
                style={[stepStyles.chip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => { setAvailability(opt.value); setErrors((e) => ({ ...e, availability: undefined })); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
              >
                <Text style={[stepStyles.chipText, active && stepStyles.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* ── Relocation ── */}
      <View style={stepStyles.card}>
        <View style={stepStyles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={stepStyles.label}>Willing to Relocate</Text>
            <Text style={stepStyles.fieldHint}>Let employers know you are open to moving.</Text>
          </View>
          <Switch
            value={relocate}
            onValueChange={setRelocate}
            trackColor={{ false: '#E2E8F0', true: color + '60' }}
            thumbColor={relocate ? color : '#94A3B8'}
          />
        </View>
      </View>

      {apiError ? (
        <View style={stepStyles.apiErrorBox}>
          <Text style={stepStyles.apiErrorText}>{apiError}</Text>
        </View>
      ) : null}

      {saved ? (
        <View style={stepStyles.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={stepStyles.savedBadgeText}>Preferences saved</Text>
        </View>
      ) : null}

    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center',
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle:  { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  headerSub:    { fontSize: 12, color: '#94A3B8', marginTop: 1 },
  skipBtn:      { paddingHorizontal: 8, paddingVertical: 4 },
  skipText:     { fontSize: 13, fontWeight: '600', color: '#2563EB' },

  progressTrack: { height: 4, backgroundColor: '#E2E8F0' },
  progressFill:  { height: '100%' },

  pillsScroll: { maxHeight: 48, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  pillsRow:    { paddingHorizontal: 16, paddingVertical: 8, gap: 8, alignItems: 'center' },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  pillDone: { borderColor: '#BBF7D0', backgroundColor: '#F0FDF4' },
  pillText: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },

  content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32 },

  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -3 },
    elevation: 8,
  },
  backNavBtn: {
    width: 48,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backNavText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  nextBtnText: { fontSize: 15, fontWeight: '700', color: '#fff', letterSpacing: 0.2 },
});

const stepStyles = StyleSheet.create({
  // ── Layout ──
  root: { gap: 16 },

  // ── Step header ──
  header:   { alignItems: 'center', gap: 10, marginBottom: 4 },
  iconWrap: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  title:    { fontSize: 20, fontWeight: '800', color: '#0F172A', letterSpacing: -0.3, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20 },

  // ── Card container ──
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  cardSectionHint: {
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
    marginTop: -8, // tighten gap after label
  },

  // ── Row layout (side-by-side fields) ──
  row: { flexDirection: 'row', gap: 12 },

  // ── Field ──
  fieldWrap: { gap: 5 },
  labelRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label:     { fontSize: 13, fontWeight: '600', color: '#334155' },
  labelRequired: { color: '#EF4444', fontWeight: '700' },
  charCount: { fontSize: 11, color: '#94A3B8' },
  inputWrap: {
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputWrapMultiline: {
    paddingVertical: 10,
    minHeight: 100,
  },
  input: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: 'Inter-Regular',
    padding: 0,   // remove default Android padding
    margin: 0,
  },
  inputMultiline: {
    minHeight: 80,
    lineHeight: 22,
  },
  fieldError: { fontSize: 12, color: '#EF4444', fontWeight: '500' },
  fieldHint:  { fontSize: 12, color: '#94A3B8', lineHeight: 17 },

  // ── Gender chips ──
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipText:       { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipTextActive: { color: '#fff' },

  // ── API error box ──
  apiErrorBox: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  apiErrorText: { fontSize: 13, color: '#DC2626', fontWeight: '500', lineHeight: 19 },

  // ── Save button ──
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  // ── Education / list-step shared ──
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#334155' },
  emptyHint:  { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 19 },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  recordTitle:   { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  recordSub:     { fontSize: 13, color: '#334155' },
  recordMeta:    { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  recordActions: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  recordActionBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: '#F8FAFC',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    backgroundColor: '#F8FAFC',
  },
  addBtnText: { fontSize: 14, fontWeight: '700' },

  // ── Documents (Step 7) ──
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 44,
  },
  docPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: '#F8FAFC',
  },
  docPickerText: { fontSize: 13, fontWeight: '600' },
  cvPickerArea: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  cvIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cvPickerLabel: { fontSize: 14, fontWeight: '700', color: '#334155', textAlign: 'center' },
  cvPickerHint:  { fontSize: 12, color: '#94A3B8' },
  uploadedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignSelf: 'flex-start',
  },
  uploadedBadgeText: { fontSize: 12, fontWeight: '600', color: '#16A34A' },

  // ── Skills (Step 6) ──
  skillTag: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  skillTagName:   { fontSize: 13, fontWeight: '600' as const },
  skillTagLevel:  { fontSize: 11, fontWeight: '500' as const, textTransform: 'capitalize' as const },
  skillTagDelete: { marginLeft: 2 },

  // ── Preferences (Step 11) ──
  locationInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  locationAddBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },

  // ── Placeholder (steps not yet built) ──
  placeholder: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  placeholderText: { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 20 },

  // ── Saved badge (replaces save button) ──
  savedBadge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignSelf: 'flex-start' as const,
  },
  savedBadgeText: { fontSize: 13, fontWeight: '600' as const, color: '#16A34A' },

  // ── Summary 50-char progress bar (Step 3) ──
  summaryProgressTrack: {
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  summaryProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  summaryProgressLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});

