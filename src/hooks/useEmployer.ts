import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import { sendPushNotification } from '@/src/hooks/useSendPushNotification';
import type {
  Company, Job, JobApplication, JobApplicationWithApplicant, Interview,
  CompanyVerificationDoc, CandidateBookmark, Profile, EmployerDashboardStats,
  JobWithCompany, JobStatus,
} from '@/src/types';

// ---- Company ----

export function useMyCompany() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['my-company', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Company | null;
    },
    enabled: !!user,
  });
}

export function useCreateCompany() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('companies')
        .insert({ ...params, owner_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data as Company;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-company'] });
    },
  });
}

export function useUpdateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id: string }) => {
      const { id, ...rest } = params;
      const { data, error } = await supabase
        .from('companies')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Company;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-company'] });
    },
  });
}

export function useUploadCompanyLogo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { companyId: string; uri: string; fileName: string; mimeType: string }) => {
      const filePath = `${params.companyId}/logo_${Date.now()}_${params.fileName}`;
      const file = new FileSystem.File(params.uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, bytes, { contentType: params.mimeType, upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from('companies')
        .update({ logo_url: publicUrl })
        .eq('id', params.companyId);
      if (updateError) throw updateError;
      return publicUrl;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-company'] }),
  });
}

export function useUploadCompanyCover() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { companyId: string; uri: string; fileName: string; mimeType: string }) => {
      const filePath = `${params.companyId}/cover_${Date.now()}_${params.fileName}`;
      const file = new FileSystem.File(params.uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const { error: uploadError } = await supabase.storage
        .from('covers')
        .upload(filePath, bytes, { contentType: params.mimeType, upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('covers').getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from('companies')
        .update({ cover_photo_url: publicUrl })
        .eq('id', params.companyId);
      if (updateError) throw updateError;
      return publicUrl;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-company'] }),
  });
}

// ---- Company Verification Docs ----

export function useVerificationDocs(companyId: string | undefined) {
  return useQuery({
    queryKey: ['verification-docs', companyId],
    queryFn: async () => {
      if (!companyId) return [];
      const { data, error } = await supabase
        .from('company_verification_docs')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as CompanyVerificationDoc[];
    },
    enabled: !!companyId,
  });
}

export function useUploadVerificationDoc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { companyId: string; docType: string; uri: string; fileName: string; mimeType: string }) => {
      const filePath = `companies/${params.companyId}/${params.docType}_${Date.now()}_${params.fileName}`;
      const file = new FileSystem.File(params.uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, bytes, { contentType: params.mimeType, upsert: false });
      if (uploadError) throw uploadError;
      // Store the storage path — generate signed URL on read
      const { data, error } = await supabase
        .from('company_verification_docs')
        .insert({
          company_id: params.companyId,
          doc_type:   params.docType,
          file_url:   filePath,
        })
        .select()
        .single();
      if (error) throw error;
      return data as CompanyVerificationDoc;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['verification-docs'] }),
  });
}

export function useVerificationDocSignedUrl() {
  return useMutation({
    mutationFn: async (filePath: string) => {
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 60 * 60); // 1 hour
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export function useDeleteVerificationDoc() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('company_verification_docs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verification-docs'] });
    },
  });
}

export function useSubmitVerification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (companyId: string) => {
      const { error } = await supabase
        .from('companies')
        .update({ verification_status: 'pending' })
        .eq('id', companyId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-company'] });
    },
  });
}

// ---- Employer Jobs ----

