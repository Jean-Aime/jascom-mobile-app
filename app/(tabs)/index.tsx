import { View, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { JobCard } from '@/src/components/cards/JobCard';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { ProfessionalCard } from '@/src/components/cards/ProfessionalCard';
import { RatingStars } from '@/src/components/ui/RatingStars';
import {
  Search,
  MapPin,
  Briefcase,
  Wrench,
  TrendingUp,
  Star,
  ArrowRight,
  Sparkles,
  Zap,
  Calendar,
  Building2,
} from 'lucide-react-native';
import { mockJobs, mockServices, mockProfiles, mockCompanies, getCompanyById, getProfileById } from '@/src/data/mockData';
import { useAuthStore } from '@/src/store/authStore';
import { useRecommendedJobs, useRecommendedServices } from '@/src/hooks/useSmartPlatform';
import { MatchScoreBadge } from '@/src/components/ui/MatchScoreBadge';
import { calculateJobMatchScore, calculateServiceMatchScore } from '@/src/hooks/useSmartPlatform';

const categories = [
  { icon: Wrench, label: 'Plumbing', color: '#2563EB', bg: '#EFF6FF', route: '/(tabs)/services' as const },
  { icon: Zap, label: 'Electrical', color: '#F59E0B', bg: '#FFFBEB', route: '/(tabs)/services' as const },
  { icon: Briefcase, label: 'Jobs', color: '#14B8A6', bg: '#F0FDFA', route: '/(tabs)/jobs' as const },
  { icon: TrendingUp, label: 'Finance', color: '#22C55E', bg: '#F0FDF4', route: '/(tabs)/jobs' as const },
  { icon: Building2, label: 'Cleaning', color: '#8B5CF6', bg: '#F5F3FF', route: '/(tabs)/services' as const },
  { icon: Star, label: 'Top Rated', color: '#EF4444', bg: '#FEF2F2', route: '/(tabs)/services' as const },
];

export default function HomeScreen() {
  const profile = useAuthStore((s) => s.profile);
  const isGuest = useAuthStore((s) => s.isGuest);
  const avatarName = isGuest ? 'Guest' : (profile?.full_name || profile?.first_name || 'User');
  const { data: recommendedJobs } = useRecommendedJobs(5);
  const { data: recommendedServices } = useRecommendedServices(6);

  const displayJobs = (recommendedJobs ?? mockJobs.slice(0, 5)) as typeof mockJobs;
  const displayServices = (recommendedServices ?? mockServices) as typeof mockServices;

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="JACOM" subtitle="Connect. Work. Thrive." showAvatar avatarName={avatarName} />

      {isGuest ? (
        <View className="mx-5 mb-3 flex-row items-center justify-between rounded-xl bg-primary-50 border border-primary-200 px-4 py-3">
          <View className="flex-row items-center flex-1">
            <Sparkles size={16} color="#2563EB" strokeWidth={2} />
            <Text variant="caption" weight="medium" className="text-primary-700 ml-2 flex-1">Browsing as guest. Sign in to apply and book.</Text>
          </View>
          <Pressable onPress={() => { useAuthStore.getState().exitGuest(); router.replace('/sign-in'); }}>
            <Text variant="label" weight="semiBold" className="text-primary-600">Sign In</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Search bar */}
        <View className="px-5 mb-5">
          <Pressable onPress={() => router.push('/search')} className="flex-row items-center bg-white rounded-xl border border-neutral-200 px-4 py-3.5">
            <Search size={20} color="#94A3B8" strokeWidth={2} />
            <Text variant="body" className="text-neutral-400 ml-3">
              Search jobs, services, professionals...
            </Text>
          </Pressable>
        </View>

        {/* Hero card */}
        <View className="px-5 mb-6">
          <Card className="bg-primary-600">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text variant="overline" className="text-primary-100 mb-2">WELCOME BACK</Text>
                <Text variant="h3" weight="bold" className="text-white">Find your next{'\n'}opportunity</Text>
                <Text variant="body" className="text-primary-100 mt-2">Discover jobs and services near you</Text>
              </View>
              <View className="bg-primary-500 rounded-2xl p-4">
                <Sparkles size={32} color="#fff" strokeWidth={1.5} />
              </View>
            </View>
          </Card>
        </View>

        {/* Categories */}
        <View className="px-5 mb-6">
          <Text variant="h4" weight="bold" className="text-neutral-900 mb-3">Popular Categories</Text>
          <View className="flex-row flex-wrap gap-3">
            {categories.map((cat) => (
              <Pressable key={cat.label} className="items-center" style={{ width: 72 }} onPress={() => router.push(cat.route)} accessibilityRole="button" accessibilityLabel={`${cat.label} category`}>
                <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: cat.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                  <cat.icon size={26} color={cat.color} strokeWidth={2} />
                </View>
                <Text variant="caption" className="text-neutral-700 text-center" numberOfLines={1}>{cat.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Recommended Jobs */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between px-5 mb-3">
            <View className="flex-row items-center">
              <Text variant="h4" weight="bold" className="text-neutral-900">Recommended Jobs</Text>
              {!isGuest && profile ? <View className="ml-2"><MatchScoreBadge match={displayJobs[0] ? calculateJobMatchScore(displayJobs[0], profile) : null} size="sm" /></View> : null}
            </View>
            <Pressable className="flex-row items-center" onPress={() => router.push('/(tabs)/jobs')}>
              <Text variant="label" className="text-primary-600 mr-1">See all</Text>
              <ArrowRight size={14} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {displayJobs.slice(0, 5).map((job) => (
              <JobCard key={job.id} job={job} company={getCompanyById(job.company_id)} variant="horizontal" onPress={() => router.push(`/job/${job.id}`)} />
            ))}
          </ScrollView>
        </View>

        {/* Featured Professionals */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between px-5 mb-3">
            <Text variant="h4" weight="bold" className="text-neutral-900">Featured Professionals</Text>
            <Pressable className="flex-row items-center" onPress={() => router.push('/search')}>
              <Text variant="label" className="text-primary-600 mr-1">See all</Text>
              <ArrowRight size={14} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {mockProfiles.filter((p) => p.role === 'professional').map((profile) => (
              <ProfessionalCard key={profile.id} profile={profile} variant="horizontal" onPress={() => router.push(`/profile/${profile.id}`)} />
            ))}
          </ScrollView>
        </View>

        {/* Recommended Services */}
        <View className="mb-6">
          <View className="flex-row items-center justify-between px-5 mb-3">
            <Text variant="h4" weight="bold" className="text-neutral-900">Recommended Services</Text>
            <Pressable className="flex-row items-center" onPress={() => router.push('/(tabs)/services')}>
              <Text variant="label" className="text-primary-600 mr-1">See all</Text>
              <ArrowRight size={14} color="#2563EB" strokeWidth={2} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {displayServices.slice(0, 6).map((service) => (
              <ServiceCard key={service.id} service={service} provider={getProfileById(service.provider_id)} variant="horizontal" onPress={() => router.push(`/service/${service.id}`)} />
            ))}
          </ScrollView>
        </View>

        {/* Latest Opportunities */}
        <View className="px-5 mb-6">
          <Text variant="h4" weight="bold" className="text-neutral-900 mb-3">Latest Opportunities</Text>
          {displayJobs.map((job) => (
            <JobCard key={job.id} job={job} company={getCompanyById(job.company_id)} onPress={() => router.push(`/job/${job.id}`)} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
