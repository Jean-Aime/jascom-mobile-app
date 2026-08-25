import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type {
  AuditLog, AuditLogWithActor, AdminSettings, CmsContent, Category,
  AdminNotification, AdminDashboardStats, Profile, UserWithStats,
  Company, Job, Service, Booking, JobApplication, UserReport,
} from '@/src/types';

// ---- Audit Log Helper ----

async function logAction(action: string, targetType: string, targetId?: string, details?: Record<string, unknown>) {
  const user = useAuthStore.getState().user;
  if (!user) return;
  await supabase.from('audit_logs').insert({
    actor_id: user.id,
    action,
    target_type: targetType,
    target_id: targetId ?? null,
    details: details ?? null,
  });
}

// ---- Admin Dashboard Stats ----

export function useAdminDashboardStats() {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: async () => {
      const [usersRes, companiesRes, jobsRes, servicesRes, bookingsRes, applicationsRes, messagesRes, reviewsRes, reportsRes, pendingVerifRes, onlineRes] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('companies').select('*', { count: 'exact', head: true }),
        supabase.from('jobs').select('*', { count: 'exact', head: true }),
        supabase.from('services').select('*', { count: 'exact', head: true }),
        supabase.from('bookings').select('*', { count: 'exact', head: true }),
        supabase.from('job_applications').select('*', { count: 'exact', head: true }),
        supabase.from('messages').select('*', { count: 'exact', head: true }),
        supabase.from('reviews').select('*', { count: 'exact', head: true }),
        supabase.from('user_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('companies').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
        supabase.from('user_presence').select('*', { count: 'exact', head: true }).eq('is_online', true),
      ]);

      const { count: jobSeekersC } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'job_seeker');
      const { count: employersC } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'employer');
      const { count: customersC } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer');
      const { count: professionalsC } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'professional');
      const { count: activeUsersC } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_suspended', false);

      const stats: AdminDashboardStats = {
        totalUsers: usersRes.count ?? 0,
        activeUsers: activeUsersC ?? 0,
        onlineUsers: onlineRes.count ?? 0,
        jobSeekers: jobSeekersC ?? 0,
        employers: employersC ?? 0,
        customers: customersC ?? 0,
        professionals: professionalsC ?? 0,
        companies: companiesRes.count ?? 0,
        jobs: jobsRes.count ?? 0,
        services: servicesRes.count ?? 0,
        bookings: bookingsRes.count ?? 0,
        applications: applicationsRes.count ?? 0,
        messages: messagesRes.count ?? 0,
        reviews: reviewsRes.count ?? 0,
        reports: reportsRes.count ?? 0,
        verificationsPending: pendingVerifRes.count ?? 0,
      };
      return stats;
    },
    enabled: !!profile?.admin_role,
  });
}

// ---- User Management ----