export function useEmployerJobs(status?: JobStatus) {
  const user = useAuthStore((s) => s.user);
  const { data: company } = useMyCompany();
  return useQuery({
    queryKey: ['employer-jobs', user?.id, company?.id, status],
    queryFn: async () => {
      if (!user || !company) return [];
      let query = supabase
        .from('jobs')
        .select('*, company:companies(*)')
        .eq('company_id', company.id)
        .order('created_at', { ascending: false });
      if (status) {
        query = query.eq('status', status);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as JobWithCompany[];
    },
    enabled: !!user && !!company,
  });
}

export function useCreateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      const { data, error } = await supabase
        .from('jobs')
        .insert(params)
        .select()
        .single();
      if (error) throw error;
      return data as Job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

export function useUpdateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id: string }) => {
      const { id, ...rest } = params;
      const { data, error } = await supabase
        .from('jobs')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('jobs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

export function useDuplicateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      const { data: job, error: fetchError } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .single();
      if (fetchError) throw fetchError;
      const { id, created_at, updated_at, view_count, application_count, ...rest } = job as Job;
      const { data, error } = await supabase
        .from('jobs')
        .insert({
          ...rest,
          title: `${rest.title} (Copy)`,
          status: 'draft',
          view_count: 0,
          application_count: 0,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Job;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

// ---- Applicants ----

export function useJobApplicants(jobId: string) {
  return useQuery({
    queryKey: ['job-applicants', jobId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('job_applications')
        .select(`
          *,
          applicant:profiles!job_applications_applicant_id_fkey(*),
          job:jobs(*, company:companies(*))
        `)
        .eq('job_id', jobId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as JobApplicationWithApplicant[];
    },
    enabled: !!jobId,
  });
}

export function useAllApplicants() {
  const user = useAuthStore((s) => s.user);
  const { data: company } = useMyCompany();
  return useQuery({
    queryKey: ['all-applicants', user?.id, company?.id],
    queryFn: async () => {
      if (!user || !company) return [];
      // Get job IDs for this company first, then fetch applications
      const { data: jobIds, error: jobErr } = await supabase
        .from('jobs')
        .select('id')
        .eq('company_id', company.id);
      if (jobErr) throw jobErr;
      const ids = (jobIds ?? []).map((j: { id: string }) => j.id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from('job_applications')
        .select('*, applicant:profiles!job_applications_applicant_id_fkey(*), job:jobs(*, company:companies(*))')
        .in('job_id', ids)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as JobApplicationWithApplicant[];
    },
    enabled: !!user && !!company,
  });
}

export function useUpdateApplicationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { applicationId: string; status: string; jobTitle?: string; applicantId?: string }) => {
      const { error } = await supabase
        .from('job_applications')
        .update({ status: params.status })
        .eq('id', params.applicationId);
      if (error) throw error;

      // Notify the candidate about their application status change
      if (params.applicantId) {
        const statusMessages: Record<string, { title: string; body: string; priority: 'normal' | 'high' }> = {
          reviewed:    { title: 'Application Under Review', body: `Your application for ${params.jobTitle ?? 'a job'} is being reviewed.`, priority: 'normal' },
          shortlisted: { title: 'You Have Been Shortlisted! 🎉', body: `Great news! You've been shortlisted for ${params.jobTitle ?? 'a job'}.`, priority: 'high' },
          interview:   { title: 'Interview Invitation 📅', body: `You have been invited to interview for ${params.jobTitle ?? 'a job'}.`, priority: 'high' },
          offered:     { title: 'Job Offer Received! 🎊', body: `Congratulations! You have received a job offer for ${params.jobTitle ?? 'a position'}.`, priority: 'high' },
          rejected:    { title: 'Application Update', body: `Your application for ${params.jobTitle ?? 'a job'} has been reviewed.`, priority: 'normal' },
        };
        const msg = statusMessages[params.status];
        if (msg) {
          await sendPushNotification({
            userId:   params.applicantId,
            title:    msg.title,
            body:     msg.body,
            type:     'application_status',
            category: 'jobs',
            priority: msg.priority,
            data:     { application_id: params.applicationId, status: params.status },
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job-applicants'] });
      queryClient.invalidateQueries({ queryKey: ['all-applicants'] });
    },
  });
}

// ---- Interviews ----

export function useInterviews() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['interviews', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('interviews')
        .select(`
          *,
          application:job_applications(*, job:jobs(*, company:companies(*)))
        `)
        .eq('employer_id', user.id)
        .order('scheduled_date', { ascending: true });
      if (error) throw error;
      return (data ?? []) as (Interview & { application: { job: JobWithCompany | null } | null })[];
    },
    enabled: !!user,
  });
}

export function useScheduleInterview() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      applicationId: string;
      candidateId: string;
      scheduledDate: string;
      scheduledTime: string;
      interviewType: string;
      meetingLink?: string;
      notes?: string;
      jobTitle?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('interviews')
        .insert({
          application_id:  params.applicationId,
          employer_id:     user.id,
          candidate_id:    params.candidateId,
          scheduled_date:  params.scheduledDate,
          scheduled_time:  params.scheduledTime,
          interview_type:  params.interviewType,
          meeting_link:    params.meetingLink ?? null,
          notes:           params.notes ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      // Update application status to interview
      await supabase
        .from('job_applications')
        .update({ status: 'interview' })
        .eq('id', params.applicationId);

      // Notify the candidate
      await sendPushNotification({
        userId:   params.candidateId,
        title:    'Interview Scheduled 📅',
        body:     `Your interview for ${params.jobTitle ?? 'a job'} is on ${params.scheduledDate} at ${params.scheduledTime}.`,
        type:     'interview_scheduled',
        category: 'jobs',
        priority: 'high',
        data:     {
          interview_id:   data.id,
          application_id: params.applicationId,
          scheduled_date: params.scheduledDate,
          scheduled_time: params.scheduledTime,
          meeting_link:   params.meetingLink ?? null,
        },
      });

      return data as Interview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      queryClient.invalidateQueries({ queryKey: ['job-applicants'] });
      queryClient.invalidateQueries({ queryKey: ['all-applicants'] });
    },
  });
}

export function useUpdateInterview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { interviewId: string; status: string }) => {
      const { error } = await supabase
        .from('interviews')
        .update({ status: params.status })
        .eq('id', params.interviewId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
    },
  });
}

