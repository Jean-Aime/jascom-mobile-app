import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Input } from '@/src/components/ui/Input';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, X, Briefcase, FileText, DollarSign, MapPin, Calendar } from 'lucide-react-native';
import { useMyCompany, useCreateJob, useUpdateJob, useEmployerJobs } from '@/src/hooks/useEmployer';
import { jobPostSchema, type JobPostValues } from '@/src/features/employer/schemas';

export default function JobCreateScreen() {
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

  const { control, handleSubmit } = useForm<JobPostValues>({
    resolver: zodResolver(jobPostSchema),
    defaultValues: editingJob ? {
      title: editingJob.title,
      description: editingJob.description,
      job_type: editingJob.job_type,
      department: editingJob.department ?? '',
      experience_level: (editingJob.experience_level as 'entry' | 'mid' | 'senior' | 'lead' | 'executive' | undefined) ?? 'mid',
      salary_min: editingJob.salary_min ?? undefined,
      salary_max: editingJob.salary_max ?? undefined,
      num_positions: editingJob.num_positions,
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
      title: '', description: '', job_type: 'full_time', department: '', experience_level: 'mid',
      salary_min: undefined, salary_max: undefined, num_positions: 1, skills: [], requirements: [],
      responsibilities: [], qualifications: [], benefits: [], required_documents: [],
      location: '', deadline: '', status: 'draft',
    },
  });

  // Sync initial arrays when editing
  if (editingJob && skills.length === 0 && editingJob.skills.length > 0) setSkills(editingJob.skills);
  if (editingJob && requirements.length === 0 && editingJob.requirements.length > 0) setRequirements(editingJob.requirements);
  if (editingJob && benefits.length === 0 && editingJob.benefits.length > 0) setBenefits(editingJob.benefits);

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput('');
    }
  };
  const addRequirement = () => {
    if (reqInput.trim()) { setRequirements([...requirements, reqInput.trim()]); setReqInput(''); }
  };
  const addBenefit = () => {
    if (benefitInput.trim()) { setBenefits([...benefits, benefitInput.trim()]); setBenefitInput(''); }
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!company) { Alert.alert('No Company', 'Create a company profile first.'); return; }

    // Validate deadline if publishing
    if (values.deadline) {
      const deadlineDate = new Date(values.deadline);
      if (deadlineDate < new Date()) {
        Alert.alert('Invalid Deadline', 'Deadline cannot be in the past.');
        return;
      }
    }

    const payload = {
      company_id: company.id,
      title: values.title,
      description: values.description,
      job_type: values.job_type,
      department: values.department || null,
      experience_level: values.experience_level ?? 'mid',
      salary_min: values.salary_min ?? null,
      salary_max: values.salary_max ?? null,
      currency: 'USD',
      is_remote: (values as Record<string, unknown>).work_mode === 'remote' || (values as Record<string, unknown>).work_mode === 'hybrid',
      num_positions: values.num_positions,
      skills,
      requirements,
      responsibilities: values.responsibilities ?? [],
      qualifications: values.qualifications ?? [],
      benefits,
      required_documents: values.required_documents ?? [],
      location: values.location || null,
      deadline: values.deadline || null,
      status: 'draft',
    };

    try {
      if (editId) {
        await updateJob.mutateAsync({ id: editId, ...payload });
      } else {
        await createJob.mutateAsync(payload);
      }
      Alert.alert('Success', 'Draft saved successfully!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to save job');
    }
  });

  const onPublish = handleSubmit(async (values) => {
    if (!company) { Alert.alert('No Company', 'Create a company profile first.'); return; }

    if (!values.title || !values.description) {
      Alert.alert('Missing Fields', 'Title and description are required to publish.');
      return;
    }

    if (values.deadline) {
      const deadlineDate = new Date(values.deadline);
      if (deadlineDate < new Date()) {
        Alert.alert('Invalid Deadline', 'Deadline cannot be in the past.');
        return;
      }
    }

    const payload = {
      company_id: company.id,
      title: values.title,
      description: values.description,
      job_type: values.job_type,
      department: values.department || null,
      experience_level: values.experience_level ?? 'mid',
      salary_min: values.salary_min ?? null,
      salary_max: values.salary_max ?? null,
      currency: 'USD',
      is_remote: (values as Record<string, unknown>).work_mode === 'remote' || (values as Record<string, unknown>).work_mode === 'hybrid',
      num_positions: values.num_positions,
      skills,
      requirements,
      responsibilities: values.responsibilities ?? [],
      qualifications: values.qualifications ?? [],
      benefits,
      required_documents: values.required_documents ?? [],
      location: values.location || null,
      deadline: values.deadline || null,
      status: 'open' as const,
    };

    try {
      if (editId) {
        await updateJob.mutateAsync({ id: editId, ...payload });
      } else {
        await createJob.mutateAsync(payload);
      }
      Alert.alert('Success', 'Job published successfully!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to publish job');
    }
  });

  if (!company) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
          <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">{editId ? 'Edit Job' : 'Create Job'}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Briefcase size={56} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">No Company Found</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">Create a company profile first to post jobs.</Text>
          <Button variant="primary" className="mt-6" onPress={() => router.push('/company-setup')}><Text variant="label" weight="medium" className="text-white">Create Company</Text></Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">{editId ? 'Edit Job' : 'Create Job'}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Basic Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><Briefcase size={18} color="#2563EB" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Job Details</Text></View>
          <View style={styles.formGap}>
            <Controller control={control} name="title" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Job Title" placeholder="e.g. Senior React Developer" value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} />
            )} />
            <Controller control={control} name="description" render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
              <Input label="Job Description" placeholder="Describe the role..." value={value} onChangeText={onChange} onBlur={onBlur} error={error?.message} multiline numberOfLines={5} style={{ minHeight: 120 }} />
            )} />
            <Controller control={control} name="job_type" render={({ field: { onChange, value } }) => (
              <View>
                <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Employment Type</Text>
                <View style={styles.chipRow}>
                  {(['full_time', 'part_time', 'contract', 'temporary', 'internship'] as const).map((t) => (
                    <Pressable key={t} onPress={() => onChange(t)} style={[styles.chip, value === t && styles.chipActive]}>
                      <Text variant="caption" weight="medium" className={value === t ? 'text-primary-600' : 'text-neutral-500'}>{t.replace('_', ' ')}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )} />
            <View style={styles.rowGap}>
              <Controller control={control} name="department" render={({ field: { onChange, onBlur, value } }) => (
                <Input label="Department" placeholder="Engineering" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} className="flex-1" />
              )} />
              <Controller control={control} name="experience_level" render={({ field: { onChange, value } }) => (
                <View className="flex-1">
                  <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Experience</Text>
                  <View style={styles.chipRow}>
                    {(['entry', 'mid', 'senior', 'lead'] as const).map((l) => (
                      <Pressable key={l} onPress={() => onChange(l)} style={[styles.chip, value === l && styles.chipActive]}>
                        <Text variant="caption" weight="medium" className={value === l ? 'text-primary-600' : 'text-neutral-500'}>{l}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )} />
            </View>
            <Controller control={control} name="num_positions" render={({ field: { onChange, value } }) => (
              <Input label="Number of Positions" placeholder="1" value={String(value)} onChangeText={(v) => onChange(Number(v) || 1)} keyboardType="numeric" />
            )} />
          </View>
        </View>

        {/* Salary & Location */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><DollarSign size={18} color="#22C55E" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Salary & Location</Text></View>
          <View style={styles.formGap}>
            <View style={styles.rowGap}>
              <Controller control={control} name="salary_min" render={({ field: { onChange, value } }) => (
                <Input label="Salary Min" placeholder="80000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
              <Controller control={control} name="salary_max" render={({ field: { onChange, value } }) => (
                <Input label="Salary Max" placeholder="120000" value={value !== undefined ? String(value) : ''} onChangeText={(v) => onChange(v ? Number(v) : undefined)} keyboardType="numeric" className="flex-1" />
              )} />
            </View>
            <Controller control={control} name="location" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Location" placeholder="e.g. San Francisco, CA" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
            <Controller control={control} name="deadline" render={({ field: { onChange, onBlur, value } }) => (
              <Input label="Application Deadline (YYYY-MM-DD)" placeholder="2025-12-31" value={value ?? ''} onChangeText={onChange} onBlur={onBlur} />
            )} />
          </View>
        </View>

        {/* Skills */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><FileText size={18} color="#F59E0B" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Required Skills</Text></View>
          <View style={styles.inputRow}>
            <Input placeholder="Add a skill..." value={skillInput} onChangeText={setSkillInput} className="flex-1" />
            <Pressable onPress={addSkill} style={styles.addBtn}><Plus size={20} color="#2563EB" strokeWidth={2} /></Pressable>
          </View>
          <View style={styles.tagWrap}>
            {skills.map((s) => (
              <View key={s} style={styles.tag}>
                <Text variant="caption" weight="medium" className="text-primary-700">{s}</Text>
                <Pressable onPress={() => setSkills(skills.filter((x) => x !== s))} hitSlop={8}><X size={14} color="#2563EB" strokeWidth={2.5} /></Pressable>
              </View>
            ))}
          </View>
        </View>

        {/* Requirements */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><FileText size={18} color="#14B8A6" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Requirements</Text></View>
          <View style={styles.inputRow}>
            <Input placeholder="Add a requirement..." value={reqInput} onChangeText={setReqInput} className="flex-1" />
            <Pressable onPress={addRequirement} style={styles.addBtn}><Plus size={20} color="#2563EB" strokeWidth={2} /></Pressable>
          </View>
          {requirements.map((r, i) => (
            <View key={i} style={styles.listItem}>
              <Text variant="body" className="text-neutral-700 flex-1">{r}</Text>
              <Pressable onPress={() => setRequirements(requirements.filter((_, idx) => idx !== i))} hitSlop={8}><X size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          ))}
        </View>

        {/* Benefits */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}><FileText size={18} color="#22C55E" strokeWidth={2} /><Text variant="h4" weight="bold" className="text-neutral-900">Benefits</Text></View>
          <View style={styles.inputRow}>
            <Input placeholder="Add a benefit..." value={benefitInput} onChangeText={setBenefitInput} className="flex-1" />
            <Pressable onPress={addBenefit} style={styles.addBtn}><Plus size={20} color="#2563EB" strokeWidth={2} /></Pressable>
          </View>
          {benefits.map((b, i) => (
            <View key={i} style={styles.listItem}>
              <Text variant="body" className="text-neutral-700 flex-1">{b}</Text>
              <Pressable onPress={() => setBenefits(benefits.filter((_, idx) => idx !== i))} hitSlop={8}><X size={16} color="#EF4444" strokeWidth={2} /></Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button variant="outline" size="lg" className="flex-1 mr-3" loading={createJob.isPending || updateJob.isPending} onPress={onSubmit}>
          <Text variant="label" weight="medium" className="text-primary-600">Save Draft</Text>
        </Button>
        <Pressable onPress={onPublish} style={styles.publishBtn} disabled={createJob.isPending || updateJob.isPending}>
          <Text variant="label" weight="semiBold" className="text-white">Publish</Text>
        </Pressable>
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
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  chipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EFF6FF' },
  listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  bottomBar: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  publishBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
});
