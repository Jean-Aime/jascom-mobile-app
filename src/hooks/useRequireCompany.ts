import { useEffect } from 'react';
import { router } from 'expo-router';
import { useMyCompany } from '@/src/hooks/useEmployer';

/**
 * Redirects to /company-setup if the employer has no company profile yet.
 * Use at the top of any employer screen that requires a company to exist.
 *
 * Returns { company, isLoading } so the screen can show a loading state
 * and access the company object without a second hook call.
 */
export function useRequireCompany() {
  const { data: company, isLoading } = useMyCompany();

  useEffect(() => {
    if (!isLoading && !company) {
      router.replace('/company-setup');
    }
  }, [isLoading, company]);

  return { company: company ?? null, isLoading };
}
