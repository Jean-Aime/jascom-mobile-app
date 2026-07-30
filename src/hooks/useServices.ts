import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import { sendPushNotification } from '@/src/hooks/useSendPushNotification';
import type {
  Service, ServiceWithProvider, Booking, BookingWithRelations,
  Review, ReviewWithAuthor, Profile, AvailabilitySlot,
  ProfessionalDashboardStats, CustomerDashboardStats,
} from '@/src/types';

// ---- Services: Search & Filter ----

export function useServices(filters?: {
  search?: string;
  category?: string;
  minRating?: number;
  maxPrice?: number;
  isAvailable?: boolean;
  sortBy?: 'rating' | 'price_low' | 'price_high' | 'recent';
}) {
  return useQuery({
    queryKey: ['services', filters],
    queryFn: async () => {
      let query = supabase
        .from('services')
        .select('*')
        .order('created_at', { ascending: false });

      if (filters?.search) {
        query = query.or(`title.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }
      if (filters?.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }
      if (filters?.isAvailable) {
        query = query.eq('is_available', true);
      }
      if (filters?.maxPrice) {
        query = query.lte('price', filters.maxPrice);
      }
      if (filters?.minRating) {
        query = query.gte('rating', filters.minRating);
      }

      const { data, error } = await query;
      if (error) throw error;

      let results = (data ?? []) as unknown as ServiceWithProvider[];

      if (filters?.sortBy === 'rating') {
        results = [...results].sort((a, b) => b.rating - a.rating);
      } else if (filters?.sortBy === 'price_low') {
        results = [...results].sort((a, b) => a.price - b.price);
      } else if (filters?.sortBy === 'price_high') {
        results = [...results].sort((a, b) => b.price - a.price);
      }

      return results;
    },
  });
}

export function useServiceById(id: string) {
  return useQuery({
    queryKey: ['service', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as ServiceWithProvider | null;
    },
    enabled: !!id,
  });
}

// ---- Professional's own services ----

export function useMyServices() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['my-services', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('provider_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Service[];
    },
    enabled: !!user,
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      const { data, error } = await supabase
        .from('services')
        .insert(params)
        .select()
        .single();
      if (error) throw error;
      return data as Service;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-services'] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown> & { id: string }) => {
      const { id, ...rest } = params;
      const { data, error } = await supabase
        .from('services')
        .update(rest)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Service;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-services'] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('services').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-services'] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useDuplicateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (serviceId: string) => {
      const { data: service, error: fetchError } = await supabase
        .from('services')
        .select('*')
        .eq('id', serviceId)
        .single();
      if (fetchError) throw fetchError;
      const { id, created_at, updated_at, rating, review_count, booking_count, ...rest } = service as Service;
      const { data, error } = await supabase
        .from('services')
        .insert({
          ...rest,
          title: `${rest.title} (Copy)`,
          is_available: true,
          rating: 0,
          review_count: 0,
          booking_count: 0,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Service;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-services'] });
    },
  });
}

// ---- Bookings ----

export function useMyBookings(role: 'customer' | 'provider') {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['my-bookings', user?.id, role],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('bookings')
        .select(`
          *,
          service:services(*),
          provider:profiles!bookings_provider_id_fkey(*),
          customer:profiles!bookings_customer_id_fkey(*)
        `)
        .order('created_at', { ascending: false });

      if (role === 'customer') {
        query = query.eq('customer_id', user.id);
      } else {
        query = query.eq('provider_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as unknown as BookingWithRelations[];
    },
    enabled: !!user,
  });
}

export function useCreateBooking() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      serviceId: string;
      providerId: string;
      scheduledAt?: string;
      location?: string;
      notes?: string;
      totalPrice?: number;
      serviceTitle?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          service_id:   params.serviceId,
          customer_id:  user.id,
          provider_id:  params.providerId,
          scheduled_at: params.scheduledAt ?? null,
          location:     params.location ?? null,
          notes:        params.notes ?? null,
          total_price:  params.totalPrice ?? null,
        })
        .select()
        .single();
      if (error) throw error;

      // Notify the provider
      await sendPushNotification({
        userId:   params.providerId,
        title:    'New Booking Request 📅',
        body:     `You have a new booking request for ${params.serviceTitle ?? 'your service'}.`,
        type:     'booking_request',
        category: 'bookings',
        priority: 'high',
        data:     { booking_id: (data as Booking).id },
      });

      return data as Booking;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });
}

export function useUpdateBookingStatus() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      bookingId: string;
      status: string;
      customerId?: string;
      providerId?: string;
      serviceTitle?: string;
    }) => {
      const { error } = await supabase
        .from('bookings')
        .update({ status: params.status })
        .eq('id', params.bookingId);
      if (error) throw error;

      // Notify the other party
      const statusMessages: Record<string, { title: string; body: string; notifyCustomer: boolean }> = {
        accepted:    { title: 'Booking Accepted ✅', body: `Your booking for ${params.serviceTitle ?? 'a service'} has been accepted.`, notifyCustomer: true },
        declined:    { title: 'Booking Declined', body: `Your booking for ${params.serviceTitle ?? 'a service'} was declined.`, notifyCustomer: true },
        in_progress: { title: 'Service Started 🔧', body: `Your service ${params.serviceTitle ?? ''} has started.`, notifyCustomer: true },
        completed:   { title: 'Service Completed 🎉', body: `Your booking for ${params.serviceTitle ?? 'a service'} is complete. Please leave a review!`, notifyCustomer: true },
        cancelled:   { title: 'Booking Cancelled', body: `A booking for ${params.serviceTitle ?? 'a service'} was cancelled.`, notifyCustomer: false },
      };
      const msg = statusMessages[params.status];
      if (msg) {
        const targetId = msg.notifyCustomer ? params.customerId : params.providerId;
        if (targetId) {
          await sendPushNotification({
            userId:   targetId,
            title:    msg.title,
            body:     msg.body,
            type:     'booking_status',
            category: 'bookings',
            priority: 'high',
            data:     { booking_id: params.bookingId, status: params.status },
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });
}

// ---- Reviews ----

export function useReviewsForTarget(targetType: string, targetId: string) {
  return useQuery({
    queryKey: ['reviews', targetType, targetId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          author:profiles!reviews_author_id_fkey(*)
        `)
        .eq('target_type', targetType)
        .eq('target_id', targetId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ReviewWithAuthor[];
    },
    enabled: !!targetId,
  });
}

export function useCreateReview() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      targetType: string;
      targetId: string;
      rating: number;
      comment?: string;
    }) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('reviews')
        .insert({
          author_id: user.id,
          target_type: params.targetType,
          target_id: params.targetId,
          rating: params.rating,
          comment: params.comment ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Review;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', variables.targetType, variables.targetId] });
    },
  });
}

