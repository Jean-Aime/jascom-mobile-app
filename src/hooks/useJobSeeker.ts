import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type {
  Job, Company, JobApplication, Bookmark, Education, WorkExperience,
  UserSkill, Certificate, JobView, JobWithCompany, JobApplicationWithJob,
  Profile, Review,
} from '@/src/types';

// ---- Jobs ----

export function useJobs(filters?: {
  search?: string;
  jobType?: string;
  isRemote?: boolean;
  location?: string;
}) {
  return useQuery({
    queryKey: ['jobs', filters],
    queryFn: async () => {
      let query = supabase
        .from('jobs')
        .select(`
          *,
          company:companies(*)
        `)
        .eq('status', 'open')
        .order('created_at', { ascending: false });

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }
      if (filters?.jobType && filters.jobType !== 'all') {
        query = query.eq('job_type', filters.jobType);
      }
      if (filters?.isRemote) {
        query = query.eq('is_remote', true);
      }
      if (filters?.location) {
        query = query.ilike('location', `%${filters.location}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as JobWithCompany[];
    },
  });
}

export function useJobById(id: string) {
  return useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select(`
          *,
          company:companies(*)
        `)
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as JobWithCompany | null;
    },
    enabled: !!id,
  });
}

export function useTrackJobView() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      if (!user) return;
      // upsert does not chain .eq() â€” the conflict target is the composite key
      const { error } = await supabase
        .from('job_views')
        .upsert(
          { user_id: user.id, job_id: jobId, viewed_at: new Date().toISOString() },
          { onConflict: 'user_id,job_id' },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recently-viewed-jobs'] });
    },
  });
}

// ---- Applications ----

export function useMyApplications() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['applications', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('job_applications')
        .select(`
          *,
          job:jobs(
            *,
            company:companies(*)
          )
        `)
        .eq('applicant_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as JobApplicationWithJob[];
    },
    enabled: !!user,
  });
}

export function useApplyToJob() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      jobId: string;
      coverLetter?: string;
      resumeUrl?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('job_applications')
        .insert({
          job_id: params.jobId,
          applicant_id: user.id,
          cover_letter: params.coverLetter ?? null,
          resume_url: params.resumeUrl ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as JobApplication;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
  });
}

export function useWithdrawApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (applicationId: string) => {
      const { error } = await supabase
        .from('job_applications')
        .update({ status: 'withdrawn' })
        .eq('id', applicationId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] });
    },
  });
}

export function useHasApplied(jobId: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['has-applied', jobId, user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('job_applications')
        .select('id')
        .eq('job_id', jobId)
        .eq('applicant_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!jobId,
  });
}

// ---- Bookmarks ----

export function useBookmarks(targetType?: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['bookmarks', user?.id, targetType],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('bookmarks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (targetType) {
        query = query.eq('target_type', targetType);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Bookmark[];
    },
    enabled: !!user,
  });
}

export function useBookmarkedJobs() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['bookmarked-jobs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      // Fetch bookmark target_ids first, then join manually
      const { data: bmarks, error: bErr } = await supabase
        .from('bookmarks')
        .select('target_id')
        .eq('user_id', user.id)
        .eq('target_type', 'job');
      if (bErr) throw bErr;
      const ids = (bmarks ?? []).map((b: { target_id: string }) => b.target_id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from('jobs')
        .select('*, company:companies(*)')
        .in('id', ids);
      if (error) throw error;
      return (data ?? []) as unknown as JobWithCompany[];
    },
    enabled: !!user,
  });
}

export function useToggleBookmark() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      targetId: string;
      targetType: 'job' | 'service' | 'company';
      isBookmarked: boolean;
    }) => {
      if (!user) throw new Error('Not authenticated');
      if (params.isBookmarked) {
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('target_type', params.targetType)
          .eq('target_id', params.targetId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            user_id: user.id,
            target_type: params.targetType,
            target_id: params.targetId,
          });
        if (error) throw error;
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['bookmarks'] });
      queryClient.invalidateQueries({ queryKey: ['bookmarked-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['bookmarked-companies'] });
      // Invalidate the specific is-bookmarked query for instant UI feedback
      queryClient.invalidateQueries({
        queryKey: ['is-bookmarked', variables.targetId, variables.targetType],
      });
    },
  });
}

export function useIsBookmarked(targetId: string, targetType: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['is-bookmarked', targetId, targetType, user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('target_type', targetType)
        .eq('target_id', targetId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!targetId,
  });
}

// ---- Recently Viewed Jobs ----

export function useRecentlyViewedJobs() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['recently-viewed-jobs', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('job_views')
        .select(`
          job_id,
          viewed_at,
          job:jobs(
            *,
            company:companies(*)
          )
        `)
        .eq('user_id', user.id)
        .order('viewed_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return ((data ?? []) as unknown as Array<{ job: JobWithCompany | JobWithCompany[] }>)
        .map((item) => Array.isArray(item.job) ? item.job[0] : item.job)
        .filter(Boolean) as JobWithCompany[];
    },
    enabled: !!user,
  });
}

// ---- Education ----

export function useEducation() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['education', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('education')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Education[];
    },
    enabled: !!user,
  });
}

export function useSaveEducation() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { id, ...rest } = params;
      const payload = { ...rest, user_id: user.id };
      if (id) {
        const { data, error } = await supabase
          .from('education')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('education')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

export function useDeleteEducation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('education').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ---- Work Experience ----

export function useWorkExperience() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['work-experience', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('work_experience')
        .select('*')
        .eq('user_id', user.id)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as WorkExperience[];
    },
    enabled: !!user,
  });
}

export function useSaveWorkExperience() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { id, ...rest } = params;
      const payload = { ...rest, user_id: user.id };
      if (id) {
        const { data, error } = await supabase
          .from('work_experience')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('work_experience')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-experience'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

export function useDeleteWorkExperience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('work_experience').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['work-experience'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ---- Skills ----

export function useUserSkills() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['user-skills', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_skills')
        .select('*')
        .eq('user_id', user.id)
        .order('is_primary', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserSkill[];
    },
    enabled: !!user,
  });
}

export function useAddSkill() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { name: string; level: string; isPrimary: boolean }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('user_skills')
        .insert({
          user_id: user.id,
          name: params.name,
          level: params.level,
          is_primary: params.isPrimary,
        })
        .select()
        .single();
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

export function useDeleteSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('user_skills').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-skills'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
    },
  });
}

// ---- Certificates ----

export function useCertificates() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['certificates', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', user.id)
        .order('issue_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Certificate[];
    },
    enabled: !!user,
  });
}

export function useSaveCertificate() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id?: string }) => {
      if (!user) throw new Error('Not authenticated');
      const { id, ...rest } = params;
      const payload = { ...rest, user_id: user.id, file_url: null };
      if (id) {
        const { data, error } = await supabase
          .from('certificates')
          .update(payload)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from('certificates')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
    },
  });
}

export function useDeleteCertificate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('certificates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['certificates'] });
    },
  });
}

// ---- Profile Update ----

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  return useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      const { id, ...updateFields } = params;
      if (!id) throw new Error('Profile ID is required');
      const { data, error } = await supabase
        .from('profiles')
        .update(updateFields)
        .eq('id', id as string)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['profile-strength'] });
      queryClient.invalidateQueries({ queryKey: ['profile-completion'] });
      refreshProfile();
    },
  });
}

// ---- Companies ----

export function useBookmarkedCompanies() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['bookmarked-companies', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          target_id,
          company:companies(*)
        `)
        .eq('user_id', user.id)
        .eq('target_type', 'company');
      if (error) throw error;
      return ((data ?? []) as unknown as Array<{ company: Company | Company[] }>)
        .map((item) => Array.isArray(item.company) ? item.company[0] : item.company)
        .filter(Boolean) as Company[];
    },
    enabled: !!user,
  });
}

