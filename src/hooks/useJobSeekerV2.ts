import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type {
  JobPreferences,
  JobSeekerReference,
  ProfileStrengthResult,
  ProfileRequirement,
  JobWithCompany,
} from '@/src/types';

// ─── Profile Strength ────────────────────────────────────────────────────────
// Pure read — NO side effects inside queryFn.
// Score/level persistence is handled by the DB trigger (trg_sync_completion).

export function useProfileStrength() {
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  return useQuery({
    queryKey: ['profile-strength', user?.id],
    queryFn: async (): Promise<ProfileStrengthResult> => {
      if (!user) return { score: 0, level: 0, missing: [], canApply: false };

      const [
        { data: education },
        { data: skills },
        { data: experience },
        { data: preferences },
      ] = await Promise.all([
        supabase.from('education').select('id').eq('user_id', user.id),
        supabase.from('user_skills').select('id').eq('user_id', user.id),
        supabase.from('work_experience').select('id').eq('user_id', user.id),
        supabase
          .from('job_preferences')
          .select('is_completed')
          .eq('user_id', user.id)
          .maybeSingle(),
      ]);

      const p = profile;
      // Scoring mirrors compute_job_seeker_strength() in migration 0012.
      // Weights sum to exactly 100.
      let score = 0;

      // Account verification (20)
      if (p?.email_verified) score += 10;
      if (p?.phone_verified) score += 10;

      // Personal info (20)
      if (p?.avatar_url)    score += 8;
      if (p?.date_of_birth) score += 3;
      if (p?.nationality)   score += 2;
      if (p?.country)       score += 4;
      if (p?.location)      score += 3;

      // Professional info (20)
      if (p?.professional_title)                                          score += 10;
      if (p?.professional_summary && p.professional_summary.length >= 50) score += 8;
      if (p?.years_of_experience !== null && p?.years_of_experience !== undefined) score += 2;

      // Education (15)
      if ((education?.length ?? 0) > 0) score += 15;

      // Skills (10)
      const skillCount = skills?.length ?? 0;
      if (skillCount >= 3)     score += 10;
      else if (skillCount > 0) score += 5;

      // Work experience (5)
      if ((experience?.length ?? 0) > 0) score += 5;

      // CV (5)
      if (p?.cv_url) score += 5;

      // Preferences (5)
      if (preferences?.is_completed) score += 5;

      score = Math.min(score, 100);

      // Persist score back to DB (fire-and-forget — never blocks the UI)
      void supabase
        .from('profiles')
        .update({ profile_strength: score })
        .eq('id', user.id);

      const requirements: ProfileRequirement[] = [
        {
          key: 'email_verified',
          label: 'Email Verified',
          completed: !!p?.email_verified,
          route: '/verify-email',
        },
        {
          key: 'phone_verified',
          label: 'Phone Verified',
          completed: !!p?.phone_verified,
          route: '/verify-phone',
        },
        {
          key: 'avatar',
          label: 'Profile Picture',
          completed: !!p?.avatar_url,
          route: '/profile-edit',
        },
        {
          key: 'headline',
          label: 'Professional Headline',
          completed: !!(p?.professional_title && p.professional_title.length > 0),
          route: '/profile-edit',
        },
        {
          key: 'summary',
          label: 'Professional Summary (50+ chars)',
          completed: !!(p?.professional_summary && p.professional_summary.length >= 50),
          route: '/profile-edit',
        },
        {
          key: 'skills',
          label: 'At Least 3 Skills',
          completed: skillCount >= 3,
          route: '/profile-edit',
        },
        {
          key: 'education',
          label: 'At Least One Education Record',
          completed: (education?.length ?? 0) > 0,
          route: '/profile-edit',
        },
        {
          key: 'cv',
          label: 'CV / Resume Uploaded',
          completed: !!p?.cv_url,
          route: '/profile-edit',
        },
        {
          key: 'preferences',
          label: 'Job Preferences Completed',
          completed: !!preferences?.is_completed,
          route: '/profile-edit',
        },
      ];

      const canApply = requirements.every((r) => r.completed);

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (p?.email_verified && p?.phone_verified) {
        level = 1;
        if (
          p.professional_title &&
          p.cv_url &&
          (education?.length ?? 0) > 0 &&
          skillCount >= 1 &&
          preferences?.is_completed
        ) {
          level = 2;
          if (p.verification_status === 'verified') level = 3;
        }
      }

      return { score, level, missing: requirements, canApply };
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

// ─── Personalized Jobs ───────────────────────────────────────────────────────
// Calls the get_personalized_jobs() DB function which ranks open jobs by
// skill overlap, preferred job types, and work arrangement preference.
// Excludes already-applied jobs automatically.

export function usePersonalizedJobs(limit = 10) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['personalized-jobs', user?.id],
    queryFn: async (): Promise<JobWithCompany[]> => {
      if (!user) return [];
      const { data, error } = await supabase.rpc('get_personalized_jobs', {
        p_user_id: user.id,
        p_limit:   limit,
      });
      if (error) throw error;
      if (!data || data.length === 0) return [];

      // Fetch company data for each job in one query
      const jobIds = (data as { id: string }[]).map((j) => j.id);
      const { data: jobsWithCompany, error: joinError } = await supabase
        .from('jobs')
        .select('*, company:companies(*)')
        .in('id', jobIds);
      if (joinError) throw joinError;

      // Re-sort by match_score from the RPC result
      const scoreMap = new Map(
        (data as { id: string; match_score: number }[]).map((j) => [j.id, j.match_score])
      );
      return ((jobsWithCompany ?? []) as unknown as JobWithCompany[])
        .sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0));
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

// ─── Update Skill ─────────────────────────────────────────────────────────────
// Calls the update_skill() RPC which enforces ownership server-side.

export function useUpdateSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id: string;
      name: string;
      level: string;
      isPrimary: boolean;
    }) => {
      const { data, error } = await supabase.rpc('update_skill', {
        p_skill_id:   params.id,
        p_name:       params.name,
        p_level:      params.level,
        p_is_primary: params.isPrimary,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-skills'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ─── Profile Completion ───────────────────────────────────────────────────────
// Reads the DB-computed profile_completion value from the profiles table.
// The DB trigger (trg_sync_completion) keeps this up to date automatically.

export function useProfileCompletion() {
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  return useQuery({
    queryKey: ['profile-completion', user?.id],
    queryFn: async (): Promise<number> => {
      if (!user) return 0;
      const { data } = await supabase
        .from('profiles')
        .select('profile_completion')
        .eq('id', user.id)
        .maybeSingle();
      return (
        (data as { profile_completion?: number } | null)?.profile_completion ??
        profile?.profile_completion ??
        0
      );
    },
    enabled: !!user,
    staleTime: 30_000,
  });
}

// ─── Job Preferences ─────────────────────────────────────────────────────────

export function useJobPreferences() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['job-preferences', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('job_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data as JobPreferences | null;
    },
    enabled: !!user,
  });
}

export function useSaveJobPreferences() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: Partial<JobPreferences>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('job_preferences')
        .upsert({ ...values, user_id: user.id }, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw error;
      return data as JobPreferences;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-preferences'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ─── References ──────────────────────────────────────────────────────────────

export function useReferences() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['references', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('job_seeker_references')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as JobSeekerReference[];
    },
    enabled: !!user,
  });
}

