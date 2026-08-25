import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import { sendPushNotification } from '@/src/hooks/useSendPushNotification';
import type {
  UserReport, UserBlock, UserPresence, SavedLocation,
  SearchHistoryEntry, MatchScore, Profile, Job, Service,
  ConversationWithDetails, MessageWithSender, NotificationWithCategory,
} from '@/src/types';

// ---- Smart Matching Engine ----

export function useJobMatchScore(jobId: string | undefined, jobSeekerId: string | undefined) {
  return useQuery({
    queryKey: ['job-match', jobId, jobSeekerId],
    queryFn: async () => {
      if (!jobId || !jobSeekerId) return null;

      const { data: job } = await supabase
        .from('jobs')
        .select('*')
        .eq('id', jobId)
        .maybeSingle();

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', jobSeekerId)
        .maybeSingle();

      if (!job || !profile) return null;

      return calculateJobMatchScore(job as Job, profile as Profile);
    },
    enabled: !!jobId && !!jobSeekerId,
  });
}

export function calculateJobMatchScore(job: Partial<Job>, profile: Partial<Profile>): MatchScore {
  let score = 0;
  const factors = { skills: 0, experience: 0, location: 0, availability: 0, jobType: 0, salary: 0 };

  // Skills match (30%)
  if (job.skills && (profile as Record<string, unknown>).skills) {
    const jobSkills = (job.skills as string[]).map((s) => s.toLowerCase());
    const userSkills = ((profile as Record<string, unknown>).skills as string[]).map((s) => s.toLowerCase());
    const matched = jobSkills.filter((s) => userSkills.includes(s));
    factors.skills = jobSkills.length > 0 ? (matched.length / jobSkills.length) * 30 : 15;
  } else {
    factors.skills = 10;
  }

  // Experience match (20%)
  if (job.experience_level && profile.years_of_experience) {
    const exp = profile.years_of_experience;
    const level = job.experience_level;
    if (level === 'entry' && exp >= 0) factors.experience = 20;
    else if (level === 'mid' && exp >= 2) factors.experience = 20;
    else if (level === 'senior' && exp >= 5) factors.experience = 20;
    else if (level === 'lead' && exp >= 8) factors.experience = 20;
    else factors.experience = Math.max(5, 20 - Math.abs(exp - (level === 'entry' ? 0 : level === 'mid' ? 3 : level === 'senior' ? 6 : 10)) * 3);
  } else {
    factors.experience = 10;
  }

  // Location match (15%)
  if (job.location && profile.location) {
    if (job.is_remote) {
      factors.location = 15;
    } else if (job.location.toLowerCase() === profile.location?.toLowerCase()) {
      factors.location = 15;
    } else if (job.location.toLowerCase().includes(profile.location?.toLowerCase().split(',')[0] ?? '')) {
      factors.location = 10;
    } else {
      factors.location = 3;
    }
  } else if (job.is_remote) {
    factors.location = 15;
  } else {
    factors.location = 5;
  }

  // Availability match (10%)
  if (job.job_type && profile.preferred_job_type) {
    factors.availability = job.job_type === profile.preferred_job_type ? 10 : 3;
  } else {
    factors.availability = 5;
  }

  // Job type / work mode match (10%)
  if (job.is_remote !== undefined && profile.preferred_work_mode) {
    factors.jobType = (job.is_remote && profile.preferred_work_mode === 'remote') ? 10 : 5;
  } else {
    factors.jobType = 5;
  }

  // Salary match (15%)
  if (job.salary_min && profile.salary_expectation_min) {
    if (job.salary_min >= profile.salary_expectation_min) {
      factors.salary = 15;
    } else if (job.salary_min >= profile.salary_expectation_min * 0.8) {
      factors.salary = 10;
    } else {
      factors.salary = 3;
    }
  } else {
    factors.salary = 8;
  }

  score = Math.round(factors.skills + factors.experience + factors.location + factors.availability + factors.jobType + factors.salary);
  return { score, factors };
}

