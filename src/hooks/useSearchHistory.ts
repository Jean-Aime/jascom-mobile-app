import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type { SearchHistoryEntry } from '@/src/types';

const QUERY_KEY = 'search-history';
const MAX_ENTRIES = 50;

export function useSearchHistory(searchType?: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: [QUERY_KEY, user?.id, searchType],
    queryFn: async () => {
      if (!user) return [];
      let query = supabase
        .from('search_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(MAX_ENTRIES);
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
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      query: string;
      searchType: string;
      filters?: Record<string, unknown>;
    }) => {
      if (!user) return;

      // Insert new entry
      const { error: insertError } = await supabase
        .from('search_history')
        .insert({
          user_id: user.id,
          query: params.query,
          search_type: params.searchType,
          filters: params.filters ?? null,
        });
      if (insertError) throw insertError;

      // Enforce 50-entry cap — delete oldest beyond the limit
      const { data: oldest, error: fetchError } = await supabase
        .from('search_history')
        .select('id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(1)
        .range(MAX_ENTRIES, MAX_ENTRIES);
      if (fetchError) throw fetchError;

      if (oldest && oldest.length > 0) {
        await supabase
          .from('search_history')
          .delete()
          .eq('user_id', user.id)
          .lt('created_at', oldest[0].id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useDeleteSearchHistory() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string | 'all') => {
      if (!user) return;
      if (id === 'all') {
        const { error } = await supabase
          .from('search_history')
          .delete()
          .eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('search_history')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}