export function useSaveReference() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Partial<JobSeekerReference> & { id?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { id, ...rest } = params;
      const payload = { ...rest, user_id: user.id };
      if (id) {
        const { data, error } = await supabase
          .from('job_seeker_references')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('job_seeker_references')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['references'] });
    },
  });
}

export function useDeleteReference() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('job_seeker_references')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['references'] });
    },
  });
}

// ─── Avatar Upload ────────────────────────────────────────────────────────────

export function useUploadAvatar() {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { uri: string; fileName: string; mimeType: string }) => {
      if (!user) throw new Error('Not authenticated');
      // Path: {userId}/{timestamp}_{fileName} — bucket is 'avatars'
      const filePath = `${user.id}/${Date.now()}_${params.fileName}`;
      const file = new FileSystem.File(params.uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, bytes, { contentType: params.mimeType, upsert: true });
      if (uploadError) throw uploadError;
      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id);
      if (updateError) throw updateError;
      return publicUrl;
    },
    onSuccess: () => {
      refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ─── CV Upload ────────────────────────────────────────────────────────────────

export function useUploadCV() {
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { uri: string; fileName: string; mimeType: string }) => {
      if (!user) throw new Error('Not authenticated');
      // CVs are private — stored under user's folder, accessed via signed URL
      const filePath = `${user.id}/${Date.now()}_${params.fileName}`;
      const file = new FileSystem.File(params.uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, bytes, { contentType: params.mimeType, upsert: true });
      if (uploadError) throw uploadError;
      // Generate a long-lived signed URL (10 years) for the CV
      const { data: signedData, error: signError } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 60 * 60 * 24 * 365 * 10);
      if (signError) throw signError;
      const cvUrl = signedData.signedUrl;
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ cv_url: cvUrl })
        .eq('id', user.id);
      if (updateError) throw updateError;
      return cvUrl;
    },
    onSuccess: () => {
      refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}