export function calculateServiceMatchScore(service: Partial<Service>, profile: Partial<Profile>): MatchScore {
  let score = 0;
  const factors = { skills: 0, experience: 0, location: 0, availability: 0, jobType: 0, salary: 0 };

  // Location proximity (40%)
  if (service.location && profile.location) {
    if (service.location.toLowerCase() === profile.location?.toLowerCase()) {
      factors.location = 40;
    } else if (service.location.toLowerCase().includes(profile.location?.toLowerCase().split(',')[0] ?? '')) {
      factors.location = 25;
    } else {
      factors.location = 8;
    }
  } else {
    factors.location = 15;
  }

  // Rating (30%)
  factors.experience = service.rating ? (service.rating / 5) * 30 : 15;

  // Availability (15%)
  factors.availability = service.is_available ? 15 : 0;

  // Price competitiveness (15%)
  factors.salary = service.price && service.price <= 100 ? 15 : service.price && service.price <= 200 ? 10 : 5;

  score = Math.round(factors.location + factors.experience + factors.availability + factors.salary);
  return { score, factors };
}

// ---- Reports ----

export function useCreateReport() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      reportedId?: string;
      targetType: string;
      targetId?: string;
      reason: string;
      description?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('user_reports')
        .insert({
          reporter_id: user.id,
          reported_id: params.reportedId ?? null,
          target_type: params.targetType,
          target_id: params.targetId ?? null,
          reason: params.reason,
          description: params.description ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as UserReport;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useMyReports() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['reports', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_reports')
        .select('*')
        .eq('reporter_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as UserReport[];
    },
    enabled: !!user,
  });
}

// ---- Blocks ----

export function useBlockedUsers() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['blocked-users', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_blocks')
        .select(`
          *,
          blocked:profiles!user_blocks_blocked_id_fkey(*)
        `)
        .eq('blocker_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Array<UserBlock & { blocked: Profile | null }>;
    },
    enabled: !!user,
  });
}

export function useBlockUser() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('user_blocks')
        .insert({ blocker_id: user.id, blocked_id: blockedId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
    },
  });
}

export function useUnblockUser() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (blockedId: string) => {
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase
        .from('user_blocks')
        .delete()
        .eq('blocker_id', user.id)
        .eq('blocked_id', blockedId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blocked-users'] });
    },
  });
}

export function useIsBlocked(userId: string | undefined) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['is-blocked', userId, user?.id],
    queryFn: async () => {
      if (!user || !userId) return false;
      const { data, error } = await supabase
        .from('user_blocks')
        .select('id')
        .eq('blocker_id', user.id)
        .eq('blocked_id', userId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!userId,
  });
}

// ---- Presence / Online Status ----

export function usePresence(userId: string | undefined) {
  return useQuery({
    queryKey: ['presence', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('user_presence')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      return data as UserPresence | null;
    },
    enabled: !!userId,
    refetchInterval: 30000,
  });
}

export function useUpdatePresence() {
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async (isOnline: boolean) => {
      if (!user) return;
      const { error } = await supabase
        .from('user_presence')
        .upsert({
          user_id: user.id,
          is_online: isOnline,
          last_seen: new Date().toISOString(),
        });
      if (error) throw error;
    },
  });
}

export function useBatchPresence(userIds: string[]) {
  return useQuery({
    queryKey: ['batch-presence', userIds],
    queryFn: async () => {
      if (userIds.length === 0) return [];
      const { data, error } = await supabase
        .from('user_presence')
        .select('*')
        .in('user_id', userIds);
      if (error) throw error;
      return (data ?? []) as UserPresence[];
    },
    enabled: userIds.length > 0,
    refetchInterval: 30000,
  });
}

// ---- Saved Locations ----

export function useSavedLocations() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['saved-locations', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('saved_locations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as SavedLocation[];
    },
    enabled: !!user,
  });
}

export function useSaveLocation() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      label: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      radius?: number;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('saved_locations')
        .insert({
          user_id: user.id,
          label: params.label,
          address: params.address ?? null,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
          radius: params.radius ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as SavedLocation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
    },
  });
}

export function useDeleteLocation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('saved_locations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saved-locations'] });
    },
  });
}