export function useAdminUsers(filters?: {
  search?: string;
  role?: string;
  isSuspended?: boolean;
  page?: number;
  pageSize?: number;
}) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-users', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('profiles').select('*', { count: 'exact' });
      if (filters?.search) {
        query = query.or(`full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
      }
      if (filters?.role && filters.role !== 'all') {
        query = query.eq('role', filters.role);
      }
      if (filters?.isSuspended !== undefined) {
        query = query.eq('is_suspended', filters.isSuspended);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { users: (data ?? []) as Profile[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminSuspendUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { userId: string; reason: string }) => {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_suspended: true,
          suspended_reason: params.reason,
          suspended_at: new Date().toISOString(),
          suspended_by: useAuthStore.getState().user?.id,
        })
        .eq('id', params.userId);
      if (error) throw error;
      await logAction('user.suspend', 'user', params.userId, { reason: params.reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
}

export function useAdminActivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_suspended: false,
          suspended_reason: null,
          suspended_at: null,
          suspended_by: null,
        })
        .eq('id', userId);
      if (error) throw error;
      await logAction('user.activate', 'user', userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
}

export function useAdminDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      await logAction('user.delete', 'user', userId);
      const { error } = await supabase.rpc('admin_delete_user', { target_user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
}

export function useAdminUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { userId: string; data: Record<string, unknown> }) => {
      const { error } = await supabase.from('profiles').update(params.data).eq('id', params.userId);
      if (error) throw error;
      await logAction('user.update', 'user', params.userId, params.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
}

// ---- Company Management ----

export function useAdminCompanies(filters?: { search?: string; verificationStatus?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-companies', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('companies').select('*', { count: 'exact' });
      if (filters?.search) {
        query = query.or(`name.ilike.%${filters.search}%`);
      }
      if (filters?.verificationStatus && filters.verificationStatus !== 'all') {
        query = query.eq('verification_status', filters.verificationStatus);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { companies: (data ?? []) as Company[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminVerifyCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (companyId: string) => {
      const { error } = await supabase.from('companies').update({ verification_status: 'verified' }).eq('id', companyId);
      if (error) throw error;
      await logAction('company.verify', 'company', companyId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
    },
  });
}

export function useAdminRejectCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (companyId: string) => {
      const { error } = await supabase.from('companies').update({ verification_status: 'rejected' }).eq('id', companyId);
      if (error) throw error;
      await logAction('company.reject_verification', 'company', companyId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
    },
  });
}

export function useAdminDeleteCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (companyId: string) => {
      await logAction('company.delete', 'company', companyId);
      const { error } = await supabase.from('companies').delete().eq('id', companyId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-companies'] });
    },
  });
}

// ---- Professional Management ----

export function useAdminProfessionals(filters?: { search?: string; verificationStatus?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-professionals', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('profiles').select('*', { count: 'exact' }).eq('role', 'professional');
      if (filters?.search) {
        query = query.or(`full_name.ilike.%${filters.search}%,professional_title.ilike.%${filters.search}%`);
      }
      if (filters?.verificationStatus && filters.verificationStatus !== 'all') {
        query = query.eq('verification_status', filters.verificationStatus);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { professionals: (data ?? []) as Profile[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminVerifyProfessional() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from('profiles').update({ verification_status: 'verified' }).eq('id', userId);
      if (error) throw error;
      await logAction('professional.verify', 'user', userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-professionals'] });
    },
  });
}

// ---- Job Management ----

export function useAdminJobs(filters?: { search?: string; status?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-jobs', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('jobs').select(`*, company:companies(*)`, { count: 'exact' });
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%`);
      }
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { jobs: (data ?? []) as (Job & { company: Company | null })[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminUpdateJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { jobId: string; data: Record<string, unknown> }) => {
      const { error } = await supabase.from('jobs').update(params.data).eq('id', params.jobId);
      if (error) throw error;
      await logAction('job.update', 'job', params.jobId, params.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
    },
  });
}

export function useAdminDeleteJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (jobId: string) => {
      await logAction('job.delete', 'job', jobId);
      const { error } = await supabase.from('jobs').delete().eq('id', jobId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
    },
  });
}

// ---- Service Management ----

