import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Linking, ActivityIndicator, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { JobCard } from '@/src/components/cards/JobCard';
import {
  ArrowLeft, MapPin, Globe, Users, ShieldCheck,
  Briefcase, Building2, Flag, MoreVertical, Bookmark,
} from 'lucide-react-native';
import { ReportModal } from '@/src/components/feedback/ReportModal';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { ReviewsSection } from '@/src/components/ui/ReviewsSection';
import { useAuthStore } from '@/src/store/authStore';
import { useIsBookmarked, useToggleBookmark, usePublicCompany, usePublicCompanyJobs } from '@/src/hooks/useJobSeeker';
import { rw, rh, hp } from '@/src/utils/responsive';

export default function CompanyProfileScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: company, isLoading } = usePublicCompany(id ?? '');
  const { data: companyJobs = [] }   = usePublicCompanyJobs(id ?? '');
  const [showReport,    setShowReport]    = useState(false);
  const [showMenu,      setShowMenu]      = useState(false);
  const [showGuestModal,setShowGuestModal]= useState(false);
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
      <View style={styles.container}>
        <View style={[styles.loadingHeader, { paddingTop: insets.top + rh(12) }]}>
          <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
            <ArrowLeft size={rw(20)} color="#0F172A" strokeWidth={2.5} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      </View>
    );
  }

  if (!company) {
    return (
      <View style={styles.container}>
        <View style={[styles.loadingHeader, { paddingTop: insets.top + rh(12) }]}>
          <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
            <ArrowLeft size={rw(20)} color="#0F172A" strokeWidth={2.5} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <Building2 size={rw(56)} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" style={styles.emptyTitle}>Company not found</Text>
          <Button variant="primary" style={{ marginTop: rh(16) }} onPress={() => router.back()}>
            <Text variant="label" weight="medium" style={{ color: '#fff' }}>Go back</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Hero Header */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.heroHeader, { paddingTop: insets.top + rh(12) }]}
      >
        {/* Top bar */}
        <View style={styles.heroTopBar}>
          <Pressable onPress={() => router.back()} style={styles.headerBack} hitSlop={8}>
            <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2.5} />
          </Pressable>
          <View style={styles.heroActions}>
            <Pressable onPress={handleBookmark} style={styles.heroActionBtn} hitSlop={8}>
              <Bookmark
                size={rw(18)}
                color={isBookmarked ? '#F59E0B' : '#fff'}
                strokeWidth={2}
                fill={isBookmarked ? '#F59E0B' : 'transparent'}
              />
            </Pressable>
            <Pressable onPress={() => setShowMenu(!showMenu)} style={[styles.heroActionBtn, { marginLeft: rw(8) }]} hitSlop={8}>
              <MoreVertical size={rw(18)} color="#fff" strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        {/* Company identity */}
        <View style={styles.heroIdentity}>
          <Avatar name={company.name} uri={company.logo_url} size={rw(64)} />
          <View style={styles.heroInfo}>
            <View style={styles.heroNameRow}>
              <Text style={styles.heroName} numberOfLines={1}>{company.name}</Text>
              {company.verification_status === 'verified' ? (
                <ShieldCheck size={rw(16)} color="#60A5FA" strokeWidth={2.5} style={{ marginLeft: rw(6) }} />
              ) : null}
            </View>
            {company.industry ? (
              <Text style={styles.heroIndustry}>{company.industry}</Text>
            ) : null}
            {company.location ? (
              <View style={styles.heroLocation}>
                <MapPin size={rw(12)} color="rgba(255,255,255,0.6)" strokeWidth={2} />
                <Text style={[styles.heroLocationText, { marginLeft: rw(4) }]}>{company.location}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </LinearGradient>

      {/* Overflow menu */}
      {showMenu ? (
        <View style={styles.menuDropdown}>
          <Pressable onPress={() => { setShowReport(true); setShowMenu(false); }} style={styles.menuItem}>
            <Flag size={rw(16)} color="#EF4444" strokeWidth={2} />
            <Text variant="label" style={[styles.menuItemText, { marginLeft: rw(10) }]}>Report Company</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Description */}
        {company.description ? (
          <Card style={styles.descCard}>
            <Text variant="body" style={styles.descText}>{company.description}</Text>
          </Card>
        ) : null}

        {/* Stats */}
        <Card style={styles.statsCard}>
          <View style={styles.statItem}>
            <View style={styles.statIconWrap}>
              <Users size={rw(18)} color="#2563EB" strokeWidth={2} />
            </View>
            <Text variant="h4" weight="bold" style={styles.statValue}>{company.employee_count ?? '—'}</Text>
            <Text variant="caption" style={styles.statLabel}>Employees</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={[styles.statIconWrap, { backgroundColor: '#F0FDFA' }]}>
              <Briefcase size={rw(18)} color="#14B8A6" strokeWidth={2} />
            </View>
            <Text variant="h4" weight="bold" style={styles.statValue}>{companyJobs.length}</Text>
            <Text variant="caption" style={styles.statLabel}>Open Jobs</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={[styles.statIconWrap, { backgroundColor: '#FFFBEB' }]}>
              <Building2 size={rw(18)} color="#F59E0B" strokeWidth={2} />
            </View>
            <Text variant="h4" weight="bold" style={styles.statValue}>{company.founded_year ?? '—'}</Text>
            <Text variant="caption" style={styles.statLabel}>Founded</Text>
          </View>
        </Card>

        {/* Website */}
        {company.website ? (
          <Pressable
            onPress={() => {
              if (!company.website) return;
              const url = company.website.startsWith('http') ? company.website : `https://${company.website}`;
              Linking.openURL(url).catch(() => {});
            }}
            style={styles.websiteBtn}
          >
            <Globe size={rw(16)} color="#2563EB" strokeWidth={2} />
            <Text variant="label" weight="medium" style={[styles.websiteBtnText, { marginLeft: rw(8) }]}>Visit Website</Text>
          </Pressable>
        ) : null}

        {/* Open Positions */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionAccent} />
          <Text variant="label" weight="bold" style={styles.sectionTitle}>
            Open Positions ({companyJobs.length})
          </Text>
        </View>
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
          <Text variant="body" style={styles.emptyText}>No open positions at this time.</Text>
        )}

        {/* Reviews */}
        <View style={[styles.sectionHeader, { marginTop: rh(24) }]}>
          <View style={styles.sectionAccent} />
          <Text variant="label" weight="bold" style={styles.sectionTitle}>Reviews</Text>
        </View>
        <ReviewsSection targetType="company" targetId={company.id} canReview={!isGuest} />
      </ScrollView>

      <ReportModal visible={showReport} onClose={() => setShowReport(false)} targetType="company" targetId={company.id} targetLabel="Company" />
      <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Save" message="Create an account to bookmark companies and get notified of new openings." action="save" />
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: '#F8FAFC' },
  centered:        { flex: 1, alignItems: 'center', justifyContent: 'center', padding: rw(20) },
  emptyTitle:      { color: '#0F172A', marginTop: rh(16) },
  emptyText:       { color: '#94A3B8', marginTop: rh(8) },

  // ── Loading header (plain) ──
  loadingHeader:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: hp(), paddingBottom: rh(12), backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },

  // ── Gradient hero ──
  heroHeader:      { paddingHorizontal: hp(), paddingBottom: rh(20) },
  heroTopBar:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(16) },
  headerBack:      {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroActions:     { flexDirection: 'row', alignItems: 'center' },
  heroActionBtn:   {
    width: rw(34), height: rw(34), borderRadius: rw(10),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroIdentity:    { flexDirection: 'row', alignItems: 'center' },
  heroInfo:        { flex: 1, marginLeft: rw(14) },
  heroNameRow:     { flexDirection: 'row', alignItems: 'center' },
  heroName:        { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3, flex: 1 },
  heroIndustry:    { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: rh(2) },
  heroLocation:    { flexDirection: 'row', alignItems: 'center', marginTop: rh(4) },
  heroLocationText:{ fontSize: 12, color: 'rgba(255,255,255,0.6)' },

  // ── Overflow menu ──
  menuDropdown:    {
    position: 'absolute', top: rh(100), right: hp(), zIndex: 100,
    backgroundColor: '#fff', borderRadius: rw(12), padding: rw(8),
    minWidth: rw(160),
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 8 },
      web:     { boxShadow: '0 4px 12px rgba(0,0,0,0.12)' },
    }),
  },
  menuItem:        { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(10), paddingHorizontal: rw(8) },
  menuItemText:    { color: '#EF4444' },

  scroll:          { paddingBottom: rh(40) },

  // ── Description ──
  descCard:        { marginTop: rh(16) },
  descText:        { color: '#374151', lineHeight: rh(22) },

  // ── Stats ──
  statsCard:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: rh(12) },
  statItem:        { flex: 1, alignItems: 'center' },
  statIconWrap:    { width: rw(36), height: rw(36), borderRadius: rw(10), backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center', marginBottom: rh(6) },
  statValue:       { color: '#0F172A' },
  statLabel:       { color: '#94A3B8', marginTop: rh(2) },
  statDivider:     { width: 1, height: rh(50), backgroundColor: '#E2E8F0' },

  // ── Website ──
  websiteBtn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: rh(12), paddingVertical: rh(12), borderRadius: rw(12), backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' },
  websiteBtnText:  { color: '#2563EB' },

  // ── Section headers ──
  sectionHeader:   { flexDirection: 'row', alignItems: 'center', marginTop: rh(24), marginBottom: rh(12) },
  sectionAccent:   { width: rw(4), height: rw(18), borderRadius: rw(2), backgroundColor: '#2563EB', marginRight: rw(8) },
  sectionTitle:    { color: '#0F172A' },
});
