import { View, ScrollView, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Header } from '@/src/components/layout/Header';
import { useAuthStore } from '@/src/store/authStore';
import { useMyApplications, useBookmarkedJobs } from '@/src/hooks/useJobSeeker';
import { useMyCompany, useEmployerDashboard } from '@/src/hooks/useEmployer';
import { useProfessionalDashboard, useCustomerDashboard, useBookmarkedProviders, useBookmarkedServices } from '@/src/hooks/useServices';
import {
  Briefcase, Award, Settings, ChevronRight, ShieldCheck,
  FileText, Heart, LogOut, Calendar, Bell, Activity,
  UserPlus, Building2, LayoutDashboard, Users, Star,
  Wrench, ShieldAlert,
} from 'lucide-react-native';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const { data: applications } = useMyApplications();
  const { data: savedJobs } = useBookmarkedJobs();
  const { data: company } = useMyCompany();
  const { data: dashboardStats } = useEmployerDashboard();

  const isEmployer = profile?.role === 'employer';
  const isProfessional = profile?.role === 'professional';
  const isCustomer = profile?.role === 'customer';
  const appliedCount = applications?.length ?? 0;
  const savedCount = savedJobs?.length ?? 0;
  const completion = isEmployer ? (company?.profile_completion ?? 0) : (profile?.profile_completion ?? 0);

  const { data: proDashboardStats } = useProfessionalDashboard();
  const { data: customerDashboardStats } = useCustomerDashboard();
  const { data: favProviders } = useBookmarkedProviders();
  const { data: favServices } = useBookmarkedServices();

  const jobSeekerMenu = [
    { icon: Briefcase, label: 'My Applications', color: '#2563EB', route: '/applications' as const },
    { icon: Heart, label: 'Saved Jobs', color: '#F59E0B', route: '/bookmarks' as const },
    { icon: Activity, label: 'Activity', color: '#14B8A6', route: '/activity' as const },
    { icon: Calendar, label: 'My Bookings', color: '#14B8A6', route: '/bookings' as const },
    { icon: FileText, label: 'Documents', color: '#22C55E', route: '/profile-setup' as const },
    { icon: Award, label: 'Certificates', color: '#2563EB', route: '/profile-setup' as const },
    { icon: ShieldCheck, label: 'Verification', color: '#14B8A6', route: '/verification' as const },
    { icon: Bell, label: 'Notifications', color: '#EF4444', route: '/notifications' as const },
    { icon: Settings, label: 'Settings', color: '#64748B', route: '/settings' as const },
  ];

  const employerMenu = [
    { icon: LayoutDashboard, label: 'Dashboard', color: '#2563EB', route: '/employer/dashboard' as const },
    { icon: Briefcase, label: 'My Jobs', color: '#14B8A6', route: '/employer/jobs' as const },
    { icon: Users, label: 'Applicants', color: '#F59E0B', route: '/employer/applicants' as const },
    { icon: Star, label: 'Saved Candidates', color: '#22C55E', route: '/employer/candidates' as const },
    { icon: Building2, label: 'Company Profile', color: '#2563EB', route: '/company-setup' as const },
    { icon: ShieldCheck, label: 'Verification', color: '#14B8A6', route: '/company-verification' as const },
    { icon: Bell, label: 'Notifications', color: '#EF4444', route: '/notifications' as const },
    { icon: Settings, label: 'Settings', color: '#64748B', route: '/settings' as const },
  ];

  const professionalMenu = [
    { icon: LayoutDashboard, label: 'Dashboard', color: '#2563EB', route: '/professional/dashboard' as const },
    { icon: Wrench, label: 'My Services', color: '#14B8A6', route: '/professional/services' as const },
    { icon: Calendar, label: 'Bookings', color: '#F59E0B', route: '/bookings' as const },
    { icon: UserPlus, label: 'Professional Profile', color: '#22C55E', route: '/professional-setup' as const },
    { icon: ShieldCheck, label: 'Verification', color: '#14B8A6', route: '/verification' as const },
    { icon: Bell, label: 'Notifications', color: '#EF4444', route: '/notifications' as const },
    { icon: Settings, label: 'Settings', color: '#64748B', route: '/settings' as const },
  ];

  const customerMenu = [
    { icon: Calendar, label: 'My Bookings', color: '#2563EB', route: '/bookings' as const },
    { icon: Heart, label: 'Saved Services', color: '#F59E0B', route: '/bookmarks' as const },
    { icon: Star, label: 'Favorite Providers', color: '#14B8A6', route: '/bookmarks' as const },
    { icon: UserPlus, label: 'My Profile', color: '#22C55E', route: '/profile-setup' as const },
    { icon: Bell, label: 'Notifications', color: '#EF4444', route: '/notifications' as const },
    { icon: Settings, label: 'Settings', color: '#64748B', route: '/settings' as const },
  ];

  const menuItems = isEmployer ? employerMenu : isProfessional ? professionalMenu : isCustomer ? customerMenu : jobSeekerMenu;
  const profileSetupRoute = isEmployer ? '/company-setup' : isProfessional ? '/professional-setup' : '/profile-setup';

  const displayName = profile?.full_name || profile?.first_name || user?.email?.split('@')[0] || 'Guest User';

  if (isGuest) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Profile" subtitle="Manage your account" showActions={false} />
        <View className="flex-1 items-center justify-center px-5">
          <Avatar name="Guest" size={80} />
          <Text variant="h3" weight="bold" className="text-neutral-900 mt-4">Guest Mode</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">You're browsing as a guest. Sign in to apply for jobs, save bookmarks, and manage your profile.</Text>
          <View className="mt-6 w-full">
            <Button variant="primary" size="lg" className="w-full" onPress={() => { exitGuest(); router.replace('/sign-in'); }}>
              <Text variant="label" weight="semiBold" className="text-white">Sign In</Text>
            </Button>
            <Button variant="outline" size="lg" className="w-full mt-3" onPress={() => { exitGuest(); router.replace('/sign-up'); }}>
              <Text variant="label" weight="medium" className="text-primary-600">Create Account</Text>
            </Button>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Profile" subtitle="Manage your account" showActions />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Profile header card */}
        <View className="px-5 mb-5">
          <Card>
            <View className="items-center mb-4">
              <Avatar name={displayName} uri={profile?.avatar_url} size={80} />
              <Text variant="h3" weight="bold" className="text-neutral-900 mt-3">{displayName}</Text>
              {profile?.professional_title ? (
                <Text variant="caption" className="text-neutral-500 mt-1">{profile.professional_title}</Text>
              ) : null}
              <Text variant="caption" className="text-neutral-400 mt-0.5">{user?.email ?? 'Not signed in'}</Text>
              <View className="mt-2">
                <Badge variant="primary">{profile?.role ? profile.role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'User'}</Badge>
              </View>
            </View>

            {/* Stats row */}
            <View className="flex-row justify-around border-t border-neutral-100 pt-4">
              {isEmployer ? (
                <>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{dashboardStats?.activeJobs ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Active Jobs</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{dashboardStats?.totalApplicants ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Applicants</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{dashboardStats?.hiresMade ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Hires</Text>
                  </View>
                </>
              ) : isProfessional ? (
                <>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{proDashboardStats?.activeBookings ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Bookings</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{proDashboardStats?.activeServices ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Services</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{proDashboardStats?.completedJobs ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Completed</Text>
                  </View>
                </>
              ) : isCustomer ? (
                <>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{customerDashboardStats?.activeBookings ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Active</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{customerDashboardStats?.completedBookings ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Completed</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{customerDashboardStats?.favoriteProviders ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Favorites</Text>
                  </View>
                </>
              ) : (
                <>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{appliedCount}</Text>
                    <Text variant="caption" className="text-neutral-500">Applied</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{savedCount}</Text>
                    <Text variant="caption" className="text-neutral-500">Saved</Text>
                  </View>
                  <View className="items-center">
                    <Text variant="h4" weight="bold" className="text-neutral-900">{profile?.review_count ?? 0}</Text>
                    <Text variant="caption" className="text-neutral-500">Reviews</Text>
                  </View>
                </>
              )}
            </View>
          </Card>
        </View>

        {/* Profile completion */}
        <View className="px-5 mb-5">
          <Pressable onPress={() => router.push(profileSetupRoute)}>
            <Card className="bg-secondary-50 border border-secondary-200">
              <View className="flex-row items-center justify-between mb-2">
                <Text variant="label" weight="medium" className="text-secondary-900">{isEmployer ? 'Company Completion' : 'Profile Completion'}</Text>
                <Text variant="label" weight="bold" className="text-secondary-700">{completion}%</Text>
              </View>
              <View className="h-2 bg-secondary-200 rounded-full overflow-hidden">
                <View className="h-full bg-secondary-500 rounded-full" style={{ width: `${completion}%` }} />
              </View>
              <View className="flex-row items-center justify-between mt-2">
                <Text variant="caption" className="text-secondary-700 flex-1">
                  {completion < 100 ? (isEmployer ? 'Complete your company profile to attract more candidates' : 'Complete your profile to improve visibility') : (isEmployer ? 'Your company profile is complete!' : 'Your profile is complete!')}
                </Text>
                {completion < 100 ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text variant="label" className="text-secondary-700 mr-1">Edit</Text>
                    <ChevronRight size={14} color="#0F766E" strokeWidth={2} />
                  </View>
                ) : null}
              </View>
            </Card>
          </Pressable>
        </View>

        {/* Complete profile CTA */}
        {completion < 50 ? (
          <View className="px-5 mb-5">
            <Button variant="primary" onPress={() => router.push(profileSetupRoute)}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <UserPlus size={18} color="#fff" strokeWidth={2} />
                <Text variant="label" weight="medium" className="text-white ml-2">{isEmployer ? 'Complete Company Profile' : 'Complete Your Profile'}</Text>
              </View>
            </Button>
          </View>
        ) : null}

        {/* Menu items */}
        <View className="px-5 mb-5">
          <Card padded={false}>
            {menuItems.map((item, index) => (
              <Pressable
                key={item.label}
                onPress={() => router.push(item.route)}
                className={[
                  'flex-row items-center px-5 py-4',
                  index < menuItems.length - 1 ? 'border-b border-neutral-100' : '',
                ].join(' ')}
              >
                <View className="w-9 h-9 rounded-lg items-center justify-center mr-3" style={{ backgroundColor: item.color + '15' }}>
                  <item.icon size={18} color={item.color} strokeWidth={2} />
                </View>
                <Text variant="body" weight="medium" className="text-neutral-900 flex-1">{item.label}</Text>
                <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
              </Pressable>
            ))}
          </Card>
        </View>

        {/* Admin access */}
        {profile?.admin_role ? (
          <View className="px-5 mb-5">
            <Pressable onPress={() => router.push('/admin')}>
              <Card padded={false} className="overflow-hidden">
                <View className="flex-row items-center px-5 py-4" style={{ backgroundColor: '#2563EB' }}>
                  <View className="w-10 h-10 rounded-xl items-center justify-center mr-3" style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}>
                    <ShieldAlert size={20} color="#fff" strokeWidth={2} />
                  </View>
                  <View className="flex-1">
                    <Text variant="label" weight="bold" className="text-white">Admin Dashboard</Text>
                    <Text variant="caption" className="text-blue-100">Manage platform · {profile.admin_role.replace('_', ' ')}</Text>
                  </View>
                  <ChevronRight size={20} color="#fff" strokeWidth={2} />
                </View>
              </Card>
            </Pressable>
          </View>
        ) : null}

        {/* Sign out */}
        <View className="px-5">
          <Button variant="outline" onPress={signOut} className="border-danger-200">
            <View className="flex-row items-center">
              <LogOut size={18} color="#EF4444" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-danger-500 ml-2">Sign Out</Text>
            </View>
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}