// NOTE: useUploadAvatar is exported from useJobSeekerV2.ts - import from there.

// ---- Public Profile (by ID) ----

export function usePublicProfile(id: string) {
  return useQuery({
    queryKey: ['public-profile', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
    enabled: !!id,
  });
}

export function usePublicProfileSkills(userId: string) {
  return useQuery({
    queryKey: ['public-profile-skills', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_skills')
        .select('*')
        .eq('user_id', userId)
        .order('is_primary', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserSkill[];
    },
    enabled: !!userId,
  });
}

export function usePublicProfileExperience(userId: string) {
  return useQuery({
    queryKey: ['public-profile-experience', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('work_experience')
        .select('*')
        .eq('user_id', userId)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as WorkExperience[];
    },
    enabled: !!userId,
  });
}

export function usePublicProfileReviews(userId: string) {
  return useQuery({
    queryKey: ['public-profile-reviews', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('*, author:profiles!author_id(*)')
        .eq('target_type', 'user')
        .eq('target_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Array<Review & { author: Profile | null }>;
    },
    enabled: !!userId,
  });
}

// ---- Public Education (by user ID) ----

export function usePublicProfileEducation(userId: string) {
  return useQuery({
    queryKey: ['public-profile-education', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('education')
        .select('*')
        .eq('user_id', userId)
        .order('start_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Education[];
    },
    enabled: !!userId,
  });
}

// ---- Public Certificates (by user ID) ----

export function usePublicProfileCertificates(userId: string) {
  return useQuery({
    queryKey: ['public-profile-certificates', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', userId)
        .order('issue_date', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Certificate[];
    },
    enabled: !!userId,
  });
}

// ---- Public Company (by ID) ----

export function usePublicCompany(id: string) {
  return useQuery({
    queryKey: ['public-company', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as Company | null;
    },
    enabled: !!id,
  });
}

export function useSearchCompanies(search?: string) {
  return useQuery({
    queryKey: ['search-companies', search],
    queryFn: async () => {
      let query = supabase
        .from('companies')
        .select('*')
        .order('name', { ascending: true });
      if (search) {
        query = query.or(`name.ilike.%${search}%,industry.ilike.%${search}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Company[];
    },
  });
}

export function useSearchProfessionals(search?: string) {
  return useQuery({
    queryKey: ['search-professionals', search],
    queryFn: async () => {
      let query = supabase
        .from('profiles')
        .select('*')
        .eq('role', 'professional')
        .order('rating', { ascending: false });
      if (search) {
        query = query.or(`full_name.ilike.%${search}%,professional_title.ilike.%${search}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });
}

export function usePublicCompanyJobs(companyId: string) {
  return useQuery({
    queryKey: ['public-company-jobs', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('jobs')
        .select('*, company:companies(*)')
        .eq('company_id', companyId)
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as JobWithCompany[];
    },
    enabled: !!companyId,
  });
}
