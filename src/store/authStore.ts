import { create } from 'zustand';
import { supabase } from '@/src/lib/supabase';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile, UserRole, AdminRole } from '@/src/types';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  isGuest: boolean;
  initialize: () => Promise<() => void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (params: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role: UserRole;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
  exitGuest: () => void;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

const ALLOWED_SIGNUP_ROLES: UserRole[] = ['job_seeker', 'employer', 'customer', 'professional'];

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  isLoading: false,
  isInitialized: false,
  error: null,
  isGuest: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      set({ session, user: session?.user ?? null, isInitialized: true });

      // Fetch profile immediately on cold start if session exists
      if (session?.user) {
        await fetchProfile(session.user.id, set);
      }

      const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
        (async () => {
          set({ session: newSession, user: newSession?.user ?? null });
          if (newSession?.user) {
            await fetchProfile(newSession.user.id, set);
          } else {
            set({ profile: null });
          }
        })();
      });

      return () => {
        data.subscription.unsubscribe();
      };
    } catch {
      set({ isInitialized: true });
      return () => {};
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
    // Eagerly fetch profile so role-based routing works immediately
    if (data.user) {
      await fetchProfile(data.user.id, set);
    }
    set({ isLoading: false });
  },

  signUp: async ({ email, password, firstName, lastName, phone, role }) => {
    // Security: prevent self-assignment of admin role
    if (!ALLOWED_SIGNUP_ROLES.includes(role)) {
      set({ error: 'Invalid role selection', isLoading: false });
      throw new Error('Invalid role selection');
    }
    set({ isLoading: true, error: null });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: `${firstName} ${lastName}`,
          first_name: firstName,
          last_name: lastName,
          phone: phone ?? '',
          role,
        },
      },
    });
    if (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
    // Store user immediately so verify-email screen has the email
    if (data.user) {
      set({ user: data.user, session: data.session });
    }
    set({ isLoading: false });
  },

  signOut: async () => {
    set({ isLoading: true });
    await supabase.auth.signOut();
    set({ session: null, user: null, profile: null, isLoading: false, isGuest: false });
  },

  continueAsGuest: () => {
    set({ isGuest: true });
  },

  exitGuest: () => {
    set({ isGuest: false });
  },

  resetPassword: async (email) => {
    set({ isLoading: true, error: null });
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
    set({ isLoading: false });
  },

  updatePassword: async (password) => {
    set({ isLoading: true, error: null });
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
    set({ isLoading: false });
  },

  resendVerification: async (email) => {
    set({ isLoading: true, error: null });
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });
    if (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
    set({ isLoading: false });
  },

  refreshProfile: async () => {
    const userId = useAuthStore.getState().user?.id;
    if (!userId) return;
    await fetchProfile(userId, set);
  },

  clearError: () => set({ error: null }),
}));

// Admin helper selectors
export function useIsAdmin(): boolean {
  return useAuthStore((s) => s.profile?.admin_role !== null && s.profile?.admin_role !== undefined);
}

export function useIsSuperAdmin(): boolean {
  return useAuthStore((s) => s.profile?.admin_role === 'super_admin');
}

export function getAdminRole(): AdminRole | null {
  return useAuthStore.getState().profile?.admin_role ?? null;
}

async function fetchProfile(
  userId: string,
  set: (partial: Partial<AuthState>) => void,
) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (!error && data) {
    set({ profile: data as Profile });
  }
}


