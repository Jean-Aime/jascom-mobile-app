import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import {
  ArrowLeft, Plus, X, Briefcase, FileText, DollarSign,
  MapPin, Wifi, Building, GitMerge,
} from 'lucide-react-native';
import { useMyCompany, useCreateJob, useUpdateJob, useEmployerJobs } from '@/src/hooks/useEmployer';
import { jobPostSchema, type JobPostValues } from '@/src/features/employer/schemas';
import { rw, rh, hp } from '@/src/utils/responsive';

const JOB_TYPES = [
  { id: 'full_time',  label: 'Full Time' },
  { id: 'part_time',  label: 'Part Time' },
  { id: 'contract',   label: 'Contract' },
  { id: 'temporary',  label: 'Temporary' },
  { id: 'internship', label: 'Internship' },
] as const;

const EXP_LEVELS = [
  { id: 'entry',     label: 'Entry' },
  { id: 'mid',       label: 'Mid' },
  { id: 'senior',    label: 'Senior' },
  { id: 'lead',      label: 'Lead' },
  { id: 'executive', label: 'Executive' },
] as const;

const WORK_MODES = [
  { id: 'onsite', label: 'On-site', icon: Building },
  { id: 'hybrid', label: 'Hybrid',  icon: GitMerge },
  { id: 'remote', label: 'Remote',  icon: Wifi },
] as const;

