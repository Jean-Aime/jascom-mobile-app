import { useState, useCallback, useEffect } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, TextInput,
  ActivityIndicator, Alert, Switch, Text, Image,
  type TextInputProps,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, Check, ChevronDown, ChevronUp,
  User, MapPin, Briefcase, GraduationCap,
  Building2, Wrench, Upload, Award, Globe, Users, Settings,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useUpdateSkill, useUploadAvatar, useUploadCV, useReferences, useSaveReference, useDeleteReference, useJobPreferences, useSaveJobPreferences } from '@/src/hooks/useJobSeekerV2';
import {
  useUpdateProfile,
  useEducation, useSaveEducation, useDeleteEducation,
  useWorkExperience, useSaveWorkExperience, useDeleteWorkExperience,
  useUserSkills, useAddSkill, useDeleteSkill,
  useCertificates, useSaveCertificate, useDeleteCertificate,
} from '@/src/hooks/useJobSeeker';

// ── Types ─────────────────────────────────────────────────────────────────────

type SectionKey =
  | 'personal' | 'address' | 'professional'
  | 'education' | 'experience' | 'skills'
  | 'documents' | 'certificates' | 'portfolio'
  | 'references' | 'preferences';

const SECTIONS: { key: SectionKey; label: string; icon: typeof User }[] = [
  { key: 'personal',     label: 'Personal Info',    icon: User },
  { key: 'address',      label: 'Address',          icon: MapPin },
  { key: 'professional', label: 'Professional',     icon: Briefcase },
  { key: 'education',    label: 'Education',        icon: GraduationCap },
  { key: 'experience',   label: 'Work Experience',  icon: Building2 },
  { key: 'skills',       label: 'Skills',           icon: Wrench },
  { key: 'documents',    label: 'Documents',        icon: Upload },
  { key: 'certificates', label: 'Certificates',     icon: Award },
  { key: 'portfolio',    label: 'Portfolio & Links', icon: Globe },
  { key: 'references',   label: 'References',       icon: Users },
  { key: 'preferences',  label: 'Job Preferences',  icon: Settings },
];

// ── Shared Field component ────────────────────────────────────────────────────

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
}

function Field({ label, error, hint, required, style, ...rest }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const isMultiline = rest.multiline === true;
  const borderColor = error ? '#EF4444' : focused ? '#2563EB' : '#E2E8F0';
  const bgColor     = error ? '#FEF2F2' : focused ? '#EFF6FF' : '#F8FAFC';

  return (
    <View style={f.wrap}>
      <View style={f.labelRow}>
        <Text style={f.label}>
          {label}{required ? <Text style={f.req}> *</Text> : null}
        </Text>
        {rest.maxLength && isMultiline && typeof rest.value === 'string' ? (
          <Text style={f.count}>{rest.value.length}/{rest.maxLength}</Text>
        ) : null}
      </View>
      <View style={[f.inputWrap, { borderColor, backgroundColor: bgColor }, isMultiline && f.multiWrap]}>
        <TextInput
          style={[f.input, isMultiline && f.multiInput, style]}
          placeholderTextColor="#94A3B8"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={isMultiline ? 'top' : 'center'}
          {...rest}
        />
      </View>
      {error ? <Text style={f.error}>{error}</Text> : null}
      {!error && hint ? <Text style={f.hint}>{hint}</Text> : null}
    </View>
  );
}

const f = StyleSheet.create({
  wrap:      { gap: 5 },
  labelRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label:     { fontSize: 13, fontWeight: '600', color: '#334155' },
  req:       { color: '#EF4444', fontWeight: '700' },
  count:     { fontSize: 11, color: '#94A3B8' },
  inputWrap: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  multiWrap: { paddingVertical: 10, minHeight: 100 },
  input:     { fontSize: 15, color: '#0F172A', padding: 0, margin: 0 },
  multiInput:{ minHeight: 80, lineHeight: 22 },
  error:     { fontSize: 12, color: '#EF4444', fontWeight: '500' },
  hint:      { fontSize: 12, color: '#94A3B8', lineHeight: 17 },
});

// ── MonthYearPicker ───────────────────────────────────────────────────────────

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const CUR_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 80 }, (_, i) => String(CUR_YEAR - i));

