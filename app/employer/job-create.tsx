import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import {
  ArrowLeft, Plus, X, Briefcase, FileText, DollarSign,
  Wifi, Building, GitMerge, ChevronLeft,
} from 'lucide-react-native';
import { useMyCompany, useCreateJob, useUpdateJob, useEmployerJobs } from '@/src/hooks/useEmployer';
import { jobPostSchema, type JobPostValues } from '@/src/features/employer/schemas';
import { rw, rh, hp, rf, isSmallPhone } from '@/src/utils/responsive';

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

const SHADOW = Platform.select({
  ios:     { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  android: { elevation: 2 },
  web:     { boxShadow: '0 2px 10px rgba(15,23,42,0.05)' },
}) ?? {};

export default function JobCreateScreen() {
  const insets = useSafeAreaInsets();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const { data: company } = useMyCompany();
  const { data: jobs } = useEmployerJobs();
  const createJob = useCreateJob();
  const updateJob = useUpdateJob();

  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [requirements, setRequirements] = useState<string[]>([]);
  const [reqInput, setReqInput] = useState('');
  const [benefits, setBenefits] = useState<string[]>([]);
  const [benefitInput, setBenefitInput] = useState('');

  const editingJob = editId ? jobs?.find((j) => j.id === editId) : undefined;

  if (editingJob) {
    if (skills.length === 0 && editingJob.skills.length > 0) setSkills(editingJob.skills);
    if (requirements.length === 0 && editingJob.requirements.length > 0) setRequirements(editingJob.requirements);
    if (benefits.length === 0 && editingJob.benefits.length > 0) setBenefits(editingJob.benefits);
  }

  const { control, handleSubmit } = useForm<JobPostValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(jobPostSchema) as any,
    defaultValues: editingJob ? {
      title: editingJob.title,
      description: editingJob.description,
      job_type: editingJob.job_type,
      department: editingJob.department ?? '',
      experience_level: (editingJob.experience_level as JobPostValues['experience_level']) ?? 'mid',
      work_mode: (editingJob.work_mode as JobPostValues['work_mode']) ?? 'onsite',
      salary_min: editingJob.salary_min ?? undefined,
      salary_max: editingJob.salary_max ?? undefined,
      num_positions: editingJob.num_positions ?? 1,
      skills: editingJob.skills,
      requirements: editingJob.requirements,
      responsibilities: editingJob.responsibilities,
      qualifications: editingJob.qualifications,
      benefits: editingJob.benefits,
      required_documents: editingJob.required_documents,
      location: editingJob.location ?? '',
      deadline: editingJob.deadline ?? '',
      status: editingJob.status,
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
    company_id: company!.id,
    title: values.title,
    description: values.description,
    job_type: values.job_type,
    department: values.department || null,
    experience_level: values.experience_level ?? 'mid',
    work_mode: values.work_mode,
    salary_min: values.salary_min ?? null,
    salary_max: values.salary_max ?? null,
    currency: 'USD',
    num_positions: values.num_positions,
    skills,
    requirements,
    responsibilities: values.responsibilities ?? [],
    qualifications: values.qualifications ?? [],
    benefits,
    required_documents: values.required_documents ?? [],
    location: values.location || null,
    deadline: values.deadline || null,
    status,
  });

  const validateDeadline = (deadline?: string): boolean => {
    if (!deadline) return true;
    const d = new Date(deadline);
    if (isNaN(d.getTime())) { Alert.alert('Invalid Deadline', 'Please enter a valid date (YYYY-MM-DD).'); return false; }
    if (d < new Date()) { Alert.alert('Invalid Deadline', 'Deadline cannot be in the past.'); return false; }
    return true;
  };

  const onSaveDraft = handleSubmit(async (values) => {
    if (!company) { Alert.alert('No Company', 'Create a company profile first.'); return; }
    if (!validateDeadline(values.deadline)) return;
    try {
      const payload = buildPayload(values, 'draft');
      if (editId) { await updateJob.mutateAsync({ id: editId, ...payload }); }
      else { await createJob.mutateAsync(payload); }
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
      else { await createJob.mutateAsync(payload); }
      Alert.alert('Published!', 'Your job is now live and visible to candidates.', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Failed to publish job');
    }
  });

  const isBusy = createJob.isPending || updateJob.isPending;

  // ── No company state ──
  if (!company) {
    return (
      <View style={s.container}>
        <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
          <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
            <ChevronLeft size={rw(22)} color="#0F172A" strokeWidth={2.5} />
          </Pressable>
          <Text style={s.pageTitle}>{editId ? 'Edit Job' : 'Create Job'}</Text>
        </View>
        <View style={s.centered}>
          <View style={s.emptyIconWrap}>
            <Briefcase size={rw(36)} color="#2563EB" strokeWidth={1.5} />
          </View>
          <Text style={s.emptyTitle}>No Company Found</Text>
          <Text style={s.emptyDesc}>Create a company profile first to post jobs.</Text>
          <Pressable onPress={() => router.push('/company-setup')} style={s.emptyCta}>
            <LinearGradient
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={s.emptyCtaGradient}
            >
              <Text style={s.emptyCtaText}>Create Company</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
            <ChevronLeft size={rw(22)} color="#0F172A" strokeWidth={2.5} />
          </Pressable>
          <Text style={s.pageTitle}>{editId ? 'Edit Job' : 'Create Job'}</Text>
          <View style={{ width: rw(36) }} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ═══ JOB DETAILS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: '#2563EB' }]} />
            <Text style={s.cardTitle}>Job Details</Text>
          </View>
          <Controller control={control} name="title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Job Title *" placeholder="e.g. Senior React Developer" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
          )} />
          <Controller control={control} name="description" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Job Description *" placeholder="Describe the role, responsibilities, and what you're looking for..." value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} multiline numberOfLines={5} style={[styles.mt, styles.textArea]} />
          )} />

          {/* Employment Type */}
          <Controller control={control} name="job_type" render={({ field: { onChange, value } }) => (
            <View style={styles.mt}>
              <Text style={s.fieldLabel}>Employment Type</Text>
              <View style={s.chipRow}>
                {JOB_TYPES.map((t) => (
                  <Pressable key={t.id} onPress={() => onChange(t.id)} style={[s.chip, value === t.id && s.chipActive]}>
                    <Text style={[s.chipText, value === t.id && s.chipTextActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />

          {/* Work Mode */}
          <Controller control={control} name="work_mode" render={({ field: { onChange, value } }) => (
            <View style={styles.mt}>
              <Text style={s.fieldLabel}>Work Mode</Text>
              <View style={s.workModeRow}>
                {WORK_MODES.map((m) => (
                  <Pressable key={m.id} onPress={() => onChange(m.id)} style={[s.workModeCard, value === m.id && s.workModeCardActive]}>
                    <m.icon size={rw(20)} color={value === m.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
                    <Text style={[s.workModeLabel, value === m.id && s.workModeLabelActive]}>{m.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />

          {/* Department + Positions */}
          <View style={[s.row, styles.mt]}>
            <View style={s.flex1}>
              <Controller control={control} name="department" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Department" placeholder="Engineering" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
              )} />
            </View>
            <View style={[s.flex1, { marginLeft: rw(12) }]}>
              <Controller control={control} name="num_positions" render={({ field: { onChange, value } }) => (
                <Input label="Positions" placeholder="1" value={String(value ?? 1)} onChangeText={(v) => onChange(Number(v) || 1)} keyboardType="numeric" />
              )} />
            </View>
          </View>

          {/* Experience Level */}
          <Controller control={control} name="experience_level" render={({ field: { onChange, value } }) => (
            <View style={styles.mt}>
              <Text style={s.fieldLabel}>Experience Level</Text>
              <View style={s.chipRow}>
                {EXP_LEVELS.map((l) => (
                  <Pressable key={l.id} onPress={() => onChange(l.id)} style={[s.chip, value === l.id && s.chipActive]}>
                    <Text style={[s.chipText, value === l.id && s.chipTextActive]}>{l.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )} />
        </View>

        {/* ═══ SALARY & LOCATION ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: '#22C55E' }]} />
            <Text style={s.cardTitle}>Salary & Location</Text>
          </View>
          <View style={s.row}>
            <View style={s.flex1}>
              <Controller control={control} name="salary_min" render={({ field: { onChange, value } }) => (
                <Input label="Salary Min" placeholder="80,000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
              )} />
            </View>
            <View style={[s.flex1, { marginLeft: rw(12) }]}>
              <Controller control={control} name="salary_max" render={({ field: { onChange, value } }) => (
                <Input label="Salary Max" placeholder="120,000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" />
              )} />
            </View>
          </View>
          <Controller control={control} name="location" render={({ field: { onChange, onBlur, value } }) => (
            <Input label="Location" placeholder="e.g. San Francisco, CA" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} style={styles.mt} />
          )} />
          <Controller control={control} name="deadline" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input label="Application Deadline" placeholder="YYYY-MM-DD" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} error={error?.message} maxLength={10} style={styles.mt} />
          )} />
        </View>

        {/* ═══ REQUIRED SKILLS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={s.cardTitle}>Required Skills</Text>
          </View>
          <View style={s.tagInputRow}>
            <View style={s.tagInputWrap}>
              <Input placeholder="Add a skill..." value={skillInput} onChangeText={setSkillInput} onSubmitEditing={() => addTag(skillInput, skills, setSkills, setSkillInput)} />
            </View>
            <Pressable onPress={() => addTag(skillInput, skills, setSkills, setSkillInput)} style={s.addBtn}>
              <Plus size={rw(18)} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          {skills.length > 0 && (
            <View style={s.tagWrap}>
              {skills.map((sk) => (
                <View key={sk} style={s.tag}>
                  <Text style={s.tagText}>{sk}</Text>
                  <Pressable onPress={() => setSkills(skills.filter((x) => x !== sk))} hitSlop={8}>
                    <X size={rw(12)} color="#2563EB" strokeWidth={2.5} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* ═══ REQUIREMENTS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: '#0D9488' }]} />
            <Text style={s.cardTitle}>Requirements</Text>
          </View>
          <View style={s.tagInputRow}>
            <View style={s.tagInputWrap}>
              <Input placeholder="Add a requirement..." value={reqInput} onChangeText={setReqInput} onSubmitEditing={() => addTag(reqInput, requirements, setRequirements, setReqInput)} />
            </View>
            <Pressable onPress={() => addTag(reqInput, requirements, setRequirements, setReqInput)} style={s.addBtn}>
              <Plus size={rw(18)} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          {requirements.map((r, i) => (
            <View key={i} style={s.listItem}>
              <View style={[s.listBullet, { backgroundColor: '#0D9488' }]} />
              <Text style={s.listItemText}>{r}</Text>
              <Pressable onPress={() => setRequirements(requirements.filter((_, idx) => idx !== i))} hitSlop={8}>
                <X size={rw(14)} color="#EF4444" strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>

        {/* ═══ BENEFITS ═══ */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <View style={[s.sectionDot, { backgroundColor: '#8B5CF6' }]} />
            <Text style={s.cardTitle}>Benefits</Text>
          </View>
          <View style={s.tagInputRow}>
            <View style={s.tagInputWrap}>
              <Input placeholder="Add a benefit..." value={benefitInput} onChangeText={setBenefitInput} onSubmitEditing={() => addTag(benefitInput, benefits, setBenefits, setBenefitInput)} />
            </View>
            <Pressable onPress={() => addTag(benefitInput, benefits, setBenefits, setBenefitInput)} style={s.addBtn}>
              <Plus size={rw(18)} color="#2563EB" strokeWidth={2.5} />
            </Pressable>
          </View>
          {benefits.map((b, i) => (
            <View key={i} style={s.listItem}>
              <View style={[s.listBullet, { backgroundColor: '#8B5CF6' }]} />
              <Text style={s.listItemText}>{b}</Text>
              <Pressable onPress={() => setBenefits(benefits.filter((_, idx) => idx !== i))} hitSlop={8}>
                <X size={rw(14)} color="#EF4444" strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ═══ BOTTOM BAR ═══ */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + rh(12) }]}>
        <Pressable onPress={onSaveDraft} disabled={isBusy} style={[s.draftBtn, isBusy && { opacity: 0.5 }]}>
          <Text style={s.draftBtnText}>Save Draft</Text>
        </Pressable>
        <Pressable onPress={onPublish} disabled={isBusy} style={[s.publishBtn, isBusy && { opacity: 0.5 }]}>
          <LinearGradient
            colors={['#2563EB', '#1D4ED8']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.publishBtnGradient}
          >
            <Text style={s.publishBtnText}>{editId ? 'Update & Publish' : 'Publish Job'}</Text>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const styles = StyleSheet.create({
  mt: { marginTop: rh(14) },
  textArea: { minHeight: rh(100) },
});

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header ──
  headerArea: { paddingHorizontal: hp(), marginBottom: rh(8) },
  headerRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn:    { width: rw(36), height: rw(36), borderRadius: rw(12), backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  pageTitle:  { fontSize: rf(20, 17, 24), fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },

  // ── Scroll ──
  scroll: { paddingBottom: rh(120) },

  // ── Card ──
  card:       { backgroundColor: '#fff', borderRadius: rw(16), padding: rw(18), marginBottom: rh(12), borderWidth: 1, borderColor: '#F1F5F9', ...SHADOW },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: rh(16) },
  sectionDot: { width: rw(8), height: rw(8), borderRadius: rw(4), marginRight: rw(10) },
  cardTitle:  { fontSize: 15, fontWeight: '700', color: '#0F172A', letterSpacing: -0.1 },

  // ── Form ──
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: rh(8) },
  row:        { flexDirection: 'row' },
  flex1:      { flex: 1 },

  // ── Chips ──
  chipRow:          { flexDirection: 'row', flexWrap: 'wrap', gap: rw(8) },
  chip:             { paddingHorizontal: rw(14), paddingVertical: rh(8), borderRadius: rw(20), backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#E2E8F0' },
  chipActive:       { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  chipText:         { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipTextActive:   { color: '#2563EB' },

  workModeRow:       { flexDirection: 'row', gap: rw(10) },
  workModeCard:      { flex: 1, alignItems: 'center', paddingVertical: rh(14), borderRadius: rw(14), backgroundColor: '#F8FAFC', borderWidth: 1.5, borderColor: '#E2E8F0', gap: rh(6) },
  workModeCardActive:{ borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  workModeLabel:     { fontSize: 12, fontWeight: '600', color: '#64748B' },
  workModeLabelActive:{ color: '#2563EB' },

  // ── Tag Input ──
  tagInputRow:  { flexDirection: 'row', alignItems: 'center', gap: rw(10) },
  tagInputWrap: { flex: 1 },
  addBtn:       { width: rw(44), height: rw(44), borderRadius: rw(12), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#DBEAFE' },
  tagWrap:      { flexDirection: 'row', flexWrap: 'wrap', marginTop: rh(12), gap: rw(8) },
  tag:          { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rw(12), paddingVertical: rh(6), borderRadius: rw(20), backgroundColor: '#EFF6FF', gap: rw(6) },
  tagText:      { fontSize: 13, fontWeight: '600', color: '#1D4ED8' },

  // ── List Items ──
  listItem:     { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(10), borderBottomWidth: 1, borderBottomColor: '#F8FAFC', gap: rw(10) },
  listBullet:   { width: rw(6), height: rw(6), borderRadius: rw(3) },
  listItemText: { flex: 1, fontSize: 13, color: '#374151', fontWeight: '500' },

  // ── Empty ──
  centered:      { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  emptyIconWrap: { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginBottom: rh(16) },
  emptyTitle:    { fontSize: rf(18, 16, 20), fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  emptyDesc:     { fontSize: 14, color: '#64748B', textAlign: 'center', marginTop: rh(8), lineHeight: 21 },
  emptyCta:      { marginTop: rh(24), borderRadius: rw(14), overflow: 'hidden' },
  emptyCtaGradient: { paddingHorizontal: rw(24), paddingVertical: rh(14), alignItems: 'center', justifyContent: 'center' },
  emptyCtaText:  { fontSize: 15, fontWeight: '700', color: '#fff' },

  // ── Bottom Bar ──
  bottomBar:       { flexDirection: 'row', paddingHorizontal: hp(), paddingTop: rh(12), backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0', gap: rw(12) },
  draftBtn:        { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14), borderRadius: rw(14), borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  draftBtnText:    { fontSize: 14, fontWeight: '700', color: '#64748B' },
  publishBtn:      { flex: 1.5, borderRadius: rw(14), overflow: 'hidden' },
  publishBtnGradient: { alignItems: 'center', justifyContent: 'center', paddingVertical: rh(14) },
  publishBtnText:  { fontSize: 14, fontWeight: '700', color: '#fff' },
});
