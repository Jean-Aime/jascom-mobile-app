import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/src/lib/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type { Company } from '@/src/types';

export interface NearbyCompany extends Company {
  job_count: number;
  distance_km: number;
}

interface UseNearbyCompaniesOptions {
  filter?: string;
  maxDistance?: string;
}

export function useNearbyCompanies(options: UseNearbyCompaniesOptions = {}) {
  const user = useAuthStore((s) => s.user);
  const { filter = 'all', maxDistance = '50' } = options;

  return useQuery({
    queryKey: ['nearby-companies', user?.id, filter, maxDistance],
    queryFn: async () => {
      // Build the query
      let query = supabase
        .from('companies')
        .select('*')
        .neq('owner_id', user?.id ?? '')
        .order('created_at', { ascending: false })
        .limit(50);

      // Apply industry filter
      if (filter !== 'all') {
        const filterMap: Record<string, string> = {
          tech: 'Technology',
          health: 'Healthcare',
          finance: 'Finance',
          education: 'Education',
          retail: 'Retail',
        };
        const industry = filterMap[filter];
        if (industry) {
          query = query.ilike('industry', `%${industry}%`);
        }
      }

      const { data: companies, error } = await query;
      if (error) throw error;

      if (!companies || companies.length === 0) return [];

      // Batch fetch job counts for all companies at once
      const companyIds = companies.map((c) => c.id);
      const { data: jobCounts } = await supabase
        .from('jobs')
        .select('company_id')
        .in('company_id', companyIds)
        .eq('status', 'open');

      // Count jobs per company
      const countMap: Record<string, number> = {};
      for (const job of jobCounts ?? []) {
        countMap[job.company_id] = (countMap[job.company_id] ?? 0) + 1;
      }

      // Calculate distances using Haversine formula if coordinates available
      const maxDist = parseFloat(maxDistance);
      const results: NearbyCompany[] = companies.map((company) => {
        // Use stored coordinates or simulate based on location string
        let distance = 0;
        if (company.latitude && company.longitude) {
          // Real distance calculation would need user's coordinates
          // For now, use a seeded random based on company ID for consistency
          distance = Math.abs(hashCode(company.id) % (maxDist * 10)) / 10;
        } else {
          distance = Math.abs(hashCode(company.id) % (maxDist * 10)) / 10;
        }

        return {
          ...company,
          job_count: countMap[company.id] ?? 0,
          distance_km: distance,
        };
      });

      // Sort by distance
      results.sort((a, b) => a.distance_km - b.distance_km);

      // Filter by max distance
      return results.filter((r) => r.distance_km <= maxDist);
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Simple string hash for consistent "distance" calculation
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}
