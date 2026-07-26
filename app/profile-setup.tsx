import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Text, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';

import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, ArrowRight, Check, User, MapPin, Briefcase,
  GraduationCap, Building2, Wrench, Award, FileText, Globe,
  Plus, Trash2, X,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import {
  useEducation, useSaveEducation, useDeleteEducation,
  useWorkExperience, useSaveWorkExperience, useDeleteWorkExperience,
  useUserSkills, useAddSkill, useDeleteSkill,
  useCertificates, useSaveCertificate, useDeleteCertificate,
  useUpdateProfile,
} from '@/src/hooks/useJobSeeker';
import {
  personalInfoSchema, addressSchema, professionalInfoSchema,
  educationSchema, workExperienceSchema, skillSchema, certificateSchema,
  portfolioSchema,
} from '@/src/features/job-seeker/schemas';
import type { SkillLevel } from '@/src/types';

type Step = 'personal' | 'address' | 'professional' | 'education' | 'experience' | 'skills' | 'certificates' | 'portfolio';

const steps: { id: Step; label: string; icon: typeof User }[] = [
  { id: 'personal', label: 'Personal', icon: User },
  { id: 'address', label: 'Address', icon: MapPin },
  { id: 'professional', label: 'Professional', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'experience', label: 'Experience', icon: Building2 },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'portfolio', label: 'Portfolio', icon: Globe },
];