// ---- Search History ----

export function useSearchHistory(searchType?: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['search-history', user?.id, searchType],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('search_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (searchType) {
        query = query.eq('search_type', searchType);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as SearchHistoryEntry[];
    },
    enabled: !!user,
  });
}

export function useAddSearchHistory() {
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async (params: {
      query: string;
      searchType: string;
      filters?: Record<string, unknown>;
    }) => {
      if (!user) return;
      await supabase.from('search_history').insert({
        user_id: user.id,
        query: params.query,
        search_type: params.searchType,
        filters: params.filters ?? null,
      });
    },
  });
}

export function useClearSearchHistory() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase
        .from('search_history')
        .delete()
        .eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['search-history'] });
    },
  });
}

// ---- Real-time Chat ----

export function useConversations() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`conversations:${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
        filter: `participant_a_id=eq.${user.id}`,
      }, () => queryClient.invalidateQueries({ queryKey: ['conversations', user.id] }))
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'conversations',
        filter: `participant_b_id=eq.${user.id}`,
      }, () => queryClient.invalidateQueries({ queryKey: ['conversations', user.id] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient]);

  return useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('conversations')
        .select(`
          *,
          participant_a:profiles!conversations_participant_a_id_fkey(*),
          participant_b:profiles!conversations_participant_b_id_fkey(*),
          last_message:messages!conversations_last_message_id_fkey(*)
        `)
        .or(`participant_a_id.eq.${user.id},participant_b_id.eq.${user.id}`)
        .order('last_message_at', { ascending: false, nullsFirst: false });
      if (error) throw error;

      const conversations = (data ?? []) as unknown as Array<{
        id: string;
        participant_a_id: string;
        participant_b_id: string;
        participant_a: Profile | null;
        participant_b: Profile | null;
        last_message: MessageWithSender['sender'] extends infer S ? S : null;
        last_message_id: string | null;
        last_message_at: string | null;
        unread_count_a: number;
        unread_count_b: number;
        updated_at: string;
      }>;

      const otherUserIds = conversations.map((c) =>
        c.participant_a_id === user.id ? c.participant_b_id : c.participant_a_id
      );

      let presenceMap: Record<string, UserPresence> = {};
      if (otherUserIds.length > 0) {
        const { data: presence } = await supabase
          .from('user_presence')
          .select('*')
          .in('user_id', otherUserIds);
        (presence ?? []).forEach((p: any) => {
          presenceMap[p.user_id] = p as UserPresence;
        });
      }

      return conversations.map((c) => {
        const isA = c.participant_a_id === user.id;
        const otherParticipant = isA ? c.participant_b : c.participant_a;
        const otherId = isA ? c.participant_b_id : c.participant_a_id;
        return {
          id: c.id,
          participant_a_id: c.participant_a_id,
          participant_b_id: c.participant_b_id,
          last_message_id: c.last_message_id,
          last_message_at: c.last_message_at,
          last_message: c.last_message as unknown as MessageWithSender | null,
          unread_count_a: c.unread_count_a,
          unread_count_b: c.unread_count_b,
          updated_at: c.updated_at,
          other_participant: otherParticipant,
          other_presence: presenceMap[otherId] ?? null,
        } as ConversationWithDetails;
      });
    },
    enabled: !!user,
  });
}

export function useMessages(conversationId: string | undefined) {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!conversationId || !user) return;
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, () => queryClient.invalidateQueries({ queryKey: ['messages', conversationId] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [conversationId, user?.id, queryClient]);

  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: async () => {
      if (!conversationId || !user) return [];
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(*)
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as MessageWithSender[];
    },
    enabled: !!conversationId && !!user,
  });
}

export function useSendMessage() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      conversationId: string;
      body: string;
      attachmentUrl?: string;
      recipientId?: string;
      senderName?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data: message, error: msgError } = await supabase
        .from('messages')
        .insert({
          conversation_id: params.conversationId,
          sender_id: user.id,
          body: params.body,
          attachment_url: params.attachmentUrl ?? null,
        })
        .select()
        .single();
      if (msgError) throw msgError;

      await supabase
        .from('conversations')
        .update({
          last_message_id: message.id,
          last_message_at: new Date().toISOString(),
        })
        .eq('id', params.conversationId);

      // Notify the recipient
      if (params.recipientId) {
        const senderName = params.senderName ?? 'Someone';
        await sendPushNotification({
          userId:   params.recipientId,
          title:    `New message from ${senderName}`,
          body:     params.body.length > 80 ? params.body.slice(0, 77) + '...' : params.body,
          type:     'new_message',
          category: 'messages',
          priority: 'high',
          data:     { conversation_id: params.conversationId },
        });
      }

      return message;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', variables.conversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useMarkMessagesRead() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: { conversationId: string; isA: boolean }) => {
      if (!user) return;
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', params.conversationId)
        .neq('sender_id', user.id);

      if (params.isA) {
        await supabase
          .from('conversations')
          .update({ unread_count_a: 0 })
          .eq('id', params.conversationId);
      } else {
        await supabase
          .from('conversations')
          .update({ unread_count_b: 0 })
          .eq('id', params.conversationId);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useStartConversation() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (otherUserId: string): Promise<string> => {
      if (!user) throw new Error('Not authenticated');

      const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .or(`and(participant_a_id.eq.${user.id},participant_b_id.eq.${otherUserId}),and(participant_a_id.eq.${otherUserId},participant_b_id.eq.${user.id})`)
        .maybeSingle();

      if (existing) return existing.id;

      const { data, error } = await supabase
        .from('conversations')
        .insert({
          participant_a_id: user.id,
          participant_b_id: otherUserId,
        })
        .select()
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', conversationId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

// ---- Notifications (Enhanced) ----

export function useNotifications(category?: string) {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
        queryClient.invalidateQueries({ queryKey: ['unread-notifications', user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient]);

  return useQuery({
    queryKey: ['notifications', user?.id, category],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (category && category !== 'all') {
        query = query.eq('category', category);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as NotificationWithCategory[];
    },
    enabled: !!user,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useClearAllNotifications() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) return;
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useUnreadNotificationCount() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['unread-notifications', user?.id],
    queryFn: async () => {
      if (!user) return 0;
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      if (error) throw error;
      return count ?? 0;
    },
    enabled: !!user,
  });
}

// ---- Recommendations ----

export function useRecommendedJobs(limit = 5) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['recommended-jobs', user?.id, limit],
    queryFn: async () => {
      const { data: jobs, error } = await supabase
        .from('jobs')
        .select(`
          *,
          company:companies(*)
        `)
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const allJobs = (jobs ?? []) as unknown as Array<Job & { company: import('@/src/types').Company | null }>;
      if (!profile) return allJobs.slice(0, limit);

      const scored = allJobs.map((job) => ({
        job,
        match: calculateJobMatchScore(job, profile),
      }));

      scored.sort((a, b) => b.match.score - a.match.score);
      return scored.slice(0, limit).map((s) => s.job);
    },
    enabled: true,
  });
}

export function useRecommendedServices(limit = 6) {
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['recommended-services', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_available', true)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;

      const allServices = (data ?? []) as unknown as Array<Service & { provider: Profile | null }>;
      if (!profile) return allServices.slice(0, limit);

      const scored = allServices.map((service) => ({
        service,
        match: calculateServiceMatchScore(service, profile),
      }));

      scored.sort((a, b) => b.match.score - a.match.score);
      return scored.slice(0, limit).map((s) => s.service);
    },
  });
}

// ---- Recently Viewed ----

export function useRecentlyViewedServices() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['recently-viewed-services', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          target_id,
          service:services(*, provider:profiles!services_provider_id_fkey(*))
        `)
        .eq('user_id', user.id)
        .eq('target_type', 'service')
        .order('created_at', { ascending: false })
        .limit(10);
      if (error) throw error;
      return ((data ?? []) as unknown as Array<{ service: Service | Service[] }>)
        .map((item) => Array.isArray(item.service) ? item.service[0] : item.service)
        .filter(Boolean) as Service[];
    },
    enabled: !!user,
  });
}