export function useAdminServices(filters?: { search?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-services', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('services').select(`*, provider:profiles!services_provider_id_fkey(*)`, { count: 'exact' });
      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%`);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { services: (data ?? []) as (Service & { provider: Profile | null })[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { serviceId: string; data: Record<string, unknown> }) => {
      const { error } = await supabase.from('services').update(params.data).eq('id', params.serviceId);
      if (error) throw error;
      await logAction('service.update', 'service', params.serviceId, params.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-services'] });
    },
  });
}

export function useAdminDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (serviceId: string) => {
      await logAction('service.delete', 'service', serviceId);
      const { error } = await supabase.from('services').delete().eq('id', serviceId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-services'] });
    },
  });
}

// ---- Booking Management ----

export function useAdminBookings(filters?: { status?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-bookings', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('bookings').select(`*, service:services(*), provider:profiles!bookings_provider_id_fkey(*), customer:profiles!bookings_customer_id_fkey(*)`, { count: 'exact' });
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { bookings: data ?? [], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

// ---- Application Management ----

export function useAdminApplications(filters?: { status?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-applications', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('job_applications').select(`*, job:jobs(*), applicant:profiles!job_applications_applicant_id_fkey(*)`, { count: 'exact' });
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { applications: data ?? [], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

// ---- Report Moderation ----

export function useAdminReports(filters?: { status?: string; page?: number; pageSize?: number }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-reports', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('user_reports').select(`*, reporter:profiles!user_reports_reporter_id_fkey(*)`, { count: 'exact' });
      if (filters?.status && filters.status !== 'all') {
        query = query.eq('status', filters.status);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { reports: (data ?? []) as (UserReport & { reporter: Profile | null })[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminUpdateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { reportId: string; status: string; action?: string }) => {
      const { error } = await supabase.from('user_reports').update({ status: params.status }).eq('id', params.reportId);
      if (error) throw error;
      await logAction('report.update', 'report', params.reportId, { status: params.status, action: params.action });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
  });
}

// ---- CMS ----

export function useCmsContent(slug?: string) {
  return useQuery({
    queryKey: ['cms-content', slug],
    queryFn: async () => {
      let query = supabase.from('cms_content').select('*').eq('is_published', true).order('sort_order', { ascending: true });
      if (slug) {
        query = query.eq('slug', slug);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as CmsContent[];
    },
  });
}

export function useAdminCmsContent() {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-cms-content'],
    queryFn: async () => {
      const { data, error } = await supabase.from('cms_content').select('*').order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as CmsContent[];
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminSaveCms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id?: string; slug: string; title: string; body: string; category?: string; isPublished: boolean; sortOrder: number }) => {
      const payload = {
        slug: params.slug,
        title: params.title,
        body: params.body,
        category: params.category ?? null,
        is_published: params.isPublished,
        sort_order: params.sortOrder,
        updated_at: new Date().toISOString(),
      };
      if (params.id) {
        const { error } = await supabase.from('cms_content').update(payload).eq('id', params.id);
        if (error) throw error;
        await logAction('cms.update', 'cms', params.id, payload);
      } else {
        const { error } = await supabase.from('cms_content').insert(payload);
        if (error) throw error;
        await logAction('cms.create', 'cms', undefined, payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cms-content'] });
    },
  });
}

export function useAdminDeleteCms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await logAction('cms.delete', 'cms', id);
      const { error } = await supabase.from('cms_content').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-cms-content'] });
    },
  });
}

// ---- Categories ----

export function useAdminCategories() {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Category[];
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminSaveCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id?: string; name: string; slug: string; type: 'job' | 'service'; icon?: string; isActive: boolean; sortOrder: number }) => {
      const payload = {
        name: params.name,
        slug: params.slug,
        type: params.type,
        icon: params.icon ?? null,
        is_active: params.isActive,
        sort_order: params.sortOrder,
      };
      if (params.id) {
        const { error } = await supabase.from('categories').update(payload).eq('id', params.id);
        if (error) throw error;
        await logAction('category.update', 'cms', params.id, payload);
      } else {
        const { error } = await supabase.from('categories').insert(payload);
        if (error) throw error;
        await logAction('category.create', 'cms', undefined, payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });
}

export function useAdminDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await logAction('category.delete', 'cms', id);
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
    },
  });
}

// ---- Admin Notifications (Broadcast) ----

export function useAdminNotifications() {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-notifications-list'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_notifications').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AdminNotification[];
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminSendNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { title: string; body: string; targetAudience: string }) => {
      const user = useAuthStore.getState().user;
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase.from('admin_notifications').insert({
        admin_id: user.id,
        title: params.title,
        body: params.body,
        target_audience: params.targetAudience,
        sent_at: new Date().toISOString(),
      }).select().single();
      if (error) throw error;

      // Broadcast to target users
      let audienceQuery = supabase.from('profiles').select('id');
      if (params.targetAudience === 'employers') audienceQuery = audienceQuery.eq('role', 'employer');
      else if (params.targetAudience === 'job_seekers') audienceQuery = audienceQuery.eq('role', 'job_seeker');
      else if (params.targetAudience === 'customers') audienceQuery = audienceQuery.eq('role', 'customer');
      else if (params.targetAudience === 'professionals') audienceQuery = audienceQuery.eq('role', 'professional');

      const { data: users } = await audienceQuery;
      if (users && users.length > 0) {
        const notifs = users.map((u: any) => ({
          user_id: u.id,
          type: 'announcement',
          title: params.title,
          body: params.body,
          category: 'general',
          priority: 'normal',
          is_read: false,
        }));
        await supabase.from('notifications').insert(notifs);
      }

      await logAction('notification.broadcast', 'notification', data.id, { audience: params.targetAudience });
      return data as AdminNotification;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications-list'] });
    },
  });
}

// ---- System Settings ----

export function useAdminSettings() {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_settings').select('*');
      if (error) throw error;
      return (data ?? []) as AdminSettings[];
    },
    enabled: !!profile?.admin_role,
  });
}

export function useAdminSaveSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { key: string; value: Record<string, unknown> }) => {
      const user = useAuthStore.getState().user;
      const { error } = await supabase.from('admin_settings').upsert({
        key: params.key,
        value: params.value,
        updated_by: user?.id,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      await logAction('settings.update', 'settings', undefined, { key: params.key });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    },
  });
}

// ---- Audit Logs ----

export function useAdminAuditLogs(filters?: { page?: number; pageSize?: number; action?: string }) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-audit-logs', filters],
    queryFn: async () => {
      const pageSize = filters?.pageSize ?? 20;
      const page = filters?.page ?? 1;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let query = supabase.from('audit_logs').select(`*, actor:profiles!audit_logs_actor_id_fkey(*)`, { count: 'exact' });
      if (filters?.action && filters.action !== 'all') {
        query = query.ilike('action', `%${filters.action}%`);
      }
      query = query.order('created_at', { ascending: false }).range(from, to);

      const { data, error, count } = await query;
      if (error) throw error;
      return { logs: (data ?? []) as AuditLogWithActor[], total: count ?? 0, page, pageSize };
    },
    enabled: !!profile?.admin_role,
  });
}

// ---- Analytics ----

export function useAdminAnalytics(period: 'daily' | 'weekly' | 'monthly' = 'daily') {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['admin-analytics', period],
    queryFn: async () => {
      const now = new Date();
      const days = period === 'daily' ? 7 : period === 'weekly' ? 28 : 90;
      const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

      const [usersGrowth, jobsGrowth, servicesGrowth, bookingsGrowth, applicationsGrowth] = await Promise.all([
        supabase.from('profiles').select('created_at').gte('created_at', since),
        supabase.from('jobs').select('created_at').gte('created_at', since),
        supabase.from('services').select('created_at').gte('created_at', since),
        supabase.from('bookings').select('created_at').gte('created_at', since),
        supabase.from('job_applications').select('created_at').gte('created_at', since),
      ]);

      const bucketBy = (items: { created_at: string }[], bucketSize: number) => {
        const buckets: Record<string, number> = {};
        items.forEach((item) => {
          const d = new Date(item.created_at);
          const key = d.toISOString().split('T')[0];
          const bucketIndex = Math.floor((now.getTime() - d.getTime()) / (bucketSize * 24 * 60 * 60 * 1000));
          const bucketKey = `Bucket ${bucketIndex}`;
          buckets[bucketKey] = (buckets[bucketKey] ?? 0) + 1;
        });
        return buckets;
      };

      const bucketSize = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;

      return {
        userGrowth: bucketBy((usersGrowth.data ?? []) as { created_at: string }[], bucketSize),
        jobGrowth: bucketBy((jobsGrowth.data ?? []) as { created_at: string }[], bucketSize),
        serviceGrowth: bucketBy((servicesGrowth.data ?? []) as { created_at: string }[], bucketSize),
        bookingGrowth: bucketBy((bookingsGrowth.data ?? []) as { created_at: string }[], bucketSize),
        applicationGrowth: bucketBy((applicationsGrowth.data ?? []) as { created_at: string }[], bucketSize),
      };
    },
    enabled: !!profile?.admin_role,
  });
}