function MonthYearPicker({ label, value, onChange, error, required }: {
  label: string; value: string; onChange: (v: string) => void;
  error?: string; required?: boolean;
}) {
  const parts    = value ? value.split('-') : [];
  const selYear  = parts[0] ?? '';
  const selMonth = parts[1] ?? '';

  const setYear  = (y: string) => onChange(y ? `${y}-${selMonth || '01'}` : '');
  const setMonth = (m: string) => onChange(m ? `${selYear || String(CUR_YEAR)}-${m}` : '');

  return (
    <View style={f.wrap}>
      <View style={f.labelRow}>
        <Text style={f.label}>{label}{required ? <Text style={f.req}> *</Text> : null}</Text>
      </View>
      <View style={py.row}>
        <View style={[py.box, error && py.boxErr, { flex: 1.4 }]}>
          <Text style={py.boxLabel}>Month</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={py.scroll}>
            {MONTHS.map((m, i) => {
              const val = String(i + 1).padStart(2, '0');
              const active = selMonth === val;
              return (
                <Pressable key={val} style={[py.item, active && py.itemActive]} onPress={() => setMonth(val)}>
                  <Text style={[py.itemText, active && py.itemTextActive]}>{m}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        <View style={[py.box, error && py.boxErr, { flex: 1 }]}>
          <Text style={py.boxLabel}>Year</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={py.scroll}>
            {YEARS.map((y) => {
              const active = selYear === y;
              return (
                <Pressable key={y} style={[py.item, active && py.itemActive]} onPress={() => setYear(y)}>
                  <Text style={[py.itemText, active && py.itemTextActive]}>{y}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
      {value ? (
        <Text style={f.hint}>Selected: {MONTHS[parseInt(selMonth, 10) - 1]} {selYear}</Text>
      ) : null}
      {error ? <Text style={f.error}>{error}</Text> : null}
    </View>
  );
}

const py = StyleSheet.create({
  row:          { flexDirection: 'row', gap: 10 },
  box:          { borderWidth: 1.5, borderColor: '#E2E8F0', borderRadius: 10, backgroundColor: '#F8FAFC', overflow: 'hidden' },
  boxErr:       { borderColor: '#EF4444' },
  boxLabel:     { fontSize: 11, fontWeight: '600', color: '#94A3B8', paddingHorizontal: 10, paddingTop: 7, textTransform: 'uppercase', letterSpacing: 0.4 },
  scroll:       { paddingHorizontal: 8, paddingBottom: 8, gap: 4, flexDirection: 'row', alignItems: 'center' },
  item:         { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  itemActive:   { backgroundColor: '#2563EB' },
  itemText:     { fontSize: 13, fontWeight: '600', color: '#64748B' },
  itemTextActive: { color: '#fff' },
});

// ── Accordion wrapper ─────────────────────────────────────────────────────────

function Section({ sectionKey, label, icon: Icon, open, onToggle, children, done }: {
  sectionKey: SectionKey;
  label: string;
  icon: typeof User;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  done?: boolean;
}) {
  return (
    <View style={s.section}>
      <Pressable style={s.sectionHeader} onPress={onToggle} accessibilityRole="button">
        <View style={[s.sectionIconWrap, done && s.sectionIconDone]}>
          <Icon size={18} color={done ? '#16A34A' : '#2563EB'} strokeWidth={2} />
        </View>
        <Text style={s.sectionLabel}>{label}</Text>
        {done ? <Check size={15} color="#16A34A" strokeWidth={3} style={{ marginRight: 4 }} /> : null}
        {open
          ? <ChevronUp size={18} color="#94A3B8" strokeWidth={2} />
          : <ChevronDown size={18} color="#94A3B8" strokeWidth={2} />}
      </Pressable>
      {open ? <View style={s.sectionBody}>{children}</View> : null}
    </View>
  );
}

// ── Personal section ──────────────────────────────────────────────────────────

const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
] as const;

type PersonalErrors = { firstName?: string; lastName?: string; dob?: string; bio?: string };

function PersonalSection({ onSaved }: { onSaved: () => void }) {
  const profile       = useAuthStore((s) => s.profile);
  const user          = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();

  const [firstName,   setFirstName]   = useState(profile?.first_name  ?? '');
  const [lastName,    setLastName]    = useState(profile?.last_name   ?? '');
  const [dob,         setDob]         = useState(profile?.date_of_birth ? profile.date_of_birth.slice(0, 7) : '');
  const [gender,      setGender]      = useState(profile?.gender      ?? '');
  const [nationality, setNationality] = useState(profile?.nationality ?? '');
  const [bio,         setBio]         = useState(profile?.bio         ?? '');
  const [errors,      setErrors]      = useState<PersonalErrors>({});
  const [apiError,    setApiError]    = useState('');
  const [saved,       setSaved]       = useState(false);

  // Sync state when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setFirstName(profile.first_name ?? '');
      setLastName(profile.last_name ?? '');
      setDob(profile.date_of_birth ? profile.date_of_birth.slice(0, 7) : '');
      setGender(profile.gender ?? '');
      setNationality(profile.nationality ?? '');
      setBio(profile.bio ?? '');
    }
  }, [profile?.id]); // Only sync once per profile load

  const validate = useCallback((): boolean => {
    const next: PersonalErrors = {};
    if (!firstName.trim()) next.firstName = 'First name is required.';
    else if (firstName.trim().length < 2) next.firstName = 'At least 2 characters.';
    if (!lastName.trim()) next.lastName = 'Last name is required.';
    else if (lastName.trim().length < 2) next.lastName = 'At least 2 characters.';
    if (bio && bio.length > 500) next.bio = 'Max 500 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [firstName, lastName, bio]);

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
        date_of_birth: dob ? `${dob}-01` : null,
        gender:        gender      || null,
        nationality:   nationality.trim() || null,
        bio:           bio.trim()  || null,
      });
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [user, firstName, lastName, dob, gender, nationality, bio, validate, updateProfile, onSaved]);

  return (
    <View style={s.formGap}>
      {/* Name */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Full Name</Text>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Field label="First Name" required value={firstName}
              onChangeText={(t) => { setFirstName(t); setErrors((e) => ({ ...e, firstName: undefined })); }}
              placeholder="John" autoCapitalize="words" error={errors.firstName} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Last Name" required value={lastName}
              onChangeText={(t) => { setLastName(t); setErrors((e) => ({ ...e, lastName: undefined })); }}
              placeholder="Doe" autoCapitalize="words" error={errors.lastName} />
          </View>
        </View>
      </View>

      {/* DOB + Nationality */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Background</Text>
        <MonthYearPicker label="Date of Birth" value={dob}
          onChange={(v) => { setDob(v); setErrors((e) => ({ ...e, dob: undefined })); }}
          error={errors.dob} />
        <Field label="Nationality" value={nationality} onChangeText={setNationality}
          placeholder="e.g. Rwandan" autoCapitalize="words" />
      </View>

      {/* Gender */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Gender</Text>
        <View style={s.chipRow}>
          {GENDER_OPTIONS.map((opt) => {
            const active = gender === opt.value;
            return (
              <Pressable key={opt.value}
                style={[s.chip, active && s.chipActive]}
                onPress={() => setGender(active ? '' : opt.value)}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Bio */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Short Bio</Text>
        <Field label="Bio" value={bio}
          onChangeText={(t) => { setBio(t); setErrors((e) => ({ ...e, bio: undefined })); }}
          placeholder="A brief intro shown on your profile..."
          multiline maxLength={500} error={errors.bio} />
      </View>

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

      {saved ? (
        <View style={s.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={s.savedText}>Personal info saved</Text>
        </View>
      ) : (
        <Pressable
          style={[s.saveBtn, updateProfile.isPending && s.saveBtnDisabled]}
          onPress={handleSave}
          disabled={updateProfile.isPending}>
          {updateProfile.isPending
            ? <ActivityIndicator color="#fff" size="small" />
            : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>Save Personal Info</Text></>}
        </Pressable>
      )}
    </View>
  );
}

// ── Preferences section ────────────────────────────────────────────────────

const INDUSTRY_OPTIONS = [
  'Technology','Finance','Healthcare','Education','Construction',
  'Retail','Hospitality','Manufacturing','Agriculture','Media',
  'NGO / Non-profit','Government','Transport & Logistics','Other',
];
const CATEGORY_OPTIONS = [
  'Software Development','Design & Creative','Marketing','Sales',
  'Customer Service','Finance & Accounting','Human Resources',
  'Project Management','Engineering','Data & Analytics',
  'Legal','Operations','Teaching & Training','Other',
];
const JOB_TYPE_OPTIONS = [
  { value: 'full_time', label: 'Full-time' }, { value: 'part_time', label: 'Part-time' },
  { value: 'contract',  label: 'Contract'  }, { value: 'temporary', label: 'Temporary' },
  { value: 'internship',label: 'Internship'},
];
const WORK_ARR_OPTIONS = [
  { value: 'remote', label: 'Remote' }, { value: 'hybrid', label: 'Hybrid' }, { value: 'onsite', label: 'On-site' },
];
const AVAIL_OPTIONS = [
  { value: 'immediate',  label: 'Immediately' }, { value: '2_weeks',   label: '2 Weeks' },
  { value: '1_month',    label: '1 Month'      }, { value: 'negotiable',label: 'Negotiable'},
];

function toggleItem(arr: string[], val: string): string[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

function PreferencesSection({ onSaved }: { onSaved: () => void }) {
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
  const [apiError,      setApiError]      = useState('');
  const [saved,         setSaved]         = useState(false);

  useEffect(() => {
    if (existing && !seeded) {
      setIndustries(existing.preferred_industries   ?? []);
      setCategories(existing.preferred_categories   ?? []);
      setJobTypes(existing.preferred_job_types       ?? []);
      setArrangements(existing.preferred_work_arrangements ?? []);
      setLocations(existing.preferred_locations      ?? []);
      setSalaryMin(existing.salary_min != null ? String(existing.salary_min) : '');
      setSalaryMax(existing.salary_max != null ? String(existing.salary_max) : '');
      setCurrency(existing.salary_currency ?? 'USD');
      setAvailability(existing.availability ?? '');
      setRelocate(existing.willing_to_relocate ?? false);
      setSeeded(true);
    }
  }, [existing, seeded]);

  const addLocation = useCallback(() => {
    const val = locationInput.trim();
    if (!val || locations.includes(val)) return;
    setLocations((p) => [...p, val]);
    setLocationInput('');
  }, [locationInput, locations]);

  const handleSave = useCallback(async () => {
    setApiError('');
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
      onSaved();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [industries, categories, jobTypes, arrangements, locations, salaryMin, salaryMax, currency, availability, relocate, savePrefs, onSaved]);

  return (
    <View style={s.formGap}>
      {/* Industries */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Industries</Text>
        <View style={s.chipRow}>
          {INDUSTRY_OPTIONS.map((opt) => {
            const active = industries.includes(opt);
            return (
              <Pressable key={opt} style={[s.chip, active && s.chipActive]}
                onPress={() => setIndustries((p) => toggleItem(p, opt))}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Categories */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Job Categories</Text>
        <View style={s.chipRow}>
          {CATEGORY_OPTIONS.map((opt) => {
            const active = categories.includes(opt);
            return (
              <Pressable key={opt} style={[s.chip, active && s.chipActive]}
                onPress={() => setCategories((p) => toggleItem(p, opt))}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Job Types + Work Arrangement */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Job Type</Text>
        <View style={s.chipRow}>
          {JOB_TYPE_OPTIONS.map((opt) => {
            const active = jobTypes.includes(opt.value);
            return (
              <Pressable key={opt.value} style={[s.chip, active && s.chipActive]}
                onPress={() => setJobTypes((p) => toggleItem(p, opt.value))}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[s.cardLabel, { marginTop: 8 }]}>Work Arrangement</Text>
        <View style={s.chipRow}>
          {WORK_ARR_OPTIONS.map((opt) => {
            const active = arrangements.includes(opt.value);
            return (
              <Pressable key={opt.value} style={[s.chip, active && s.chipActive]}
                onPress={() => setArrangements((p) => toggleItem(p, opt.value))}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Preferred Locations */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Preferred Locations</Text>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Field label="" value={locationInput} onChangeText={setLocationInput}
              placeholder="e.g. Kigali, Rwanda" autoCapitalize="words"
              onSubmitEditing={addLocation} returnKeyType="done" />
          </View>
          <Pressable style={s.locAddBtn} onPress={addLocation}>
            <Text style={s.locAddBtnText}>Add</Text>
          </Pressable>
        </View>
        {locations.length > 0 ? (
          <View style={s.chipRow}>
            {locations.map((loc) => (
              <Pressable key={loc}
                style={[s.chip, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
                onPress={() => setLocations((p) => p.filter((l) => l !== loc))}>
                <Text style={[s.chipText, { color: '#2563EB' }]}>{loc} ×</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {/* Salary */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Salary Expectation</Text>
        <Text style={f.hint}>Optional. Monthly figures.</Text>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Field label="Min" value={salaryMin}
              onChangeText={(t) => setSalaryMin(t.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 500" keyboardType="numeric" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Max" value={salaryMax}
              onChangeText={(t) => setSalaryMax(t.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 1500" keyboardType="numeric" />
          </View>
        </View>
        <Field label="Currency" value={currency} onChangeText={setCurrency}
          placeholder="USD" autoCapitalize="characters" autoCorrect={false} maxLength={3}
          hint="3-letter code e.g. USD, RWF, EUR" />
      </View>

      {/* Availability */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Availability</Text>
        <View style={s.chipRow}>
          {AVAIL_OPTIONS.map((opt) => {
            const active = availability === opt.value;
            return (
              <Pressable key={opt.value} style={[s.chip, active && s.chipActive]}
                onPress={() => setAvailability(opt.value)}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Relocation */}
      <View style={s.card}>
        <View style={s.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={f.label}>Willing to Relocate</Text>
            <Text style={f.hint}>Let employers know you are open to moving.</Text>
          </View>
          <Switch value={relocate} onValueChange={setRelocate}
            trackColor={{ false: '#E2E8F0', true: '#93C5FD' }} thumbColor={relocate ? '#2563EB' : '#94A3B8'} />
        </View>
      </View>

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

      {saved ? (
        <View style={s.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={s.savedText}>Preferences saved</Text>
        </View>
      ) : (
        <Pressable style={[s.saveBtn, savePrefs.isPending && s.saveBtnDisabled]}
          onPress={handleSave} disabled={savePrefs.isPending}>
          {savePrefs.isPending
            ? <ActivityIndicator color="#fff" size="small" />
            : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>Save Preferences</Text></>}
        </Pressable>
      )}
    </View>
  );
}

// ── References section ────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RefForm = {
  id?: string;
  full_name: string; company: string; position: string;
  phone: string; email: string; relationship: string;
};
type RefErrors = { full_name?: string; email?: string };
const EMPTY_REF: RefForm = { full_name: '', company: '', position: '', phone: '', email: '', relationship: '' };

function ReferencesSection({ onSaved }: { onSaved: () => void }) {
  const { data: records = [], isLoading } = useReferences();
  const saveRef   = useSaveReference();
  const deleteRef = useDeleteReference();

  const [form,     setForm]     = useState<RefForm | null>(null);
  const [errors,   setErrors]   = useState<RefErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_REF }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((r: RefForm) => { setForm({ ...r }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);
  const setField  = useCallback(<K extends keyof RefForm>(k: K, v: RefForm[K]) => {
    setForm((f) => f ? { ...f, [k]: v } : f);
    setErrors((e) => ({ ...e, [k]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: RefErrors = {};
    if (!form.full_name.trim()) next.full_name = 'Full name is required.';
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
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
      onSaved();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveRef, closeForm, onSaved]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try { await deleteRef.mutateAsync(id); }
    catch (err: unknown) { setApiError(err instanceof Error ? err.message : 'Failed to delete.'); }
    finally { setDeleting(null); }
  }, [deleteRef]);

  if (isLoading) return <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} />;

  // ─ Form view ─
  if (form !== null) {
    return (
      <View style={s.formGap}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Contact</Text>
          <Field label="Full Name" required value={form.full_name}
            onChangeText={(t) => setField('full_name', t)}
            placeholder="e.g. Jane Smith" autoCapitalize="words" error={errors.full_name} />
          <Field label="Company" value={form.company}
            onChangeText={(t) => setField('company', t)}
            placeholder="e.g. Andela Rwanda" autoCapitalize="words" />
          <Field label="Position" value={form.position}
            onChangeText={(t) => setField('position', t)}
            placeholder="e.g. Engineering Manager" autoCapitalize="words" />
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Reach</Text>
          <Field label="Phone" value={form.phone}
            onChangeText={(t) => setField('phone', t)}
            placeholder="e.g. +250 788 000 000" keyboardType="phone-pad" autoCorrect={false} />
          <Field label="Email" value={form.email}
            onChangeText={(t) => setField('email', t)}
            placeholder="e.g. jane@company.com" keyboardType="email-address"
            autoCapitalize="none" autoCorrect={false} error={errors.email} />
          <Field label="Relationship" value={form.relationship}
            onChangeText={(t) => setField('relationship', t)}
            placeholder="e.g. Former Manager, Colleague" autoCapitalize="words" />
        </View>

        {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

        <View style={s.row}>
          <Pressable style={[s.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <Text style={s.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable style={[s.saveBtn, { flex: 2 }, saveRef.isPending && s.saveBtnDisabled]}
            onPress={handleSave} disabled={saveRef.isPending}>
            {saveRef.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>{form.id ? 'Update' : 'Add Reference'}</Text></>}
          </Pressable>
        </View>
      </View>
    );
  }

  // ─ List view ─
  return (
    <View style={s.formGap}>
      {records.length === 0 ? (
        <View style={s.emptyBox}>
          <Users size={32} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={s.emptyText}>No references added yet</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={s.recordCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.recordTitle}>{rec.full_name}</Text>
              {(rec.position || rec.company) ? (
                <Text style={s.recordSub}>{[rec.position, rec.company].filter(Boolean).join(' · ')}</Text>
              ) : null}
              {rec.relationship ? <Text style={s.recordMeta}>{rec.relationship}</Text> : null}
              {(rec.phone || rec.email) ? (
                <Text style={s.recordMeta}>{[rec.phone, rec.email].filter(Boolean).join(' · ')}</Text>
              ) : null}
            </View>
            <View style={s.recordActions}>
              <Pressable style={s.recordBtn} hitSlop={6}
                onPress={() => openEdit({ id: rec.id, full_name: rec.full_name, company: rec.company ?? '', position: rec.position ?? '', phone: rec.phone ?? '', email: rec.email ?? '', relationship: rec.relationship ?? '' })}>
                <Text style={s.recordBtnEdit}>Edit</Text>
              </Pressable>
              <Pressable style={s.recordBtn} hitSlop={6} disabled={deleting === rec.id}
                onPress={() => handleDelete(rec.id)}>
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Text style={s.recordBtnDel}>Del</Text>}
              </Pressable>
            </View>
          </View>
        ))
      )}
      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}
      <Pressable style={s.addBtn} onPress={openAdd}>
        <Text style={s.addBtnText}>+ Add Reference</Text>
      </Pressable>
    </View>
  );
}

// ── Portfolio section ────────────────────────────────────────────────────

const URL_RE = /^https?:\/\/.+\..+/;
const validateUrl = (v: string) => v === '' ? undefined : URL_RE.test(v) ? undefined : 'Must start with http:// or https://';

type PortfolioErrors = {
  portfolio_website?: string; github_url?: string; linkedin_url?: string;
  behance_url?: string; dribbble_url?: string; personal_website?: string;
};

function PortfolioSection({ onSaved }: { onSaved: () => void }) {
  const profile       = useAuthStore((s) => s.profile);
  const user          = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();

  const [portfolioWebsite, setPortfolioWebsite] = useState(profile?.portfolio_website ?? '');
  const [githubUrl,        setGithubUrl]        = useState(profile?.github_url        ?? '');
  const [linkedinUrl,      setLinkedinUrl]      = useState(profile?.linkedin_url      ?? '');
  const [behanceUrl,       setBehanceUrl]       = useState(profile?.behance_url       ?? '');
  const [dribbbleUrl,      setDribbbleUrl]      = useState(profile?.dribbble_url      ?? '');
  const [personalWebsite,  setPersonalWebsite]  = useState(profile?.personal_website  ?? '');
  const [errors,           setErrors]           = useState<PortfolioErrors>({});
  const [apiError,         setApiError]         = useState('');
  const [saved,            setSaved]            = useState(false);

  // Sync state when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setPortfolioWebsite(profile.portfolio_website ?? '');
      setGithubUrl(profile.github_url ?? '');
      setLinkedinUrl(profile.linkedin_url ?? '');
      setBehanceUrl(profile.behance_url ?? '');
      setDribbbleUrl(profile.dribbble_url ?? '');
      setPersonalWebsite(profile.personal_website ?? '');
    }
  }, [profile?.id]);

  const validate = useCallback((): boolean => {
    const next: PortfolioErrors = {
      portfolio_website: validateUrl(portfolioWebsite),
      github_url:        validateUrl(githubUrl),
      linkedin_url:      validateUrl(linkedinUrl),
      behance_url:       validateUrl(behanceUrl),
      dribbble_url:      validateUrl(dribbbleUrl),
      personal_website:  validateUrl(personalWebsite),
    };
    (Object.keys(next) as (keyof PortfolioErrors)[]).forEach((k) => next[k] === undefined && delete next[k]);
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
      onSaved();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [user, portfolioWebsite, githubUrl, linkedinUrl, behanceUrl, dribbbleUrl, personalWebsite, validate, updateProfile, onSaved]);

  return (
    <View style={s.formGap}>
      <View style={s.card}>
        <Text style={s.cardLabel}>Work Profiles</Text>
        <Field label="Portfolio Website" value={portfolioWebsite}
          onChangeText={(t) => { setPortfolioWebsite(t); setErrors((e) => ({ ...e, portfolio_website: undefined })); }}
          placeholder="https://myportfolio.com" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.portfolio_website} />
        <Field label="GitHub" value={githubUrl}
          onChangeText={(t) => { setGithubUrl(t); setErrors((e) => ({ ...e, github_url: undefined })); }}
          placeholder="https://github.com/username" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.github_url} />
        <Field label="LinkedIn" value={linkedinUrl}
          onChangeText={(t) => { setLinkedinUrl(t); setErrors((e) => ({ ...e, linkedin_url: undefined })); }}
          placeholder="https://linkedin.com/in/username" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.linkedin_url} />
      </View>

      <View style={s.card}>
        <Text style={s.cardLabel}>Creative Profiles</Text>
        <Field label="Behance" value={behanceUrl}
          onChangeText={(t) => { setBehanceUrl(t); setErrors((e) => ({ ...e, behance_url: undefined })); }}
          placeholder="https://behance.net/username" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.behance_url} />
        <Field label="Dribbble" value={dribbbleUrl}
          onChangeText={(t) => { setDribbbleUrl(t); setErrors((e) => ({ ...e, dribbble_url: undefined })); }}
          placeholder="https://dribbble.com/username" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.dribbble_url} />
        <Field label="Personal Website" value={personalWebsite}
          onChangeText={(t) => { setPersonalWebsite(t); setErrors((e) => ({ ...e, personal_website: undefined })); }}
          placeholder="https://mysite.com" keyboardType="url"
          autoCapitalize="none" autoCorrect={false} error={errors.personal_website} />
      </View>

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

      {saved ? (
        <View style={s.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={s.savedText}>Links saved</Text>
        </View>
      ) : (
        <Pressable
          style={[s.saveBtn, updateProfile.isPending && s.saveBtnDisabled]}
          onPress={handleSave} disabled={updateProfile.isPending}>
          {updateProfile.isPending
            ? <ActivityIndicator color="#fff" size="small" />
            : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>Save Links</Text></>}
        </Pressable>
      )}
    </View>
  );
}

// ── Certificates section ──────────────────────────────────────────────────

type CertForm = {
  id?: string;
  title: string; issuing_organization: string;
  issue_date: string; expiration_date: string; credential_id: string;
};
type CertErrors = { title?: string; issuing_organization?: string };
const EMPTY_CERT: CertForm = { title: '', issuing_organization: '', issue_date: '', expiration_date: '', credential_id: '' };

function CertificatesSection({ onSaved }: { onSaved: () => void }) {
  const { data: records = [], isLoading } = useCertificates();
  const saveCert   = useSaveCertificate();
  const deleteCert = useDeleteCertificate();

  const [form,     setForm]     = useState<CertForm | null>(null);
  const [errors,   setErrors]   = useState<CertErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_CERT }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((r: CertForm) => { setForm({ ...r }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);
  const setField  = useCallback(<K extends keyof CertForm>(k: K, v: CertForm[K]) => {
    setForm((f) => f ? { ...f, [k]: v } : f);
    setErrors((e) => ({ ...e, [k]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: CertErrors = {};
    if (!form.title.trim())                next.title                = 'Title is required.';
    if (!form.issuing_organization.trim()) next.issuing_organization = 'Issuing organization is required.';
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
        issue_date:           form.issue_date.trim()      || null,
        expiration_date:      form.expiration_date.trim() || null,
        credential_id:        form.credential_id.trim()   || null,
      });
      closeForm();
      onSaved();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveCert, closeForm, onSaved]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try { await deleteCert.mutateAsync(id); }
    catch (err: unknown) { setApiError(err instanceof Error ? err.message : 'Failed to delete.'); }
    finally { setDeleting(null); }
  }, [deleteCert]);

  if (isLoading) return <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} />;

  // ─ Form view ─
  if (form !== null) {
    return (
      <View style={s.formGap}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Certificate</Text>
          <Field label="Title" required value={form.title}
            onChangeText={(t) => setField('title', t)}
            placeholder="e.g. AWS Certified Solutions Architect"
            autoCapitalize="words" error={errors.title} />
          <Field label="Issuing Organization" required value={form.issuing_organization}
            onChangeText={(t) => setField('issuing_organization', t)}
            placeholder="e.g. Amazon Web Services"
            autoCapitalize="words" error={errors.issuing_organization} />
          <Field label="Credential ID" value={form.credential_id}
            onChangeText={(t) => setField('credential_id', t)}
            placeholder="e.g. ABC-123-XYZ"
            autoCapitalize="characters" autoCorrect={false} />
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Dates</Text>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <MonthYearPicker label="Issue Date" value={form.issue_date}
                onChange={(v) => setField('issue_date', v)} />
            </View>
            <View style={{ flex: 1 }}>
              <MonthYearPicker label="Expiry Date" value={form.expiration_date}
                onChange={(v) => setField('expiration_date', v)} />
            </View>
          </View>
          <Text style={f.hint}>Leave expiry blank if the certificate does not expire.</Text>
        </View>

        {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

        <View style={s.row}>
          <Pressable style={[s.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <Text style={s.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable style={[s.saveBtn, { flex: 2 }, saveCert.isPending && s.saveBtnDisabled]}
            onPress={handleSave} disabled={saveCert.isPending}>
            {saveCert.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>{form.id ? 'Update' : 'Add Certificate'}</Text></>}
          </Pressable>
        </View>
      </View>
    );
  }

  // ─ List view ─
  return (
    <View style={s.formGap}>
      {records.length === 0 ? (
        <View style={s.emptyBox}>
          <Award size={32} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={s.emptyText}>No certificates added yet</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={s.recordCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.recordTitle}>{rec.title}</Text>
              <Text style={s.recordSub}>{rec.issuing_organization}</Text>
              {rec.issue_date ? (
                <Text style={s.recordMeta}>
                  Issued: {rec.issue_date}{rec.expiration_date ? ` · Expires: ${rec.expiration_date}` : ' · No expiry'}
                </Text>
              ) : null}
              {rec.credential_id ? <Text style={s.recordMeta}>ID: {rec.credential_id}</Text> : null}
            </View>
            <View style={s.recordActions}>
              <Pressable style={s.recordBtn} hitSlop={6}
                onPress={() => openEdit({ id: rec.id, title: rec.title, issuing_organization: rec.issuing_organization, issue_date: rec.issue_date ?? '', expiration_date: rec.expiration_date ?? '', credential_id: rec.credential_id ?? '' })}>
                <Text style={s.recordBtnEdit}>Edit</Text>
              </Pressable>
              <Pressable style={s.recordBtn} hitSlop={6} disabled={deleting === rec.id}
                onPress={() => handleDelete(rec.id)}>
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Text style={s.recordBtnDel}>Del</Text>}
              </Pressable>
            </View>
          </View>
        ))
      )}
      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}
      <Pressable style={s.addBtn} onPress={openAdd}>
        <Text style={s.addBtnText}>+ Add Certificate</Text>
      </Pressable>
    </View>
  );
}

// ── Documents section ────────────────────────────────────────────────────

function DocumentsSection({ onSaved }: { onSaved: () => void }) {
  const profile      = useAuthStore((s) => s.profile);
  const uploadAvatar = useUploadAvatar();
  const uploadCV     = useUploadCV();

  const [avatarUri,   setAvatarUri]   = useState<string | null>(profile?.avatar_url ?? null);
  const [cvName,      setCvName]      = useState<string | null>(
    profile?.cv_url ? decodeURIComponent(profile.cv_url.split('/').pop() ?? 'CV uploaded') : null
  );

  // Sync state when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setAvatarUri(profile.avatar_url ?? null);
      setCvName(profile.cv_url ? decodeURIComponent(profile.cv_url.split('/').pop() ?? 'CV uploaded') : null);
    }
  }, [profile?.id]);
  const [avatarError, setAvatarError] = useState('');
  const [cvError,     setCvError]     = useState('');

  const pickAvatar = useCallback(async (source: 'camera' | 'gallery') => {
    setAvatarError('');
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') { setAvatarError('Camera permission required.'); return; }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') { setAvatarError('Photo library permission required.'); return; }
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      }
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const mime  = asset.mimeType ?? 'image/jpeg';
      const url = await uploadAvatar.mutateAsync({ uri: asset.uri, fileName: asset.fileName ?? `avatar_${Date.now()}.jpg`, mimeType: mime });
      setAvatarUri(url);
      onSaved();
    } catch (err: unknown) {
      setAvatarError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }, [uploadAvatar, onSaved]);

  const pickCV = useCallback(async () => {
    setCvError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset   = result.assets[0];
      const mime    = asset.mimeType ?? 'application/pdf';
      const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowed.includes(mime)) { setCvError('Only PDF or Word documents allowed.'); return; }
      await uploadCV.mutateAsync({ uri: asset.uri, fileName: asset.name, mimeType: mime });
      setCvName(asset.name);
      onSaved();
    } catch (err: unknown) {
      setCvError(err instanceof Error ? err.message : 'Upload failed.');
    }
  }, [uploadCV, onSaved]);

  return (
    <View style={s.formGap}>
      {/* Profile photo */}
      <View style={s.card}>
        <Text style={s.cardLabel}>Profile Photo</Text>
        <View style={s.docAvatarRow}>
          <View style={[s.docAvatarCircle, avatarUri && { borderColor: '#2563EB', borderWidth: 2 }]}>
            {avatarUri
              ? <Image source={{ uri: avatarUri }} style={s.docAvatarImg} />
              : <User size={32} color="#CBD5E1" strokeWidth={1.5} />}
            {uploadAvatar.isPending && (
              <View style={s.docAvatarOverlay}>
                <ActivityIndicator color="#fff" size="small" />
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 8 }}>
            <Pressable style={[s.docPickBtn, uploadAvatar.isPending && s.saveBtnDisabled]}
              onPress={() => pickAvatar('gallery')} disabled={uploadAvatar.isPending}>
              <Text style={s.docPickBtnText}>{uploadAvatar.isPending ? 'Uploading…' : '🖼️  Choose from Gallery'}</Text>
            </Pressable>
            <Pressable style={[s.docPickBtn, uploadAvatar.isPending && s.saveBtnDisabled]}
              onPress={() => pickAvatar('camera')} disabled={uploadAvatar.isPending}>
              <Text style={s.docPickBtnText}>{'\ud83d\udcf7'}  Take a Photo</Text>
            </Pressable>
          </View>
        </View>
        {avatarUri && !uploadAvatar.isPending ? (
          <View style={s.savedBadge}>
            <Check size={13} color="#16A34A" strokeWidth={3} />
            <Text style={s.savedText}>Profile photo uploaded</Text>
          </View>
        ) : null}
        {avatarError ? <View style={s.errorBox}><Text style={s.errorText}>{avatarError}</Text></View> : null}
      </View>

      {/* CV */}
      <View style={s.card}>
        <Text style={s.cardLabel}>CV / Resume</Text>
        <Text style={f.hint}>Accepted: PDF, DOC, DOCX</Text>
        <Pressable style={[s.cvArea, cvName && { borderColor: '#2563EB', borderStyle: 'solid' }, uploadCV.isPending && s.saveBtnDisabled]}
          onPress={pickCV} disabled={uploadCV.isPending}>
          {uploadCV.isPending ? (
            <><ActivityIndicator color="#2563EB" /><Text style={s.cvAreaLabel}>Uploading…</Text></>
          ) : cvName ? (
            <><Award size={24} color="#2563EB" strokeWidth={1.5} /><Text style={s.cvAreaLabel} numberOfLines={2}>{cvName}</Text><Text style={[f.hint, { color: '#2563EB' }]}>Tap to replace</Text></>
          ) : (
            <><Upload size={24} color="#94A3B8" strokeWidth={1.5} /><Text style={s.cvAreaLabel}>Tap to upload your CV</Text><Text style={f.hint}>PDF, DOC or DOCX</Text></>
          )}
        </Pressable>
        {cvName && !uploadCV.isPending ? (
          <View style={s.savedBadge}>
            <Check size={13} color="#16A34A" strokeWidth={3} />
            <Text style={s.savedText}>CV uploaded</Text>
          </View>
        ) : null}
        {cvError ? <View style={s.errorBox}><Text style={s.errorText}>{cvError}</Text></View> : null}
      </View>
    </View>
  );
}

// ── Skills section ───────────────────────────────────────────────────────

const SKILL_LEVELS = [
  { value: 'beginner',     label: 'Beginner',     color: '#F59E0B' },
  { value: 'intermediate', label: 'Intermediate', color: '#3B82F6' },
  { value: 'advanced',     label: 'Advanced',     color: '#8B5CF6' },
  { value: 'expert',       label: 'Expert',       color: '#10B981' },
] as const;

type SkillForm = { id?: string; name: string; level: string; isPrimary: boolean };
type SkillFormErrors = { name?: string; level?: string };
const EMPTY_SKILL: SkillForm = { name: '', level: 'intermediate', isPrimary: false };

function SkillsSection({ onSaved }: { onSaved: () => void }) {
  const { data: skills = [], isLoading } = useUserSkills();
  const addSkill    = useAddSkill();
  const updateSkill = useUpdateSkill();
  const deleteSkill = useDeleteSkill();

  const [form,     setForm]     = useState<SkillForm | null>(null);
  const [errors,   setErrors]   = useState<SkillFormErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_SKILL }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((sk: SkillForm) => { setForm({ ...sk }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);
  const setField  = useCallback(<K extends keyof SkillForm>(k: K, v: SkillForm[K]) => {
    setForm((f) => f ? { ...f, [k]: v } : f);
    setErrors((e) => ({ ...e, [k]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: SkillFormErrors = {};
    if (!form.name.trim()) next.name = 'Skill name is required.';
    else if (form.name.trim().length < 2) next.name = 'At least 2 characters.';
    else if (form.name.trim().length > 60) next.name = 'Max 60 characters.';
    if (!form.level) next.level = 'Select a proficiency level.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      if (form.id) {
        await updateSkill.mutateAsync({ id: form.id, name: form.name.trim(), level: form.level, isPrimary: form.isPrimary });
      } else {
        await addSkill.mutateAsync({ name: form.name.trim(), level: form.level, isPrimary: form.isPrimary });
      }
      closeForm();
      onSaved();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, addSkill, updateSkill, closeForm, onSaved]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try { await deleteSkill.mutateAsync(id); }
    catch (err: unknown) { setApiError(err instanceof Error ? err.message : 'Failed to delete.'); }
    finally { setDeleting(null); }
  }, [deleteSkill]);

  const isPending = addSkill.isPending || updateSkill.isPending;

  if (isLoading) return <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} />;

  // ─ Form view ─
  if (form !== null) {
    return (
      <View style={s.formGap}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Skill Name</Text>
          <Field label="Name" required value={form.name}
            onChangeText={(t) => setField('name', t)}
            placeholder="e.g. React Native, Figma, Python"
            autoCapitalize="words" autoCorrect={false} maxLength={60} error={errors.name} />
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Proficiency Level</Text>
          {errors.level ? <Text style={f.error}>{errors.level}</Text> : null}
          <View style={s.chipRow}>
            {SKILL_LEVELS.map((opt) => {
              const active = form.level === opt.value;
              return (
                <Pressable key={opt.value}
                  style={[s.chip, active && { backgroundColor: opt.color, borderColor: opt.color }]}
                  onPress={() => setField('level', opt.value)}>
                  <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={s.card}>
          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={f.label}>Primary Skill</Text>
              <Text style={f.hint}>Highlighted on your profile and applications.</Text>
            </View>
            <Switch value={form.isPrimary} onValueChange={(v) => setField('isPrimary', v)}
              trackColor={{ false: '#E2E8F0', true: '#93C5FD' }} thumbColor={form.isPrimary ? '#2563EB' : '#94A3B8'} />
          </View>
        </View>

        {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

        <View style={s.row}>
          <Pressable style={[s.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <Text style={s.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable style={[s.saveBtn, { flex: 2 }, isPending && s.saveBtnDisabled]}
            onPress={handleSave} disabled={isPending}>
            {isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>{form.id ? 'Update Skill' : 'Add Skill'}</Text></>}
          </Pressable>
        </View>
      </View>
    );
  }

  // ─ List view ─
  const meetsMin = skills.length >= 3;
  return (
    <View style={s.formGap}>
      {/* Progress indicator */}
      <View style={s.card}>
        <View style={s.progressTrackInline}>
          <View style={[s.progressFillInline, {
            width: `${Math.min((skills.length / 3) * 100, 100)}%` as any,
            backgroundColor: meetsMin ? '#22C55E' : skills.length > 0 ? '#F59E0B' : '#E2E8F0',
          }]} />
        </View>
        <Text style={[s.progressLabel, { color: meetsMin ? '#22C55E' : '#F59E0B' }]}>
          {meetsMin ? `✓ ${skills.length} skills added` : `${skills.length}/3 minimum skills`}
        </Text>
      </View>

      {skills.length === 0 ? (
        <View style={s.emptyBox}>
          <Wrench size={32} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={s.emptyText}>No skills added yet</Text>
        </View>
      ) : (
        <View style={s.skillsWrap}>
          {skills.map((sk) => {
            const lvl = SKILL_LEVELS.find((l) => l.value === sk.level);
            const col = lvl?.color ?? '#64748B';
            return (
              <View key={sk.id} style={[s.skillTag, { borderColor: col, backgroundColor: col + '15' }]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.skillName}>{sk.name}</Text>
                  <Text style={[s.skillLevel, { color: col }]}>{sk.level}{sk.is_primary ? ' · Primary' : ''}</Text>
                </View>
                <Pressable style={s.recordBtn} hitSlop={6}
                  onPress={() => openEdit({ id: sk.id, name: sk.name, level: sk.level, isPrimary: sk.is_primary })}>
                  <Text style={s.recordBtnEdit}>Edit</Text>
                </Pressable>
                <Pressable style={s.recordBtn} hitSlop={6} disabled={deleting === sk.id}
                  onPress={() => handleDelete(sk.id)}>
                  {deleting === sk.id
                    ? <ActivityIndicator size="small" color="#EF4444" />
                    : <Text style={s.recordBtnDel}>Del</Text>}
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}
      <Pressable style={s.addBtn} onPress={openAdd}>
        <Text style={s.addBtnText}>+ Add Skill</Text>
      </Pressable>
    </View>
  );
}

// ── Experience section ────────────────────────────────────────────────────

const EMP_TYPE_OPTIONS = [
  { value: 'full_time',  label: 'Full-time' },
  { value: 'part_time',  label: 'Part-time' },
  { value: 'contract',   label: 'Contract' },
  { value: 'internship', label: 'Internship' },
] as const;

type ExpForm = {
  id?: string;
  company: string; position: string; employment_type: string;
  start_date: string; end_date: string; is_current: boolean;
  responsibilities: string; achievements: string;
};
type ExpErrors = { company?: string; position?: string; start_date?: string; end_date?: string };
const EMPTY_EXP: ExpForm = {
  company: '', position: '', employment_type: '',
  start_date: '', end_date: '', is_current: false,
  responsibilities: '', achievements: '',
};

function ExperienceSection({ onSaved }: { onSaved: () => void }) {
  const { data: records = [], isLoading } = useWorkExperience();
  const saveExp   = useSaveWorkExperience();
  const deleteExp = useDeleteWorkExperience();

  const [form,     setForm]     = useState<ExpForm | null>(null);
  const [errors,   setErrors]   = useState<ExpErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd   = useCallback(() => { setForm({ ...EMPTY_EXP }); setErrors({}); setApiError(''); }, []);
  const openEdit  = useCallback((r: ExpForm) => { setForm({ ...r }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);
  const setField  = useCallback(<K extends keyof ExpForm>(k: K, v: ExpForm[K]) => {
    setForm((f) => f ? { ...f, [k]: v } : f);
    setErrors((e) => ({ ...e, [k]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: ExpErrors = {};
    if (!form.company.trim())  next.company  = 'Company is required.';
    if (!form.position.trim()) next.position = 'Position is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveExp.mutateAsync({
        id:               form.id,
        company:          form.company.trim(),
        position:         form.position.trim(),
        employment_type:  form.employment_type || null,
        start_date:       toDbDate(form.start_date),
        end_date:         form.is_current ? null : toDbDate(form.end_date),
        is_current:       form.is_current,
        responsibilities: form.responsibilities.trim() || null,
        achievements:     form.achievements.trim()     || null,
      });
      closeForm();
      onSaved();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveExp, closeForm, onSaved]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try { await deleteExp.mutateAsync(id); }
    catch (err: unknown) { setApiError(err instanceof Error ? err.message : 'Failed to delete.'); }
    finally { setDeleting(null); }
  }, [deleteExp]);

  if (isLoading) return <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} />;

  // ─ Form view ─
  if (form !== null) {
    return (
      <View style={s.formGap}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Role</Text>
          <Field label="Company" required value={form.company}
            onChangeText={(t) => setField('company', t)}
            placeholder="e.g. Andela Rwanda" autoCapitalize="words" error={errors.company} />
          <Field label="Position" required value={form.position}
            onChangeText={(t) => setField('position', t)}
            placeholder="e.g. Software Engineer" autoCapitalize="words" error={errors.position} />
          <Text style={[s.cardLabel, { marginTop: 4 }]}>Employment Type</Text>
          <View style={s.chipRow}>
            {EMP_TYPE_OPTIONS.map((opt) => {
              const active = form.employment_type === opt.value;
              return (
                <Pressable key={opt.value}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => setField('employment_type', active ? '' : opt.value)}>
                  <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Dates</Text>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <MonthYearPicker label="Start Date" value={form.start_date}
                onChange={(v) => setField('start_date', v)} error={errors.start_date} />
            </View>
            {!form.is_current && (
              <View style={{ flex: 1 }}>
                <MonthYearPicker label="End Date" value={form.end_date}
                  onChange={(v) => setField('end_date', v)} error={errors.end_date} />
              </View>
            )}
          </View>
          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={f.label}>Currently Working Here</Text>
              <Text style={f.hint}>Hides the end date field.</Text>
            </View>
            <Switch value={form.is_current} onValueChange={(v) => setField('is_current', v)}
              trackColor={{ false: '#E2E8F0', true: '#93C5FD' }} thumbColor={form.is_current ? '#2563EB' : '#94A3B8'} />
          </View>
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Details</Text>
          <Field label="Responsibilities" value={form.responsibilities}
            onChangeText={(t) => setField('responsibilities', t)}
            placeholder="What did you do?" multiline maxLength={1000} />
          <Field label="Achievements" value={form.achievements}
            onChangeText={(t) => setField('achievements', t)}
            placeholder="Key accomplishments..." multiline maxLength={1000} />
        </View>

        {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

        <View style={s.row}>
          <Pressable style={[s.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <Text style={s.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable style={[s.saveBtn, { flex: 2 }, saveExp.isPending && s.saveBtnDisabled]}
            onPress={handleSave} disabled={saveExp.isPending}>
            {saveExp.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>{form.id ? 'Update' : 'Add Experience'}</Text></>}
          </Pressable>
        </View>
      </View>
    );
  }

  // ─ List view ─
  return (
    <View style={s.formGap}>
      {records.length === 0 ? (
        <View style={s.emptyBox}>
          <Building2 size={32} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={s.emptyText}>No experience added yet</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={s.recordCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.recordTitle}>{rec.position}</Text>
              <Text style={s.recordSub}>{rec.company}{rec.employment_type ? ` · ${rec.employment_type.replace('_', '-')}` : ''}</Text>
              {rec.start_date ? <Text style={s.recordMeta}>{rec.start_date} – {rec.is_current ? 'Present' : rec.end_date ?? '?'}</Text> : null}
            </View>
            <View style={s.recordActions}>
              <Pressable style={s.recordBtn} hitSlop={6}
                onPress={() => openEdit({ id: rec.id, company: rec.company, position: rec.position, employment_type: rec.employment_type ?? '', start_date: rec.start_date ?? '', end_date: rec.end_date ?? '', is_current: rec.is_current, responsibilities: rec.responsibilities ?? '', achievements: rec.achievements ?? '' })}>
                <Text style={s.recordBtnEdit}>Edit</Text>
              </Pressable>
              <Pressable style={s.recordBtn} hitSlop={6} disabled={deleting === rec.id}
                onPress={() => handleDelete(rec.id)}>
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Text style={s.recordBtnDel}>Del</Text>}
              </Pressable>
            </View>
          </View>
        ))
      )}
      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}
      <Pressable style={s.addBtn} onPress={openAdd}>
        <Text style={s.addBtnText}>+ Add Experience</Text>
      </Pressable>
    </View>
  );
}

// ── Education section ────────────────────────────────────────────────────

type EduForm = {
  id?: string;
  institution: string; degree: string; field_of_study: string;
  start_date: string; end_date: string; is_current: boolean;
};
type EduErrors = { institution?: string; degree?: string; start_date?: string; end_date?: string };
const EMPTY_EDU: EduForm = { institution: '', degree: '', field_of_study: '', start_date: '', end_date: '', is_current: false };

const toDbDate = (v: string) => v ? (/^\d{4}-\d{2}$/.test(v) ? `${v}-01` : v) : null;

function EducationSection({ onSaved }: { onSaved: () => void }) {
  const { data: records = [], isLoading } = useEducation();
  const saveEdu   = useSaveEducation();
  const deleteEdu = useDeleteEducation();

  const [form,     setForm]     = useState<EduForm | null>(null);
  const [errors,   setErrors]   = useState<EduErrors>({});
  const [apiError, setApiError] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);

  const openAdd  = useCallback(() => { setForm({ ...EMPTY_EDU }); setErrors({}); setApiError(''); }, []);
  const openEdit = useCallback((r: EduForm) => { setForm({ ...r }); setErrors({}); setApiError(''); }, []);
  const closeForm = useCallback(() => { setForm(null); setErrors({}); setApiError(''); }, []);
  const setField = useCallback(<K extends keyof EduForm>(k: K, v: EduForm[K]) => {
    setForm((f) => f ? { ...f, [k]: v } : f);
    setErrors((e) => ({ ...e, [k]: undefined }));
  }, []);

  const validate = useCallback((): boolean => {
    if (!form) return false;
    const next: EduErrors = {};
    if (!form.institution.trim()) next.institution = 'Institution is required.';
    if (!form.degree.trim())      next.degree      = 'Degree is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [form]);

  const handleSave = useCallback(async () => {
    if (!form || !validate()) return;
    setApiError('');
    try {
      await saveEdu.mutateAsync({
        id:             form.id,
        institution:    form.institution.trim(),
        degree:         form.degree.trim(),
        field_of_study: form.field_of_study.trim() || null,
        start_date:     toDbDate(form.start_date),
        end_date:       form.is_current ? null : toDbDate(form.end_date),
        is_current:     form.is_current,
      });
      closeForm();
      onSaved();
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [form, validate, saveEdu, closeForm, onSaved]);

  const handleDelete = useCallback(async (id: string) => {
    setDeleting(id);
    try { await deleteEdu.mutateAsync(id); }
    catch (err: unknown) { setApiError(err instanceof Error ? err.message : 'Failed to delete.'); }
    finally { setDeleting(null); }
  }, [deleteEdu]);

  if (isLoading) return <ActivityIndicator color="#2563EB" style={{ marginVertical: 24 }} />;

  // ─ Form view ─
  if (form !== null) {
    return (
      <View style={s.formGap}>
        <View style={s.card}>
          <Text style={s.cardLabel}>Institution</Text>
          <Field label="School / University" required value={form.institution}
            onChangeText={(t) => setField('institution', t)}
            placeholder="e.g. University of Rwanda" autoCapitalize="words" error={errors.institution} />
          <Field label="Degree" required value={form.degree}
            onChangeText={(t) => setField('degree', t)}
            placeholder="e.g. Bachelor of Science" autoCapitalize="words" error={errors.degree} />
          <Field label="Field of Study" value={form.field_of_study}
            onChangeText={(t) => setField('field_of_study', t)}
            placeholder="e.g. Computer Science" autoCapitalize="words" />
        </View>

        <View style={s.card}>
          <Text style={s.cardLabel}>Dates</Text>
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <MonthYearPicker label="Start Date" value={form.start_date}
                onChange={(v) => setField('start_date', v)} error={errors.start_date} />
            </View>
            {!form.is_current && (
              <View style={{ flex: 1 }}>
                <MonthYearPicker label="End Date" value={form.end_date}
                  onChange={(v) => setField('end_date', v)} error={errors.end_date} />
              </View>
            )}
          </View>
          <View style={s.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={f.label}>Currently Studying</Text>
              <Text style={f.hint}>Hides the end date field.</Text>
            </View>
            <Switch value={form.is_current} onValueChange={(v) => setField('is_current', v)}
              trackColor={{ false: '#E2E8F0', true: '#93C5FD' }} thumbColor={form.is_current ? '#2563EB' : '#94A3B8'} />
          </View>
        </View>

        {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

        <View style={s.row}>
          <Pressable style={[s.outlineBtn, { flex: 1 }]} onPress={closeForm}>
            <Text style={s.outlineBtnText}>Cancel</Text>
          </Pressable>
          <Pressable style={[s.saveBtn, { flex: 2 }, saveEdu.isPending && s.saveBtnDisabled]}
            onPress={handleSave} disabled={saveEdu.isPending}>
            {saveEdu.isPending
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>{form.id ? 'Update' : 'Add Education'}</Text></>}
          </Pressable>
        </View>
      </View>
    );
  }

  // ─ List view ─
  return (
    <View style={s.formGap}>
      {records.length === 0 ? (
        <View style={s.emptyBox}>
          <GraduationCap size={32} color="#CBD5E1" strokeWidth={1.5} />
          <Text style={s.emptyText}>No education added yet</Text>
        </View>
      ) : (
        records.map((rec) => (
          <View key={rec.id} style={s.recordCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.recordTitle}>{rec.institution}</Text>
              <Text style={s.recordSub}>{rec.degree}{rec.field_of_study ? ` · ${rec.field_of_study}` : ''}</Text>
              {rec.start_date ? <Text style={s.recordMeta}>{rec.start_date} – {rec.is_current ? 'Present' : rec.end_date ?? '?'}</Text> : null}
            </View>
            <View style={s.recordActions}>
              <Pressable style={s.recordBtn} hitSlop={6}
                onPress={() => openEdit({ id: rec.id, institution: rec.institution, degree: rec.degree, field_of_study: rec.field_of_study ?? '', start_date: rec.start_date ?? '', end_date: rec.end_date ?? '', is_current: rec.is_current })}>
                <Text style={s.recordBtnEdit}>Edit</Text>
              </Pressable>
              <Pressable style={s.recordBtn} hitSlop={6} disabled={deleting === rec.id}
                onPress={() => handleDelete(rec.id)}>
                {deleting === rec.id
                  ? <ActivityIndicator size="small" color="#EF4444" />
                  : <Text style={s.recordBtnDel}>Del</Text>}
              </Pressable>
            </View>
          </View>
        ))
      )}
      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}
      <Pressable style={s.addBtn} onPress={openAdd}>
        <Text style={s.addBtnText}>+ Add Education</Text>
      </Pressable>
    </View>
  );
}

// ── Professional section ───────────────────────────────────────────────────

const EMP_STATUS_OPTIONS = [
  { value: 'employed',   label: 'Employed' },
  { value: 'unemployed', label: 'Unemployed' },
  { value: 'freelance',  label: 'Freelance' },
  { value: 'student',    label: 'Student' },
] as const;

type ProfErrors = { headline?: string; summary?: string; yearsExp?: string };

function ProfessionalSection({ onSaved }: { onSaved: () => void }) {
  const profile       = useAuthStore((s) => s.profile);
  const user          = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();

  const [headline,  setHeadline]  = useState(profile?.professional_title   ?? '');
  const [summary,   setSummary]   = useState(profile?.professional_summary ?? '');
  const [yearsExp,  setYearsExp]  = useState(
    profile?.years_of_experience != null ? String(profile.years_of_experience) : ''
  );
  const [empStatus, setEmpStatus] = useState(profile?.employment_status ?? '');
  const [errors,    setErrors]    = useState<ProfErrors>({});
  const [apiError,  setApiError]  = useState('');
  const [saved,     setSaved]     = useState(false);

  // Sync state when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setHeadline(profile.professional_title ?? '');
      setSummary(profile.professional_summary ?? '');
      setYearsExp(profile.years_of_experience != null ? String(profile.years_of_experience) : '');
      setEmpStatus(profile.employment_status ?? '');
    }
  }, [profile?.id]);

  const summaryLen   = summary.length;
  const summaryMet   = summaryLen >= 50;
  const summaryColor = summaryMet ? '#22C55E' : summaryLen > 0 ? '#F59E0B' : '#94A3B8';

  const validate = useCallback((): boolean => {
    const next: ProfErrors = {};
    if (!headline.trim()) next.headline = 'Professional headline is required.';
    else if (headline.trim().length > 100) next.headline = 'Max 100 characters.';
    if (!summary.trim()) next.summary = 'Professional summary is required.';
    else if (summary.trim().length < 50)
      next.summary = `At least 50 characters (${50 - summary.trim().length} more needed).`;
    if (yearsExp !== '') {
      const n = Number(yearsExp);
      if (isNaN(n) || n < 0 || n > 50) next.yearsExp = 'Enter a number between 0 and 50.';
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
      onSaved();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [user, headline, summary, yearsExp, empStatus, validate, updateProfile, onSaved]);

  return (
    <View style={s.formGap}>
      <View style={s.card}>
        <Text style={s.cardLabel}>Professional Headline</Text>
        <Field label="Headline" required value={headline}
          onChangeText={(t) => { setHeadline(t); setErrors((e) => ({ ...e, headline: undefined })); }}
          placeholder="e.g. Senior React Native Developer"
          autoCapitalize="words" maxLength={100} error={errors.headline} />
      </View>

      <View style={s.card}>
        <Text style={s.cardLabel}>Professional Summary</Text>
        <View style={s.progressTrackInline}>
          <View style={[s.progressFillInline, {
            width: `${Math.min((summaryLen / 50) * 100, 100)}%` as any,
            backgroundColor: summaryColor,
          }]} />
        </View>
        <Text style={[s.progressLabel, { color: summaryColor }]}>
          {summaryMet ? `✓ Minimum met (${summaryLen} chars)` : `${summaryLen}/50 minimum characters`}
        </Text>
        <Field label="Summary" required value={summary}
          onChangeText={(t) => { setSummary(t); setErrors((e) => ({ ...e, summary: undefined })); }}
          placeholder="Describe your background, strengths and goals..."
          multiline maxLength={2000} error={errors.summary} />
      </View>

      <View style={s.card}>
        <Text style={s.cardLabel}>Experience</Text>
        <Field label="Years of Experience" value={yearsExp}
          onChangeText={(t) => { setYearsExp(t.replace(/[^0-9]/g, '')); setErrors((e) => ({ ...e, yearsExp: undefined })); }}
          placeholder="e.g. 5" keyboardType="numeric" maxLength={2}
          hint="Total years of professional work experience." error={errors.yearsExp} />
        <Text style={[s.cardLabel, { marginTop: 4 }]}>Employment Status</Text>
        <View style={s.chipRow}>
          {EMP_STATUS_OPTIONS.map((opt) => {
            const active = empStatus === opt.value;
            return (
              <Pressable key={opt.value}
                style={[s.chip, active && s.chipActive]}
                onPress={() => setEmpStatus(active ? '' : opt.value)}>
                <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

      {saved ? (
        <View style={s.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={s.savedText}>Professional info saved</Text>
        </View>
      ) : (
        <Pressable
          style={[s.saveBtn, updateProfile.isPending && s.saveBtnDisabled]}
          onPress={handleSave}
          disabled={updateProfile.isPending}>
          {updateProfile.isPending
            ? <ActivityIndicator color="#fff" size="small" />
            : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>Save Professional Info</Text></>}
        </Pressable>
      )}
    </View>
  );
}

// ── Address section ─────────────────────────────────────────────────────────

type AddressErrors = { country?: string };

function AddressSection({ onSaved }: { onSaved: () => void }) {
  const profile       = useAuthStore((s) => s.profile);
  const user          = useAuthStore((s) => s.user);
  const updateProfile = useUpdateProfile();

  const [country,   setCountry]   = useState(profile?.country   ?? '');
  const [province,  setProvince]  = useState(profile?.province  ?? '');
  const [district,  setDistrict]  = useState(profile?.district  ?? '');
  const [sector,    setSector]    = useState(profile?.sector    ?? '');
  const [address,   setAddress]   = useState(profile?.address   ?? '');
  const [location,  setLocation]  = useState(profile?.location  ?? '');
  const [errors,    setErrors]    = useState<AddressErrors>({});
  const [apiError,  setApiError]  = useState('');
  const [saved,     setSaved]     = useState(false);

  // Sync state when profile loads asynchronously
  useEffect(() => {
    if (profile) {
      setCountry(profile.country ?? '');
      setProvince(profile.province ?? '');
      setDistrict(profile.district ?? '');
      setSector(profile.sector ?? '');
      setAddress(profile.address ?? '');
      setLocation(profile.location ?? '');
    }
  }, [profile?.id]);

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
    const parts = [sector, district, province, country].filter(Boolean);
    try {
      await updateProfile.mutateAsync({
        id:       user.id,
        country:  country.trim()  || null,
        province: province.trim() || null,
        district: district.trim() || null,
        sector:   sector.trim()   || null,
        address:  address.trim()  || null,
        location: location.trim() || parts.join(', ') || null,
      });
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Failed to save.');
    }
  }, [user, country, province, district, sector, address, location, validate, updateProfile, onSaved]);

  return (
    <View style={s.formGap}>
      <View style={s.card}>
        <Text style={s.cardLabel}>Region</Text>
        <Field label="Country" required value={country}
          onChangeText={(t) => { setCountry(t); setErrors((e) => ({ ...e, country: undefined })); }}
          placeholder="e.g. Rwanda" autoCapitalize="words" error={errors.country} />
        <Field label="Province / State" value={province} onChangeText={setProvince}
          placeholder="e.g. Kigali" autoCapitalize="words" />
      </View>

      <View style={s.card}>
        <Text style={s.cardLabel}>Local Area</Text>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Field label="District" value={district} onChangeText={setDistrict}
              placeholder="e.g. Gasabo" autoCapitalize="words" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Sector" value={sector} onChangeText={setSector}
              placeholder="e.g. Kimironko" autoCapitalize="words" />
          </View>
        </View>
      </View>

      <View style={s.card}>
        <Text style={s.cardLabel}>Details</Text>
        <Field label="Street Address" value={address} onChangeText={setAddress}
          placeholder="e.g. KG 123 St, House 4" autoCapitalize="sentences" />
        <Field label="Display Location" value={location} onChangeText={setLocation}
          placeholder="e.g. Kigali, Rwanda" autoCapitalize="words"
          hint="Shown publicly. Leave blank to auto-generate from fields above." />
      </View>

      {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

      {saved ? (
        <View style={s.savedBadge}>
          <Check size={13} color="#16A34A" strokeWidth={3} />
          <Text style={s.savedText}>Address saved</Text>
        </View>
      ) : (
        <Pressable
          style={[s.saveBtn, updateProfile.isPending && s.saveBtnDisabled]}
          onPress={handleSave}
          disabled={updateProfile.isPending}>
          {updateProfile.isPending
            ? <ActivityIndicator color="#fff" size="small" />
            : <><Check size={16} color="#fff" strokeWidth={3} /><Text style={s.saveBtnText}>Save Address</Text></>}
        </Pressable>
      )}
    </View>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────

export default function ProfileEditScreen() {
  const profile    = useAuthStore((s) => s.profile);
  const completion = profile?.profile_completion ?? 0;

  const [openSection, setOpenSection] = useState<SectionKey | null>('personal');
  const [doneSections, setDoneSections] = useState<Set<SectionKey>>(new Set());

  const markDone = useCallback((key: SectionKey) => {
    setDoneSections((prev) => new Set(prev).add(key));
  }, []);

  const toggle = (key: SectionKey) =>
    setOpenSection((prev) => (prev === key ? null : key));

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.backBtn} hitSlop={8}>
          <ArrowLeft size={20} color="#334155" strokeWidth={2} />
        </Pressable>
        <View style={s.headerCenter}>
          <Text style={s.headerTitle}>Complete Profile</Text>
          <Text style={s.headerSub}>{completion}% complete</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress bar */}
      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: `${completion}%` as any }]} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">

        <Text style={s.pageHint}>
          Fill in any section and save. You can come back anytime to complete the rest.
        </Text>

        {SECTIONS.map(({ key, label, icon }) => (
          <Section
            key={key}
            sectionKey={key}
            label={label}
            icon={icon}
            open={openSection === key}
            onToggle={() => toggle(key)}
            done={doneSections.has(key)}>
            {key === 'personal' && (
              <PersonalSection onSaved={() => markDone('personal')} />
            )}
            {key === 'address' && (
              <AddressSection onSaved={() => markDone('address')} />
            )}
            {key === 'professional' && (
              <ProfessionalSection onSaved={() => markDone('professional')} />
            )}
            {key === 'education' && (
              <EducationSection onSaved={() => markDone('education')} />
            )}
            {key === 'experience' && (
              <ExperienceSection onSaved={() => markDone('experience')} />
            )}
            {key === 'skills' && (
              <SkillsSection onSaved={() => markDone('skills')} />
            )}
            {key === 'documents' && (
              <DocumentsSection onSaved={() => markDone('documents')} />
            )}
            {key === 'certificates' && (
              <CertificatesSection onSaved={() => markDone('certificates')} />
            )}
            {key === 'portfolio' && (
              <PortfolioSection onSaved={() => markDone('portfolio')} />
            )}
            {key === 'references' && (
              <ReferencesSection onSaved={() => markDone('references')} />
            )}
            {key === 'preferences' && (
              <PreferencesSection onSaved={() => markDone('preferences')} />
            )}
          </Section>
        ))}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  backBtn:      { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle:  { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  headerSub:    { fontSize: 11, color: '#94A3B8', marginTop: 1 },
  progressTrack:{ height: 3, backgroundColor: '#E2E8F0' },
  progressFill: { height: 3, backgroundColor: '#2563EB' },
  scroll:       { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
  pageHint:     { fontSize: 13, color: '#64748B', marginBottom: 16, lineHeight: 19 },

  // Section accordion
  section:         { backgroundColor: '#fff', borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' },
  sectionHeader:   { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  sectionIconWrap: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  sectionIconDone: { backgroundColor: '#F0FDF4' },
  sectionLabel:    { flex: 1, fontSize: 15, fontWeight: '600', color: '#0F172A' },
  sectionBody:     { paddingHorizontal: 16, paddingBottom: 20, paddingTop: 4 },

  // Card inside section
  card:      { backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, gap: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E2E8F0' },
  cardLabel: { fontSize: 12, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.6 },

  // Layout
  row:     { flexDirection: 'row', gap: 12 },
  formGap: { gap: 0 },

  // Chips
  chipRow:      { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  chipActive:   { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText:     { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipTextActive: { color: '#fff' },

  // Save button
  saveBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#2563EB' },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText:     { fontSize: 15, fontWeight: '700', color: '#fff' },

  // Saved badge
  savedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', alignSelf: 'flex-start' },
  savedText:  { fontSize: 13, fontWeight: '600', color: '#16A34A' },

  // Error
  errorBox:  { backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#FECACA' },
  errorText: { fontSize: 13, color: '#DC2626', fontWeight: '500' },

  // Record cards
  recordCard:    { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#F8FAFC', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  recordTitle:   { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  recordSub:     { fontSize: 13, color: '#334155', marginTop: 1 },
  recordMeta:    { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  recordActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  recordBtn:     { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  recordBtnEdit: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  recordBtnDel:  { fontSize: 12, fontWeight: '600', color: '#EF4444' },
  // Empty state
  emptyBox:  { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyText: { fontSize: 13, color: '#94A3B8' },
  // Add button
  addBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  addBtnText: { fontSize: 14, fontWeight: '700', color: '#2563EB' },
  // Toggle row
  toggleRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  // Outline button
  outlineBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderRadius: 12, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  outlineBtnText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  comingSoon:     { paddingVertical: 24, alignItems: 'center' },
  comingSoonText: { fontSize: 13, color: '#94A3B8' },

  // Documents
  docAvatarRow:    { flexDirection: 'row', alignItems: 'center', gap: 14 },
  docAvatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#E2E8F0' },
  docAvatarImg:    { width: 80, height: 80, borderRadius: 40 },
  docAvatarOverlay:{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', borderRadius: 40 },
  docPickBtn:      { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, borderWidth: 1.5, borderColor: '#E2E8F0', backgroundColor: '#fff' },
  docPickBtnText:  { fontSize: 13, fontWeight: '600', color: '#334155' },
  cvArea:          { alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 24, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#CBD5E1', backgroundColor: '#F8FAFC' },
  cvAreaLabel:     { fontSize: 14, fontWeight: '700', color: '#334155', textAlign: 'center' },
  skillsWrap: { gap: 8, marginBottom: 4 },
  skillTag:   { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, borderWidth: 1.5 },
  skillName:  { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  skillLevel: { fontSize: 11, fontWeight: '500', textTransform: 'capitalize' },

  // Inline progress bar (Professional summary)
  progressTrackInline: { height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, overflow: 'hidden' },
  progressFillInline:  { height: '100%' as any, borderRadius: 3 },
  progressLabel:       { fontSize: 12, fontWeight: '600', color: '#94A3B8', marginTop: 2, marginBottom: 4 },
  // Preferences
  locAddBtn:     { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center' },
  locAddBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },
});