export default function ProfileSetupScreen() {
  const [currentStep, setCurrentStep] = useState<Step>('personal');
  const profile = useAuthStore((s) => s.profile);
  const roleLabel = profile?.role === 'employer' ? 'Company'
    : profile?.role === 'professional' ? 'Professional'
    : profile?.role === 'customer' ? 'Customer'
    : 'Job Seeker';
  const roleColor = profile?.role === 'employer' ? '#0D9488'
    : profile?.role === 'professional' ? '#16A34A'
    : profile?.role === 'customer' ? '#D97706'
    : '#2563EB';
  const updateProfile = useUpdateProfile();
  const stepIndex = steps.findIndex((s) => s.id === currentStep);
  const isFirstStep = stepIndex === 0;
  const isLastStep  = stepIndex === steps.length - 1;
  const progress    = ((stepIndex + 1) / steps.length) * 100;

  const handleNext = () => {
    if (isLastStep) {
      router.replace('/(tabs)');
    } else {
      setCurrentStep(steps[stepIndex + 1].id);
    }
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setCurrentStep(steps[stepIndex - 1].id);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Premium header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn} accessibilityRole="button">
          <ArrowLeft size={20} color="#334155" strokeWidth={2} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{roleLabel} Profile</Text>
          <Text style={styles.headerSub}>Step {stepIndex + 1} of {steps.length}</Text>
        </View>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')} hitSlop={8}>
          <Text style={[styles.skipText, { color: roleColor }]}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` as any, backgroundColor: roleColor }]} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {currentStep === 'personal' && <PersonalStep />}
        {currentStep === 'address' && <AddressStep />}
        {currentStep === 'professional' && <ProfessionalStep />}
        {currentStep === 'education' && <EducationStep />}
        {currentStep === 'experience' && <ExperienceStep />}
        {currentStep === 'skills' && <SkillsStep />}
        {currentStep === 'certificates' && <CertificatesStep />}
        {currentStep === 'portfolio' && <PortfolioStep />}
      </ScrollView>

      {/* Bottom navigation */}
      <View style={styles.bottomBar}>
        {!isFirstStep ? (
          <TouchableOpacity onPress={handlePrev} style={styles.backBtnBar}>
            <ArrowLeft size={18} color="#2563EB" strokeWidth={2} />
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity
          onPress={handleNext}
          disabled={updateProfile.isPending}
          style={[styles.nextBtn, { backgroundColor: roleColor }]}
        >
          <Text style={styles.nextBtnText}>{isLastStep ? 'Finish' : 'Continue'}</Text>
          <ArrowRight size={18} color="#fff" strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ---- Personal Info Step ----
function PersonalStep() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  // Split DOB into parts for better UX
  const parseDob = (dob: string) => {
    const [y = '', m = '', d = ''] = (dob ?? '').split('-');
    return { day: d, month: m, year: y };
  };
  const initialDob = parseDob(profile?.date_of_birth ?? '');
  const [dobDay,   setDobDay]   = useState(initialDob.day);
  const [dobMonth, setDobMonth] = useState(initialDob.month);
  const [dobYear,  setDobYear]  = useState(initialDob.year);

  const { control, handleSubmit } = useForm({
    resolver: zodResolver(personalInfoSchema),
    defaultValues: {
      first_name: profile?.first_name ?? '',
      last_name:  profile?.last_name  ?? '',
      date_of_birth: profile?.date_of_birth ?? '',
      gender: (profile?.gender as 'male' | 'female' | 'other' | undefined) ?? undefined,
      nationality: profile?.nationality ?? '',
      bio: profile?.bio ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!profile) return;
    // Reconstruct ISO date from split fields
    const dob = dobYear && dobMonth && dobDay
      ? `${dobYear.padStart(4, '0')}-${dobMonth.padStart(2, '0')}-${dobDay.padStart(2, '0')}`
      : '';
    try {
      await updateProfile.mutateAsync({ id: profile.id, ...values, date_of_birth: dob || null });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('[PersonalStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Personal Information</Text>
      <Text style={styles.stepSub}>Tell us about yourself</Text>

      {saved ? (
        <View style={styles.savedBanner}>
          <Check size={16} color="#22C55E" strokeWidth={2.5} />
          <Text style={styles.savedText}>Saved successfully</Text>
        </View>
      ) : null}

      {/* Name card */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionLabel}>Full Name</Text>
        <View style={styles.formRow}>
          <View style={{ flex: 1 }}>
            <Controller control={control} name="first_name" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="First Name" placeholder="John" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Controller control={control} name="last_name" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Last Name" placeholder="Doe" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
          </View>
        </View>
      </Card>

      {/* Date of birth card */}
      <Card style={styles.sectionCard}>
        <Text style={styles.sectionLabel}>Date of Birth</Text>
        <View style={styles.formRow}>
          <View style={styles.dobDay}>
            <Input
              label="Day"
              placeholder="DD"
              value={dobDay}
              onChangeText={(v) => setDobDay(v.replace(/\D/g, '').slice(0, 2))}
              keyboardType="numeric"
              maxLength={2}
            />
          </View>
          <View style={{ width: 10 }} />
          <View style={styles.dobMonth}>
            <Input
              label="Month"
              placeholder="MM"
              value={dobMonth}
              onChangeText={(v) => setDobMonth(v.replace(/\D/g, '').slice(0, 2))}
              keyboardType="numeric"
              maxLength={2}
            />
          </View>
          <View style={{ width: 10 }} />
          <View style={styles.dobYear}>
            <Input
              label="Year"
              placeholder="YYYY"
              value={dobYear}
              onChangeText={(v) => setDobYear(v.replace(/\D/g, '').slice(0, 4))}
              keyboardType="numeric"
              maxLength={4}
            />
          </View>
        </View>
        <Text style={styles.dobHint}>e.g. 15 / 06 / 1995</Text>
      </Card>

      {/* Gender + Nationality card */}
      <Card style={styles.sectionCard}>
        <Controller control={control} name="gender" render={({ field: { onChange, value } }) => (
          <View style={{ marginBottom: 16 }}>
            <Text style={styles.chipLabel}>Gender</Text>
            <View style={styles.chipRow}>
              {(['male', 'female', 'other'] as const).map((g) => (
                <Pressable key={g} onPress={() => onChange(g)} style={[styles.chip, value === g && styles.chipActive]}>
                  <Text style={[styles.chipText, value === g && styles.chipTextActive]}>
                    {g.charAt(0).toUpperCase() + g.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )} />
        <Controller control={control} name="nationality" render={({ field: { onChange, onBlur, value } }) => (
          <Input label="Nationality" placeholder="e.g. American" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
        )} />
      </Card>

      {/* Bio card */}
      <Card style={styles.sectionCard}>
        <Controller control={control} name="bio" render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Bio / About Me"
            placeholder="Tell us about yourself..."
            value={value ?? ''}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            numberOfLines={4}
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />
        )} />
      </Card>

      <Button variant="outline" style={{ marginTop: 4 }} onPress={onSubmit} loading={updateProfile.isPending}>Save Changes</Button>
    </View>
  );
}

// ---- Address Step ----
function AddressStep() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      country: profile?.country ?? '',
      province: profile?.province ?? '',
      district: profile?.district ?? '',
      sector: profile?.sector ?? '',
      address: profile?.address ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!profile) return;
    try {
      await updateProfile.mutateAsync({ id: profile.id, ...values });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('[AddressStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Address Information</Text>
      <Text style={styles.stepSub}>Where are you located?</Text>
      {saved ? <View style={styles.savedBanner}><Check size={16} color="#22C55E" strokeWidth={2.5} /><Text style={styles.savedText}>Saved successfully</Text></View> : null}
      <View style={styles.formGap}>
        <Controller control={control} name="country" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Country" placeholder="e.g. United States" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
        )} />
        <Controller control={control} name="province" render={({ field: { onChange, onBlur, value } }) => (
          <Input label="Province / State" placeholder="e.g. California" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
        )} />
        <Controller control={control} name="district" render={({ field: { onChange, onBlur, value } }) => (
          <Input label="District / City" placeholder="e.g. San Francisco" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
        )} />
        <Controller control={control} name="sector" render={({ field: { onChange, onBlur, value } }) => (
          <Input label="Sector / Neighborhood" placeholder="e.g. Mission District" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
        )} />
        <Controller control={control} name="address" render={({ field: { onChange, onBlur, value } }) => (
          <Input label="Current Address" placeholder="Street address" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline />
        )} />
      </View>
      <Button variant="outline" style={{ marginTop: 16 }} onPress={onSubmit} loading={updateProfile.isPending}>Save Changes</Button>
    </View>
  );
}

// ---- Professional Info Step ----
function ProfessionalStep() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit } = useForm({
    resolver: zodResolver(professionalInfoSchema),
    defaultValues: {
      professional_title: profile?.professional_title ?? '',
      years_of_experience: profile?.years_of_experience ?? undefined,
      employment_status: (profile?.employment_status as 'employed' | 'unemployed' | 'freelance' | 'student' | undefined) ?? undefined,
      preferred_job_type: (profile?.preferred_job_type as 'full_time' | 'part_time' | 'contract' | 'temporary' | 'internship' | undefined) ?? undefined,
      preferred_work_mode: (profile?.preferred_work_mode as 'remote' | 'hybrid' | 'onsite' | undefined) ?? undefined,
      salary_expectation_min: profile?.salary_expectation_min ?? undefined,
      salary_expectation_max: profile?.salary_expectation_max ?? undefined,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!profile) return;
    try {
      await updateProfile.mutateAsync({ id: profile.id, ...values });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('[ProfessionalStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Professional Information</Text>
      <Text style={styles.stepSub}>Tell us about your career</Text>
      {saved ? <View style={styles.savedBanner}><Check size={16} color="#22C55E" strokeWidth={2.5} /><Text style={styles.savedText}>Saved successfully</Text></View> : null}
      <View style={styles.formGap}>
        <Controller control={control} name="professional_title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Professional Title" placeholder="e.g. Senior React Developer" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
        )} />
        <Controller control={control} name="years_of_experience" render={({ field: { onChange, value } }) => (
          <Input label="Years of Experience" placeholder="5" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
        )} />
        <Controller control={control} name="employment_status" render={({ field: { onChange, value } }) => (
          <View>
            <Text style={styles.chipLabel}>Employment Status</Text>
            <View style={styles.chipRow}>
              {(['employed', 'unemployed', 'freelance', 'student'] as const).map((s) => (
                <Pressable key={s} onPress={() => onChange(s)} style={[styles.chip, value === s && styles.chipActive]}>
                  <Text style={[styles.chipText, value === s && styles.chipTextActive]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )} />
        <Controller control={control} name="preferred_job_type" render={({ field: { onChange, value } }) => (
          <View>
            <Text style={styles.chipLabel}>Preferred Job Type</Text>
            <View style={styles.chipRow}>
              {(['full_time', 'part_time', 'contract', 'temporary', 'internship'] as const).map((t) => (
                <Pressable key={t} onPress={() => onChange(t)} style={[styles.chip, value === t && styles.chipActive]}>
                  <Text style={[styles.chipText, value === t && styles.chipTextActive]}>{t.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )} />
        <Controller control={control} name="preferred_work_mode" render={({ field: { onChange, value } }) => (
          <View>
            <Text style={styles.chipLabel}>Preferred Work Mode</Text>
            <View style={styles.chipRow}>
              {(['remote', 'hybrid', 'onsite'] as const).map((m) => (
                <Pressable key={m} onPress={() => onChange(m)} style={[styles.chip, value === m && styles.chipActive]}>
                  <Text style={[styles.chipText, value === m && styles.chipTextActive]}>{m.charAt(0).toUpperCase() + m.slice(1)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )} />
        <View style={styles.formGap}>
          <Controller control={control} name="salary_expectation_min" render={({ field: { onChange, value } }) => (
            <Input label="Salary Min" placeholder="80000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
          )} />
          <Controller control={control} name="salary_expectation_max" render={({ field: { onChange, value } }) => (
            <Input label="Salary Max" placeholder="120000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
          )} />
        </View>
      </View>
      <Button variant="outline" style={{ marginTop: 16 }} onPress={onSubmit} loading={updateProfile.isPending}>Save Changes</Button>
    </View>
  );
}

// ---- Education Step ----
function EducationStep() {
  const { data: education, isLoading } = useEducation();
  const saveEducation = useSaveEducation();
  const deleteEducation = useDeleteEducation();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(educationSchema),
    defaultValues: { institution: '', degree: '', field_of_study: '', start_date: '', end_date: '', is_current: false, description: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveEducation.mutateAsync({
        ...values,
        field_of_study: values.field_of_study ?? null,
        start_date: values.start_date ?? null,
        end_date: values.end_date ?? null,
        description: values.description ?? null,
        id: editingId,
      });
      reset();
      setShowForm(false);
      setEditingId(undefined);
    } catch (error) {
      console.error('[EducationStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  if (isLoading) return <LoadingText />;

  return (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View>
          <Text style={styles.stepTitle}>Education</Text>
          <Text style={styles.stepSub}>Add your educational background</Text>
        </View>
        <Pressable onPress={() => { setShowForm(!showForm); setEditingId(undefined); reset(); }} style={styles.addButton}>
          <Plus size={20} color="#2563EB" strokeWidth={2} />
        </Pressable>
      </View>
      {showForm ? (
        <Card style={{ marginBottom: 16 }}>
          <View style={styles.formGap}>
            <Controller control={control} name="institution" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Institution" placeholder="e.g. MIT" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="degree" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Degree" placeholder="e.g. B.S. Computer Science" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="field_of_study" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Field of Study" placeholder="e.g. Software Engineering" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}>
                <Controller control={control} name="start_date" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="Start Date" placeholder="2018-09" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
                )} />
              </View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}>
                <Controller control={control} name="end_date" render={({ field: { onChange, onBlur, value } }) => (
                  <Input label="End Date" placeholder="2022-06" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
                )} />
              </View>
            </View>
            <Controller control={control} name="is_current" render={({ field: { onChange, value } }) => (
              <Pressable onPress={() => onChange(!value)} style={styles.checkboxRow}>
                <View style={[styles.checkbox, value && styles.checkboxActive]}>{value ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
                <Text style={styles.checkboxLabel}>Currently studying here</Text>
              </Pressable>
            )} />
            <Controller control={control} name="description" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Description" placeholder="Additional details..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline />
            )} />
          </View>
          <View style={styles.formActions}>
            <Button variant="ghost" onPress={() => { setShowForm(false); reset(); }}>Cancel</Button>
            <Button variant="primary" onPress={onSubmit} loading={saveEducation.isPending}>{editingId ? 'Update' : 'Add'}</Button>
          </View>
        </Card>
      ) : null}
      {education && education.length > 0 ? (
        education.map((edu) => (
          <Card key={edu.id} style={{ marginBottom: 12 }}>
            <View style={styles.itemHeader}>
              <View style={styles.itemIcon}><GraduationCap size={20} color="#2563EB" strokeWidth={2} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.itemTitle}>{edu.degree}</Text>
                <Text style={styles.itemSub}>{edu.institution}</Text>
                {edu.field_of_study ? <Text style={styles.itemMeta}>{edu.field_of_study}</Text> : null}
                {edu.start_date ? <Text style={styles.itemMeta}>{edu.start_date} — {edu.is_current ? 'Present' : edu.end_date ?? ''}</Text> : null}
              </View>
              <View style={styles.itemActions}>
                <Pressable onPress={() => { setEditingId(edu.id); setShowForm(true); reset({ institution: edu.institution, degree: edu.degree, field_of_study: edu.field_of_study ?? '', start_date: edu.start_date ?? '', end_date: edu.end_date ?? '', is_current: edu.is_current, description: edu.description ?? '' }); }} hitSlop={8}><FileText size={16} color="#94A3B8" strokeWidth={2} /></Pressable>
                <Pressable onPress={() => deleteEducation.mutate(edu.id)} hitSlop={8} style={{ marginLeft: 12 }}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
              </View>
            </View>
          </Card>
        ))
      ) : !showForm ? (
        <Text style={styles.emptyText}>No education records yet. Tap + to add one.</Text>
      ) : null}
    </View>
  );
}

// ---- Experience Step ----
function ExperienceStep() {
  const { data: experience, isLoading } = useWorkExperience();
  const saveExperience = useSaveWorkExperience();
  const deleteExperience = useDeleteWorkExperience();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(workExperienceSchema),
    defaultValues: { company: '', position: '', employment_type: undefined, start_date: '', end_date: '', is_current: false, responsibilities: '', achievements: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveExperience.mutateAsync({
        ...values,
        employment_type: values.employment_type ?? null,
        start_date: values.start_date ?? null,
        end_date: values.end_date ?? null,
        responsibilities: values.responsibilities ?? null,
        achievements: values.achievements ?? null,
        id: editingId,
      });
      reset();
      setShowForm(false);
      setEditingId(undefined);
    } catch (error) {
      console.error('[ExperienceStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  if (isLoading) return <LoadingText />;

  return (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View>
          <Text style={styles.stepTitle}>Work Experience</Text>
          <Text style={styles.stepSub}>Add your work history</Text>
        </View>
        <Pressable onPress={() => { setShowForm(!showForm); setEditingId(undefined); reset(); }} style={styles.addButton}>
          <Plus size={20} color="#2563EB" strokeWidth={2} />
        </Pressable>
      </View>
      {showForm ? (
        <Card style={{ marginBottom: 16 }}>
          <View style={styles.formGap}>
            <Controller control={control} name="company" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Company" placeholder="e.g. TechFlow Solutions" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="position" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Position" placeholder="e.g. Senior Developer" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="employment_type" render={({ field: { onChange, value } }) => (
              <View>
                <Text style={styles.chipLabel}>Employment Type</Text>
                <View style={styles.chipRow}>
                  {(['full_time', 'part_time', 'contract', 'internship'] as const).map((t) => (
                    <Pressable key={t} onPress={() => onChange(t)} style={[styles.chip, value === t && styles.chipActive]}>
                      <Text style={[styles.chipText, value === t && styles.chipTextActive]}>{t.replace('_', ' ')}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )} />
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}><Controller control={control} name="start_date" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Start Date" placeholder="2020-01" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
              )} /></View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}><Controller control={control} name="end_date" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="End Date" placeholder="2023-06" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
              )} /></View>
            </View>
            <Controller control={control} name="is_current" render={({ field: { onChange, value } }) => (
              <Pressable onPress={() => onChange(!value)} style={styles.checkboxRow}>
                <View style={[styles.checkbox, value && styles.checkboxActive]}>{value ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
                <Text style={styles.checkboxLabel}>I currently work here</Text>
              </Pressable>
            )} />
            <Controller control={control} name="responsibilities" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Responsibilities" placeholder="What did you do?" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline />
            )} />
            <Controller control={control} name="achievements" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Achievements" placeholder="Key accomplishments..." value={value ?? ''} onChangeText={onChange} onBlur={onBlur} multiline />
            )} />
          </View>
          <View style={styles.formActions}>
            <Button variant="ghost" onPress={() => { setShowForm(false); reset(); }}>Cancel</Button>
            <Button variant="primary" onPress={onSubmit} loading={saveExperience.isPending}>{editingId ? 'Update' : 'Add'}</Button>
          </View>
        </Card>
      ) : null}
      {experience && experience.length > 0 ? (
        experience.map((exp) => (
          <Card key={exp.id} style={{ marginBottom: 12 }}>
            <View style={styles.itemHeader}>
              <View style={styles.itemIcon}><Building2 size={20} color="#14B8A6" strokeWidth={2} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.itemTitle}>{exp.position}</Text>
                <Text style={styles.itemSub}>{exp.company}</Text>
                {exp.start_date ? <Text style={styles.itemMeta}>{exp.start_date} — {exp.is_current ? 'Present' : exp.end_date ?? ''}</Text> : null}
              </View>
              <View style={styles.itemActions}>
                <Pressable onPress={() => { setEditingId(exp.id); setShowForm(true); reset({ company: exp.company, position: exp.position, employment_type: (exp.employment_type ?? undefined) as 'full_time' | 'part_time' | 'contract' | 'internship' | undefined, start_date: exp.start_date ?? '', end_date: exp.end_date ?? '', is_current: exp.is_current, responsibilities: exp.responsibilities ?? '', achievements: exp.achievements ?? '' }); }} hitSlop={8}><FileText size={16} color="#94A3B8" strokeWidth={2} /></Pressable>
                <Pressable onPress={() => deleteExperience.mutate(exp.id)} hitSlop={8} style={{ marginLeft: 12 }}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
              </View>
            </View>
          </Card>
        ))
      ) : !showForm ? (
        <Text style={styles.emptyText}>No experience records yet. Tap + to add one.</Text>
      ) : null}
    </View>
  );
}

// ---- Skills Step ----
function SkillsStep() {
  const { data: skills, isLoading } = useUserSkills();
  const addSkill = useAddSkill();
  const deleteSkill = useDeleteSkill();
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('intermediate');
  const [isPrimary, setIsPrimary] = useState(false);

  const handleAdd = async () => {
    if (!skillName.trim()) return;
    try {
      await addSkill.mutateAsync({ name: skillName.trim(), level: skillLevel, isPrimary });
      setSkillName('');
      setSkillLevel('intermediate');
      setIsPrimary(false);
    } catch (error) {
      console.error('[SkillsStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to add skill. Please try again.');
    }
  };

  if (isLoading) return <LoadingText />;

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Skills</Text>
      <Text style={styles.stepSub}>Add your skills and expertise</Text>
      <Card style={{ marginBottom: 16 }}>
        <Input label="Skill Name" placeholder="e.g. React Native" value={skillName} onChangeText={setSkillName} />
        <Text style={[styles.chipLabel, { marginTop: 14 }]}>Level</Text>
        <View style={styles.chipRow}>
          {(['beginner', 'intermediate', 'advanced', 'expert'] as SkillLevel[]).map((l) => (
            <Pressable key={l} onPress={() => setSkillLevel(l)} style={[styles.chip, skillLevel === l && styles.chipActive]}>
              <Text style={[styles.chipText, skillLevel === l && styles.chipTextActive]}>{l.charAt(0).toUpperCase() + l.slice(1)}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setIsPrimary(!isPrimary)} style={styles.checkboxRow}>
          <View style={[styles.checkbox, isPrimary && styles.checkboxActive]}>{isPrimary ? <Check size={14} color="#fff" strokeWidth={3} /> : null}</View>
          <Text style={styles.checkboxLabel}>Primary skill</Text>
        </Pressable>
        <Button variant="primary" style={{ marginTop: 14 }} onPress={handleAdd} loading={addSkill.isPending} disabled={!skillName.trim()}>Add Skill</Button>
      </Card>
      {skills && skills.length > 0 ? (
        <View style={styles.skillsWrap}>
          {skills.map((skill) => (
            <View key={skill.id} style={styles.skillTag}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{skill.name}</Text>
                <Text style={styles.itemMeta}>{skill.level}{skill.is_primary ? ' · Primary' : ''}</Text>
              </View>
              <Pressable onPress={() => deleteSkill.mutate(skill.id)} hitSlop={8}><X size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>No skills added yet.</Text>
      )}
    </View>
  );
}

// ---- Certificates Step ----
function CertificatesStep() {
  const { data: certificates, isLoading } = useCertificates();
  const saveCertificate = useSaveCertificate();
  const deleteCertificate = useDeleteCertificate();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();

  const { control, handleSubmit, reset } = useForm({
    resolver: zodResolver(certificateSchema),
    defaultValues: { title: '', issuing_organization: '', issue_date: '', expiration_date: '', credential_id: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await saveCertificate.mutateAsync({
        ...values,
        issue_date: values.issue_date ?? null,
        expiration_date: values.expiration_date ?? null,
        credential_id: values.credential_id ?? null,
        id: editingId,
      });
      reset();
      setShowForm(false);
      setEditingId(undefined);
    } catch (error) {
      console.error('[CertificatesStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  if (isLoading) return <LoadingText />;

  return (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <View>
          <Text style={styles.stepTitle}>Certificates</Text>
          <Text style={styles.stepSub}>Showcase your certifications</Text>
        </View>
        <Pressable onPress={() => { setShowForm(!showForm); setEditingId(undefined); reset(); }} style={styles.addButton}>
          <Plus size={20} color="#2563EB" strokeWidth={2} />
        </Pressable>
      </View>
      {showForm ? (
        <Card style={{ marginBottom: 16 }}>
          <View style={styles.formGap}>
            <Controller control={control} name="title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Certificate Title" placeholder="e.g. AWS Solutions Architect" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="issuing_organization" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Issuing Organization" placeholder="e.g. Amazon Web Services" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}><Controller control={control} name="issue_date" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Issue Date" placeholder="2023-01" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
              )} /></View>
              <View style={{ width: 12 }} />
              <View style={{ flex: 1 }}><Controller control={control} name="expiration_date" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Expiration Date" placeholder="2026-01" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
              )} /></View>
            </View>
            <Controller control={control} name="credential_id" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Credential ID" placeholder="e.g. AWS-12345" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
          </View>
          <View style={styles.formActions}>
            <Button variant="ghost" onPress={() => { setShowForm(false); reset(); }}>Cancel</Button>
            <Button variant="primary" onPress={onSubmit} loading={saveCertificate.isPending}>{editingId ? 'Update' : 'Add'}</Button>
          </View>
        </Card>
      ) : null}
      {certificates && certificates.length > 0 ? (
        certificates.map((cert) => (
          <Card key={cert.id} style={{ marginBottom: 12 }}>
            <View style={styles.itemHeader}>
              <View style={styles.itemIcon}><Award size={20} color="#F59E0B" strokeWidth={2} /></View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.itemTitle}>{cert.title}</Text>
                <Text style={styles.itemSub}>{cert.issuing_organization}</Text>
                {cert.issue_date ? <Text style={styles.itemMeta}>Issued: {cert.issue_date}{cert.expiration_date ? ` · Expires: ${cert.expiration_date}` : ''}</Text> : null}
                {cert.credential_id ? <Text style={styles.itemMeta}>ID: {cert.credential_id}</Text> : null}
              </View>
              <View style={styles.itemActions}>
                <Pressable onPress={() => { setEditingId(cert.id); setShowForm(true); reset({ title: cert.title, issuing_organization: cert.issuing_organization, issue_date: cert.issue_date ?? '', expiration_date: cert.expiration_date ?? '', credential_id: cert.credential_id ?? '' }); }} hitSlop={8}><FileText size={16} color="#94A3B8" strokeWidth={2} /></Pressable>
                <Pressable onPress={() => deleteCertificate.mutate(cert.id)} hitSlop={8} style={{ marginLeft: 12 }}><Trash2 size={16} color="#EF4444" strokeWidth={2} /></Pressable>
              </View>
            </View>
          </Card>
        ))
      ) : !showForm ? (
        <Text style={styles.emptyText}>No certificates yet. Tap + to add one.</Text>
      ) : null}
    </View>
  );
}

// ---- Portfolio Step ----
function PortfolioStep() {
  const profile = useAuthStore((s) => s.profile);
  const updateProfile = useUpdateProfile();
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit } = useForm({
    resolver: zodResolver(portfolioSchema),
    defaultValues: {
      portfolio_website: profile?.portfolio_website ?? '',
      github_url: profile?.github_url ?? '',
      linkedin_url: profile?.linkedin_url ?? '',
      behance_url: profile?.behance_url ?? '',
      dribbble_url: profile?.dribbble_url ?? '',
      personal_website: profile?.personal_website ?? '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!profile) return;
    try {
      await updateProfile.mutateAsync({ id: profile.id, ...values });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('[PortfolioStep] save error:', error);
      Alert.alert('Save Failed', error instanceof Error ? error.message : 'Failed to save. Please try again.');
    }
  });

  return (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Portfolio & Links</Text>
      <Text style={styles.stepSub}>Showcase your work online</Text>
      {saved ? <View style={styles.savedBanner}><Check size={16} color="#22C55E" strokeWidth={2.5} /><Text style={styles.savedText}>Saved successfully</Text></View> : null}
      <View style={styles.formGap}>
        <Controller control={control} name="portfolio_website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Portfolio Website" placeholder="https://yourportfolio.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
        <Controller control={control} name="github_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="GitHub" placeholder="https://github.com/username" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
        <Controller control={control} name="linkedin_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="LinkedIn" placeholder="https://linkedin.com/in/username" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
        <Controller control={control} name="behance_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Behance" placeholder="https://behance.net/username" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
        <Controller control={control} name="dribbble_url" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Dribbble" placeholder="https://dribbble.com/username" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
        <Controller control={control} name="personal_website" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
          <Input label="Personal Website" placeholder="https://yourname.com" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} autoCapitalize="none" />
        )} />
      </View>
      <Button variant="outline" style={{ marginTop: 16 }} onPress={onSubmit} loading={updateProfile.isPending}>Save Changes</Button>
    </View>
  );
}

// ---- Helpers ----
function LoadingText() {
  return <Text style={styles.emptyText}>Loading...</Text>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  headerSub:   { fontSize: 11, color: '#94A3B8', fontWeight: '500', marginTop: 1 },
  skipText:    { fontSize: 13, fontWeight: '600' },
  progressTrack: { height: 3, backgroundColor: '#E2E8F0' },
  progressFill:  { height: 3 },
  stepContent: { paddingTop: 20 },
  stepTitle:   { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  stepSub:     { fontSize: 14, color: '#64748B', marginBottom: 20 },
  stepHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  addButton:   { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  formGap:     { gap: 16 },
  formRow:     { flexDirection: 'row', alignItems: 'flex-start' },
  chipLabel:   { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 8 },
  chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:        { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E2E8F0' },
  chipActive:  { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  chipText:    { fontSize: 13, fontWeight: '500', color: '#64748B' },
  chipTextActive: { color: '#2563EB', fontWeight: '600' },
  checkboxRow:    { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  checkbox:       { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  checkboxLabel:  { fontSize: 13, color: '#334155', marginLeft: 10 },
  savedBanner:    { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', marginBottom: 16 },
  savedText:      { fontSize: 13, color: '#15803D', fontWeight: '500', marginLeft: 8 },
  itemHeader:     { flexDirection: 'row', alignItems: 'flex-start' },
  itemIcon:       { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  itemTitle:      { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  itemSub:        { fontSize: 12, color: '#64748B', marginTop: 2 },
  itemMeta:       { fontSize: 11, color: '#94A3B8', marginTop: 2 },
  itemActions:    { flexDirection: 'row', alignItems: 'center' },
  formActions:    { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 16 },
  sectionCard:    { marginBottom: 16 },
  sectionLabel:   { fontSize: 12, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12 },
  dobDay:         { width: 64 },
  dobMonth:       { width: 64 },
  dobYear:        { flex: 1 },
  dobHint:        { fontSize: 11, color: '#94A3B8', marginTop: 6 },
  skillsWrap:     { gap: 8 },
  skillTag:       { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  emptyText:      { fontSize: 14, color: '#94A3B8', textAlign: 'center', marginTop: 32 },
  bottomBar:      { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0', gap: 12 },
  backBtnBar:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, borderColor: '#CBD5E1', backgroundColor: '#fff', gap: 6 },
  backBtnText:    { fontSize: 14, fontWeight: '600', color: '#2563EB' },
  nextBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, gap: 8 },
  nextBtnText:    { fontSize: 15, fontWeight: '700', color: '#fff' },
});