// ---- Candidate Bookmarks ----

export function useCandidateBookmarks() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['candidate-bookmarks', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('candidate_bookmarks')
        .select(`
          *,
          candidate:profiles!candidate_bookmarks_candidate_id_fkey(*)
        `)
        .eq('employer_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as (CandidateBookmark & { candidate: Profile | null })[];
    },
    enabled: !!user,
  });
}

export function useToggleCandidateBookmark() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { candidateId: string; isBookmarked: boolean }) => {
      if (!user) throw new Error('Not authenticated');
      if (params.isBookmarked) {
        const { error } = await supabase
          .from('candidate_bookmarks')
          .delete()
          .eq('employer_id', user.id)
          .eq('candidate_id', params.candidateId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('candidate_bookmarks')
          .insert({
            employer_id: user.id,
            candidate_id: params.candidateId,
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidate-bookmarks'] });
    },
  });
}

export function useIsCandidateBookmarked(candidateId: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['is-candidate-bookmarked', candidateId, user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from('candidate_bookmarks')
        .select('id')
        .eq('employer_id', user.id)
        .eq('candidate_id', candidateId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!candidateId,
  });
}

// ---- Dashboard Stats ----

export function useEmployerDashboard() {
  const user = useAuthStore((s) => s.user);
  const { data: company } = useMyCompany();

  return useQuery({
    queryKey: ['employer-dashboard', user?.id, company?.id],
    queryFn: async () => {
      if (!user) return null;

      const companyId = company?.id;

      // Round 1: jobs + interviews are independent — run in parallel
      const [jobsResult, interviewsResult] = await Promise.all([
        companyId
          ? supabase.from('jobs').select('id, status, view_count, application_count').eq('company_id', companyId)
          : Promise.resolve({ data: [] }),
        supabase.from('interviews').select('id').eq('employer_id', user.id).eq('status', 'scheduled'),
      ]);

      const jobList = ((jobsResult.data ?? []) as Pick<Job, 'id' | 'status' | 'view_count' | 'application_count'>[]);
      const activeJobs = jobList.filter((j) => j.status === 'open').length;
      const draftJobs  = jobList.filter((j) => j.status === 'draft').length;
      const closedJobs = jobList.filter((j) => j.status === 'closed' || j.status === 'filled').length;
      const totalViews = jobList.reduce((sum, j) => sum + (j.view_count ?? 0), 0);
      const interviewsScheduled = (interviewsResult.data ?? []).length;

      // Round 2: applications depend on job IDs from round 1
      const jobIds = jobList.map((j) => j.id);
      const { data: applications } = jobIds.length > 0
        ? await supabase.from('job_applications').select('id, status').in('job_id', jobIds)
        : { data: [] };

      const appList = (applications ?? []) as Pick<JobApplication, 'id' | 'status'>[];
      const totalApplicants = appList.length;
      const hiresMade = appList.filter((a) => a.status === 'offered').length;
      const hiringRate = totalApplicants > 0 ? Math.round((hiresMade / totalApplicants) * 100) : 0;

      const stats: EmployerDashboardStats = {
        activeJobs,
        draftJobs,
        closedJobs,
        totalApplicants,
        interviewsScheduled,
        hiresMade,
        verificationStatus: company?.verification_status ?? 'unverified',
        profileCompletion: company?.profile_completion ?? 0,
        totalViews,
        hiringRate,
      };

      return stats;
    },
    enabled: !!user,
  });
}

// ---- Recent Activity ----

export function useRecentApplications() {
  const user = useAuthStore((s) => s.user);
  const { data: company } = useMyCompany();
  return useQuery({
    queryKey: ['recent-applications', user?.id, company?.id],
    queryFn: async () => {
      if (!user || !company) return [];
      const { data: jobIds } = await supabase
        .from('jobs')
        .select('id')
        .eq('company_id', company.id);
      const ids = (jobIds ?? []).map((j: { id: string }) => j.id);
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from('job_applications')
        .select('*, applicant:profiles!job_applications_applicant_id_fkey(*), job:jobs(title, company:companies(name))')
        .in('job_id', ids)
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      return (data ?? []) as unknown as JobApplicationWithApplicant[];
    },
    enabled: !!user && !!company,
  });
}