// ---- Favorites (bookmarks for services/providers) ----

export function useBookmarkedServices() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['bookmarked-services', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          target_id,
          service:services(*)
        `)
        .eq('user_id', user.id)
        .eq('target_type', 'service');
      if (error) throw error;
      return ((data ?? []) as unknown as Array<{ service: ServiceWithProvider | ServiceWithProvider[] }>)
        .map((item) => Array.isArray(item.service) ? item.service[0] : item.service)
        .filter(Boolean) as ServiceWithProvider[];
    },
    enabled: !!user,
  });
}

export function useBookmarkedProviders() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['bookmarked-providers', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('bookmarks')
        .select(`
          target_id,
          profile:profiles!bookmarks_target_id_fkey(*)
        `)
        .eq('user_id', user.id)
        .eq('target_type', 'user');
      if (error) throw error;
      return ((data ?? []) as unknown as Array<{ profile: Profile | Profile[] | null }>)
        .map((item) => Array.isArray(item.profile) ? item.profile[0] : item.profile)
        .filter(Boolean) as Profile[];
    },
    enabled: !!user,
  });
}

// ---- Availability ----

export function useAvailability(professionalId?: string) {
  return useQuery({
    queryKey: ['availability', professionalId],
    queryFn: async () => {
      if (!professionalId) return [];
      const { data, error } = await supabase
        .from('professional_availability')
        .select('*')
        .eq('professional_id', professionalId)
        .order('day_of_week', { ascending: true });
      if (error) throw error;
      return (data ?? []) as AvailabilitySlot[];
    },
    enabled: !!professionalId,
  });
}

export function useSaveAvailability() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      slots: Array<{ day_of_week: number; start_time: string; end_time: string; is_available: boolean }>;
    }) => {
      if (!user) throw new Error('Not authenticated');
      // Delete existing and re-insert
      await supabase.from('professional_availability').delete().eq('professional_id', user.id);
      if (params.slots.length > 0) {
        const rows = params.slots.map((s) => ({
          professional_id: user.id,
          day_of_week: s.day_of_week,
          start_time: s.start_time,
          end_time: s.end_time,
          is_available: s.is_available,
        }));
        const { error } = await supabase.from('professional_availability').insert(rows);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

// ---- Professional Profile ----

export function useUpdateProfessionalProfile() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: Record<string, unknown>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('profiles')
        .update(params)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      return data as Profile;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

export function useProfessionalProfile(id?: string) {
  return useQuery({
    queryKey: ['professional-profile', id],
    queryFn: async () => {
      if (!id) return null;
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

// ---- Professional Dashboard ----

export function useProfessionalDashboard() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  return useQuery({
    queryKey: ['professional-dashboard', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data: services } = await supabase
        .from('services')
        .select('id, is_available')
        .eq('provider_id', user.id);
      const serviceList = (services ?? []) as Pick<Service, 'id' | 'is_available'>[];
      const activeServices = serviceList.filter((s) => s.is_available).length;

      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, status, scheduled_at')
        .eq('provider_id', user.id)
        .order('created_at', { ascending: false });
      const bookingList = (bookings ?? []) as Pick<Booking, 'id' | 'status' | 'scheduled_at'>[];
      const activeBookings = bookingList.filter((b) => b.status === 'pending' || b.status === 'accepted' || b.status === 'in_progress').length;
      const bookingRequests = bookingList.filter((b) => b.status === 'pending').length;
      const completedJobs = bookingList.filter((b) => b.status === 'completed').length;

      const today = new Date().toISOString().split('T')[0];
      const todaysSchedule = bookingList.filter((b) => {
        if (!b.scheduled_at) return false;
        return b.scheduled_at.startsWith(today) && (b.status === 'accepted' || b.status === 'in_progress');
      }).length;

      const stats: ProfessionalDashboardStats = {
        activeBookings,
        todaysSchedule,
        activeServices,
        rating: profile?.rating ?? 0,
        reviewCount: profile?.review_count ?? 0,
        profileCompletion: profile?.profile_completion ?? 0,
        bookingRequests,
        completedJobs,
      };

      return stats;
    },
    enabled: !!user,
  });
}

// ---- Customer Dashboard ----

export function useCustomerDashboard() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['customer-dashboard', user?.id],
    queryFn: async () => {
      if (!user) return null;

      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, status')
        .eq('customer_id', user.id);
      const bookingList = (bookings ?? []) as Pick<Booking, 'id' | 'status'>[];
      const activeBookings = bookingList.filter((b) => b.status === 'pending' || b.status === 'accepted' || b.status === 'in_progress').length;
      const completedBookings = bookingList.filter((b) => b.status === 'completed').length;

      const { data: favProviders } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('target_type', 'user');
      const favoriteProviders = (favProviders ?? []).length;

      const { data: favServices } = await supabase
        .from('bookmarks')
        .select('id')
        .eq('user_id', user.id)
        .eq('target_type', 'service');
      const savedServices = (favServices ?? []).length;

      const stats: CustomerDashboardStats = {
        activeBookings,
        completedBookings,
        favoriteProviders,
        savedServices,
      };

      return stats;
    },
    enabled: !!user,
  });
}

// ---- Nearby / Featured Professionals ----

export function useNearbyProfessionals(limit = 10) {
  return useQuery({
    queryKey: ['nearby-professionals', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['professional'])
        .order('rating', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });
}

export function useFeaturedServices(limit = 6) {
  return useQuery({
    queryKey: ['featured-services', limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_available', true)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as unknown as ServiceWithProvider[];
    },
  });
}