export default function JobCreateScreen() {
  const insets = useSafeAreaInsets();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const { data: company } = useMyCompany();
  const { data: jobs }    = useEmployerJobs();
  const createJob = useCreateJob();
  const updateJob = useUpdateJob();

  const [skills,       setSkills]       = useState<string[]>([]);
  const [skillInput,   setSkillInput]   = useState('');
  const [requirements, setRequirements] = useState<string[]>([]);
  const [reqInput,     setReqInput]     = useState('');
  const [benefits,     setBenefits]     = useState<string[]>([]);
  const [benefitInput, setBenefitInput] = useState('');

  const editingJob = editId ? jobs?.find((j) => j.id === editId) : undefined;

  if (editingJob) {
    if (skills.length === 0 && editingJob.skills.length > 0)             setSkills(editingJob.skills);
    if (requirements.length === 0 && editingJob.requirements.length > 0) setRequirements(editingJob.requirements);
    if (benefits.length === 0 && editingJob.benefits.length > 0)         setBenefits(editingJob.benefits);
  }

  const { control, handleSubmit } = useForm<JobPostValues>({
    resolver: zodResolver(jobPostSchema),
    defaultValues: editingJob ? {
      title:            editingJob.title,
      description:      editingJob.description,
      job_type:         editingJob.job_type,
      department:       editingJob.department ?? '',
      experience_level: (editingJob.experience_level as JobPostValues['experience_level']) ?? 'mid',
      work_mode:        (editingJob.work_mode as JobPostValues['work_mode']) ?? 'onsite',
      salary_min:       editingJob.salary_min ?? undefined,
      salary_max:       editingJob.salary_max ?? undefined,
      num_positions:    editingJob.num_positions ?? 1,
      skills:           editingJob.skills,
      requirements:     editingJob.requirements,
      responsibilities: editingJob.responsibilities,
      qualifications:   editingJob.qualifications,
      benefits:         editingJob.benefits,
      required_documents: editingJob.required_documents,
      location:         editingJob.location ?? '',
      deadline:         editingJob.deadline ?? '',
      status:           editingJob.status,
    } : {
      title: '', description: '', job_type: 'full_time', department: '',
      experience_level: 'mid', work_mode: 'onsite',
      salary_min: undefined, salary_max: undefined, num_positions: 1,
      skills: [], requirements: [], responsibilities: [], qualifications: [],
      benefits: [], required_documents: [], location: '', deadline: '', status: 'draft',
    },
  });

  const addTag = (value: string, list: string[], setList: (v: string[]) => void, setInput: (v: string) => void) => {
    const trimmed = value.trim();
    if (trimmed && !list.includes(trimmed)) { setList([...list, trimmed]); setInput(''); }
  };

  const buildPayload = (values: JobPostValues, status: 'draft' | 'open') => ({
    company_id:       company!.id,
    title:            values.title,
    description:      values.description,
    job_type:         values.job_type,
    department:       values.department || null,
    experience_level: values.experience_level ?? 'mid',
    work_mode:        values.work_mode,
    salary_min:       values.salary_min ?? null,
    salary_max:       values.salary_max ?? null,
    currency:         'USD',
    num_positions:    values.num_positions,
    skills,
    requirements,
    responsibilities: values.responsibilities ?? [],
    qualifications:   values.qualifications ?? [],
    benefits,
    required_documents: values.required_documents ?? [],
    location:         values.location || null,
    deadline:         values.deadline || null,
    status,
  });

  const validateDeadline = (deadline?: string): boolean => {
    if (!deadline) return true;
    const d = new Date(deadline);
    if (isNaN(d.getTime())) { Alert.alert('Invalid Deadline', 'Please enter a valid date (YYYY-MM-DD).'); return false; }
    if (d < new Date())     { Alert.alert('Invalid Deadline', 'Deadline cannot be in the past.');         return false; }
    return true;
  };

  const onSaveDraft = handleSubmit(async (values) => {
    if (!company) { Alert.alert('No Company', 'Create a company profile first.'); return; }
    if (!validateDeadline(values.deadline)) return;
    try {
      const payload = buildPayload(values, 'draft');
      if (editId) { await updateJob.mutateAsync({ id: editId, ...payload }); }
      else        { await createJob.mutateAsync(payload); }
      Alert.alert('Saved', 'Draft saved successfully.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to save job');
    }
  });

  const onPublish = handleSubmit(async (values) => {
    if (!company) { Alert.alert('No Company', 'Create a company profile first.'); return; }
    if (!values.title || !values.description) {
      Alert.alert('Missing Fields', 'Title and description are required to publish.');
      return;
    }
    if (!validateDeadline(values.deadline)) return;
    try {
      const payload = buildPayload(values, 'open');
      if (editId) { await updateJob.mutateAsync({ id: editId, ...payload }); }
      else        { await createJob.mutateAsync(payload); }
      Alert.alert('Published!', 'Your job is now live and visible to candidates.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to publish job');
    }
  });

  const isBusy = createJob.isPending || updateJob.isPending;

  const gradientHeader = (
    <LinearGradient
      colors={['#0F172A', '#1E3A8A']}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={[styles.header, { paddingTop: insets.top + rh(12) }]}
    >
      <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
        <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
      </Pressable>
      <Text style={styles.headerTitle}>{editId ? 'Edit Job' : 'Create Job'}</Text>
    </LinearGradient>
  );

  if (!company) {
    return (
      <View style={styles.container}>
        {gradientHeader}
        <View style={styles.centered}>
          <Briefcase size={rw(56)} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" style={styles.emptyTitle}>No Company Found</Text>
          <Text variant="body" style={styles.emptyDesc}>Create a company profile first to post jobs.</Text>
          <Pressable onPress={() => router.push('/company-setup')} style={styles.emptyBtn}>
            <LinearGradient
              colors={['#1D4ED8', '#2563EB']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.emptyBtnGradient}
            >
              <Text variant="label" weight="medium" style={styles.btnTextWhite}>Create Company</Text>
            </LinearGradient>
          </Pressable>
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
        {/* ── Job Details ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Briefcase size={rw(16)} color="#2563EB" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Job Details</Text>
          </View>
          <Controller control={control} name="title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Job Title *" placeholder="e.g. Senior React Developer" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
          )} />
          <Controller control={control} name="description" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Job Description *" placeholder="Describe the role, responsibilities, and what you're looking for..." value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} multiline numberOfLines={5} style={[styles.textArea, { marginTop: rh(16) }]} />
          )} />

          {/* Employment Type */}
          <Controller control={control} name="job_type" render={({ field: { onChange, value } }) => (
            <View style={{ marginTop: rh(16) }}>
              <Text variant="label" weight="medium" style={styles.fieldLabel}>Employment Type</Text>
              <View style={styles.chipRow}>
                {JOB_TYPES.map((t, i) => (
                  <Pressable key={t.id} onPress={() => onChange(t.id)} style={[styles.chip, i > 0 && { marginLeft: rw(8) }, value === t.id && styles.chipActive]}>
                    <Text variant="caption" weight="medium" style={value === t.id ? styles.chipTextActive : styles.chipText}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />

          {/* Work Mode */}
          <Controller control={control} name="work_mode" render={({ field: { onChange, value } }) => (
            <View style={{ marginTop: rh(16) }}>
              <Text variant="label" weight="medium" style={styles.fieldLabel}>Work Mode</Text>
              <View style={styles.workModeRow}>
                {WORK_MODES.map((m, i) => (
                  <Pressable key={m.id} onPress={() => onChange(m.id)} style={[styles.workModeCard, i > 0 && { marginLeft: rw(10) }, value === m.id && styles.workModeCardActive]}>
                    <m.icon size={rw(22)} color={value === m.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
                    <Text variant="caption" weight="medium" style={[value === m.id ? styles.chipTextActive : styles.chipText, { marginTop: rh(6) }]}>{m.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />

          {/* Department + Positions */}
          <View style={[styles.rowGap, { marginTop: rh(16) }]}>
            <Controller control={control} name="department" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Department" placeholder="Engineering" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={styles.flex1} />
            )} />
            <Controller control={control} name="num_positions" render={({ field: { onChange, value } }) => (
              <Input label="Positions" placeholder="1" value={String(value ?? 1)} onChangeText={(v) => onChange(Number(v) || 1)} keyboardType="numeric" style={[styles.flex1, { marginLeft: rw(12) }]} />
            )} />
          </View>

          {/* Experience Level */}
          <Controller control={control} name="experience_level" render={({ field: { onChange, value } }) => (
            <View style={{ marginTop: rh(16) }}>
              <Text variant="label" weight="medium" style={styles.fieldLabel}>Experience Level</Text>
              <View style={styles.chipRow}>
                {EXP_LEVELS.map((l, i) => (
                  <Pressable key={l.id} onPress={() => onChange(l.id)} style={[styles.chip, i > 0 && { marginLeft: rw(8) }, value === l.id && styles.chipActive]}>
                    <Text variant="caption" weight="medium" style={value === l.id ? styles.chipTextActive : styles.chipText}>{l.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />
        </View>

        {/* ── Salary & Location ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <DollarSign size={rw(16)} color="#22C55E" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Salary & Location</Text>
          </View>
          <View style={styles.rowGap}>
            <Controller control={control} name="salary_min" render={({ field: { onChange, value } }) => (
              <Input label="Salary Min" placeholder="80,000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" style={styles.flex1} />
            )} />
            <Controller control={control} name="salary_max" render={({ field: { onChange, value } }) => (
              <Input label="Salary Max" placeholder="120,000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" style={[styles.flex1, { marginLeft: rw(12) }]} />
            )} />
          </View>
          <Controller control={control} name="location" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Location" placeholder="e.g. San Francisco, CA" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={{ marginTop: rh(16) }} />
          )} />
          <Controller control={control} name="deadline" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Application Deadline" placeholder="YYYY-MM-DD" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} maxLength={10} style={{ marginTop: rh(16) }} />
          )} />
        </View>

        {/* ── Required Skills ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <FileText size={rw(16)} color="#F59E0B" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Required Skills</Text>
          </View>
          <View style={styles.tagInputRow}>
            <Input placeholder="Add a skill..." value={skillInput} onChangeText={setSkillInput} onSubmitEditing={() => addTag(skillInput, skills, setSkills, setSkillInput)} style={styles.tagInput} />
            <Pressable onPress={() => addTag(skillInput, skills, setSkills, setSkillInput)} style={[styles.addBtn, { marginLeft: rw(8) }]}>
              <Plus size={rw(20)} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          <View style={styles.tagWrap}>
            {skills.map((s, i) => (
              <View key={s} style={[styles.tag, i > 0 && { marginLeft: rw(8) }]}>
                <Text variant="caption" weight="medium" style={styles.tagText}>{s}</Text>
                <Pressable onPress={() => setSkills(skills.filter((x) => x !== s))} hitSlop={8} style={{ marginLeft: rw(6) }}>
                  <X size={rw(13)} color="#2563EB" strokeWidth={2.5} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>

        {/* ── Requirements ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <FileText size={rw(16)} color="#14B8A6" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Requirements</Text>
          </View>
          <View style={styles.tagInputRow}>
            <Input placeholder="Add a requirement..." value={reqInput} onChangeText={setReqInput} onSubmitEditing={() => addTag(reqInput, requirements, setRequirements, setReqInput)} style={styles.tagInput} />
            <Pressable onPress={() => addTag(reqInput, requirements, setRequirements, setReqInput)} style={[styles.addBtn, { marginLeft: rw(8) }]}>
              <Plus size={rw(20)} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          {requirements.map((r, i) => (
            <View key={i} style={styles.listItem}>
              <Text variant="body" style={styles.listItemText}>{r}</Text>
              <Pressable onPress={() => setRequirements(requirements.filter((_, idx) => idx !== i))} hitSlop={8}>
                <X size={rw(16)} color="#EF4444" strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* ── Benefits ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <FileText size={rw(16)} color="#22C55E" strokeWidth={2} />
            <Text variant="label" weight="bold" style={[styles.sectionTitle, { marginLeft: rw(6) }]}>Benefits</Text>
          </View>
          <View style={styles.tagInputRow}>
            <Input placeholder="Add a benefit..." value={benefitInput} onChangeText={setBenefitInput} onSubmitEditing={() => addTag(benefitInput, benefits, setBenefits, setBenefitInput)} style={styles.tagInput} />
            <Pressable onPress={() => addTag(benefitInput, benefits, setBenefits, setBenefitInput)} style={[styles.addBtn, { marginLeft: rw(8) }]}>
              <Plus size={rw(20)} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          {benefits.map((b, i) => (
            <View key={i} style={styles.listItem}>
              <Text variant="body" style={styles.listItemText}>{b}</Text>
              <Pressable onPress={() => setBenefits(benefits.filter((_, idx) => idx !== i))} hitSlop={8}>
                <X size={rw(16)} color="#EF4444" strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + rh(12) }]}>
        <Button variant="outline" size="lg" style={styles.draftBtn} loading={isBusy} onPress={onSaveDraft}>
          <Text variant="label" weight="medium" style={styles.draftBtnText}>Save Draft</Text>
        </Button>
        <Pressable onPress={onPublish} disabled={isBusy} style={[styles.publishBtn, isBusy && styles.publishBtnDisabled]}>
          <LinearGradient
            colors={['#1D4ED8', '#2563EB']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.publishBtnGradient}
          >
            <Text variant="label" weight="semiBold" style={styles.btnTextWhite}>
              {editId ? 'Update & Publish' : 'Publish'}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  header:             { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(16) },
  headerBack:         {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rw(10),
  },
  headerTitle:        { fontSize: 22, fontWeight: '700', color: '#fff', letterSpacing: -0.4 },

  scroll:             { paddingBottom: rh(120) },
  centered:           { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  emptyTitle:         { color: '#0F172A', marginTop: rh(16) },
  emptyDesc:          { color: '#64748B', textAlign: 'center', marginTop: rh(8) },
  emptyBtn:           { marginTop: rh(24), borderRadius: rw(14), overflow: 'hidden' },
  emptyBtnGradient:   { paddingHorizontal: rw(24), paddingVertical: rh(14) },
  btnTextWhite:       { color: '#fff' },

  section:            { marginTop: rh(24) },
  sectionHeader:      { flexDirection: 'row', alignItems: 'center', marginBottom: rh(12) },
  sectionAccent:      { width: rw(4), height: rw(18), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:       { color: '#0F172A' },
  fieldLabel:         { color: '#374151', marginBottom: rh(8) },
  rowGap:             { flexDirection: 'row' },
  flex1:              { flex: 1 },
  textArea:           { minHeight: rh(120) },

  chipRow:            { flexDirection: 'row', flexWrap: 'wrap' },
  chip:               { paddingHorizontal: rw(12), paddingVertical: rh(8), borderRadius: rw(12), backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: rh(8) },
  chipActive:         { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  chipText:           { color: '#64748B' },
  chipTextActive:     { color: '#2563EB' },

  workModeRow:        { flexDirection: 'row' },
  workModeCard:       { flex: 1, alignItems: 'center', paddingVertical: rh(14), borderRadius: rw(14), backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  workModeCardActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },

  tagInputRow:        { flexDirection: 'row', alignItems: 'center' },
  tagInput:           { flex: 1 },
  addBtn:             { width: rw(44), height: rw(44), borderRadius: rw(12), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  tagWrap:            { flexDirection: 'row', flexWrap: 'wrap', marginTop: rh(12) },
  tag:                { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(12), paddingVertical: rh(6), borderRadius: rw(16), backgroundColor: '#EFF6FF', marginBottom: rh(8) },
  tagText:            { color: '#1D4ED8' },

  listItem:           { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(8), borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  listItemText:       { flex: 1, color: '#374151' },

  bottomBar:          { flexDirection: 'row', paddingHorizontal: hp(), paddingTop: rh(12), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  draftBtn:           { flex: 1 },
  draftBtnText:       { color: '#2563EB' },
  publishBtn:         { flex: 1, borderRadius: rw(12), overflow: 'hidden', marginLeft: rw(12) },
  publishBtnDisabled: { opacity: 0.6 },
  publishBtnGradient: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14) },
});
