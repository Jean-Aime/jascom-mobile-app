import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Linking, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { JobCard } from '@/src/components/cards/JobCard';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft, MapPin, Globe, Users, ShieldCheck,
  Briefcase, Building2, Flag, MoreVertical, Bookmark,
} from 'lucide-react-native';
import { ReportModal } from '@/src/components/feedback/ReportModal';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { useAuthStore } from '@/src/store/authStore';
import { useIsBookmarked, useToggleBookmark, usePublicCompany, usePublicCompanyJobs } from '@/src/hooks/useJobSeeker';

export default function CompanyProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: company, isLoading } = usePublicCompany(id ?? '');
  const { data: companyJobs = [] } = usePublicCompanyJobs(id ?? '');
  const [showReport, setShowReport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const isGuest = useAuthStore((s) => s.isGuest);
  const { data: isBookmarked } = useIsBookmarked(id ?? '', 'company');
  const toggleBookmark = useToggleBookmark();

  const handleBookmark = () => {
    if (isGuest) { setShowGuestModal(true); return; }
    if (!company) return;
    toggleBookmark.mutate({ targetId: company.id, targetType: 'company', isBookmarked: !!isBookmarked });
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorWrap}><ActivityIndicator size="large" color="#2563EB" /></View>
      </SafeAreaView>
    );
  }

  if (!company) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorWrap}>
          <Text variant="h4" weight="bold" className="text-neutral-900">Company not found</Text>
          <Button variant="primary" className="mt-4" onPress={() => router.back()}>Go back</Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => setShowMenu(!showMenu)} hitSlop={8}>
          <MoreVertical size={22} color="#475569" strokeWidth={2} />
        </Pressable>
        <Pressable onPress={handleBookmark} hitSlop={8} style={{ marginLeft: 8 }}>
          <Bookmark size={22} color={isBookmarked ? '#2563EB' : '#475569'} strokeWidth={2} fill={isBookmarked ? '#2563EB' : 'transparent'} />
        </Pressable>
        {showMenu ? (
          <View style={styles.menuDropdown}>
            <Pressable onPress={() => { setShowReport(true); setShowMenu(false); }} style={styles.menuItem}>
              <Flag size={16} color="#EF4444" strokeWidth={2} />
              <Text variant="label" className="text-danger-500 ml-3">Report Company</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Company header */}
        <Card className="mt-4">
          <View style={styles.companyHeader}>
            <Avatar name={company.name} uri={company.logo_url} size={72} />
            <View style={{ flex: 1, marginLeft: 16 }}>
              <View style={styles.nameRow}>
                <Text variant="h3" weight="bold" className="text-neutral-900">{company.name}</Text>
                {company.verification_status === 'verified' ? <Badge variant="primary"><ShieldCheck size={11} color="#1D4ED8" strokeWidth={2.5} /> Verified</Badge> : null}
              </View>
              <Text variant="caption" className="text-neutral-500 mt-1">{company.industry}</Text>
              {company.location ? (
                <View style={styles.locationRow}>
                  <MapPin size={13} color="#94A3B8" strokeWidth={2} />
                  <Text variant="caption" className="text-neutral-500 ml-1">{company.location}</Text>
                </View>
              ) : null}
            </View>
          </View>
          {company.description ? (
            <Text variant="body" className="text-neutral-600 mt-4 leading-6">{company.description}</Text>
          ) : null}
        </Card>

        {/* Stats */}
        <Card className="mt-4 flex-row justify-around">
          <View style={styles.statItem}>
            <Users size={20} color="#2563EB" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{company.employee_count ?? '-'}</Text>
            <Text variant="caption" className="text-neutral-500">Employees</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Briefcase size={20} color="#14B8A6" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{companyJobs.length}</Text>
            <Text variant="caption" className="text-neutral-500">Open Jobs</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Building2 size={20} color="#F59E0B" strokeWidth={2} />
            <Text variant="h4" weight="bold" className="text-neutral-900 mt-1">{company.founded_year ?? '-'}</Text>
            <Text variant="caption" className="text-neutral-500">Founded</Text>
          </View>
        </Card>

        {/* Website */}
        {company.website ? (
          <Button variant="outline" className="mt-4" onPress={() => {
            if (!company.website) return;
            const url = company.website.startsWith('http') ? company.website : `https://${company.website}`;
            Linking.openURL(url).catch(() => {});
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Globe size={18} color="#2563EB" strokeWidth={2} />
              <Text variant="label" weight="medium" className="text-primary-600 ml-2">Visit Website</Text>
            </View>
          </Button>
        ) : null}

        {/* Open positions */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Open Positions ({companyJobs.length})</Text>
        {companyJobs.length > 0 ? (
          companyJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              company={company}
              onPress={() => router.push(`/job/${job.id}`)}
              onBookmark={() => isGuest ? setShowGuestModal(true) : undefined}
              isGuest={isGuest}
            />
          ))
        ) : (
          <Text variant="body" className="text-neutral-500">No open positions</Text>
        )}
      </ScrollView>

      <ReportModal visible={showReport} onClose={() => setShowReport(false)} targetType="company" targetId={company.id} targetLabel="Company" />
      <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Save" message="Create an account to bookmark companies and get notified of new openings." action="save" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  companyHeader: { flexDirection: 'row', alignItems: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statItem: { alignItems: 'center', flex: 1, gap: 4 },
  statDivider: { width: 1, height: 50, backgroundColor: '#E2E8F0' },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  menuDropdown: { position: 'absolute', top: 40, right: 20, backgroundColor: '#fff', borderRadius: 12, padding: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 100, minWidth: 150 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
});
