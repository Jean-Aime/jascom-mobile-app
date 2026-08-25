import { useState, useCallback, useMemo } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import {
  MapPin, Navigation, Building2, Briefcase, ChevronRight,
  Locate, ShieldCheck, Search, SlidersHorizontal,
} from 'lucide-react-native';
import { useNearbyCompanies } from '@/src/hooks/useNearbyCompanies';
import { colors, spacing, shadows, radii } from '@/src/styles/tokens';
import { rw, rh, hp, rf } from '@/src/utils/responsive';

// ── Config ──

const DISTANCE_OPTIONS = ['5', '10', '25', '50', '100'] as const;

const INDUSTRY_FILTERS = [
  { id: 'all',       label: 'All' },
  { id: 'tech',      label: 'Technology' },
  { id: 'health',    label: 'Healthcare' },
  { id: 'finance',   label: 'Finance' },
  { id: 'education', label: 'Education' },
  { id: 'retail',    label: 'Retail' },
] as const;

export default function NearbyEmployersScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDistance, setSelectedDistance] = useState<string>('50');
  const [selectedIndustry, setSelectedIndustry] = useState('all');

  const { data: companies, isLoading, isFetching, refetch } = useNearbyCompanies({
    filter: selectedIndustry,
    maxDistance: selectedDistance,
  });

  const onRefresh = useCallback(() => { refetch(); }, [refetch]);

  return (
    <View style={s.container}>
      {/* ═══ HEADER ═══ */}
      <View style={[s.headerArea, { paddingTop: insets.top + rh(8) }]}>
        <View style={s.headerRow}>
          <View style={s.headerLeft}>
            <View style={s.headerIconWrap}>
              <MapPin size={rw(20)} color={colors.primary} strokeWidth={2.5} />
            </View>
            <View>
              <Text style={s.pageTitle}>Nearby</Text>
              <Text style={s.pageSubtitle}>Discover companies around you</Text>
            </View>
          </View>
          <Pressable style={s.locateBtn}>
            <Locate size={rw(18)} color={colors.primary} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      {/* ═══ MAP PLACEHOLDER ═══ */}
      <View style={s.mapArea}>
        <View style={s.mapPlaceholder}>
          <View style={s.mapPlaceholderIcon}>
            <Navigation size={rw(32)} color={colors.primary} strokeWidth={1.5} />
          </View>
          <Text style={s.mapPlaceholderTitle}>Interactive Map</Text>
          <Text style={s.mapPlaceholderDesc}>Tap to expand full map view</Text>
        </View>
        {/* Floating search on map */}
        <Pressable style={s.mapSearchBar}>
          <Search size={rw(16)} color={colors.textPlaceholder} strokeWidth={2} />
          <Text style={s.mapSearchPlaceholder}>Search nearby companies...</Text>
          <View style={s.mapSearchFilter}>
            <SlidersHorizontal size={rw(14)} color={colors.primary} strokeWidth={2} />
          </View>
        </Pressable>
      </View>

      {/* ═══ FILTERS ═══ */}
      <View style={s.filtersArea}>
        {/* Distance */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.distanceRow}>
          {DISTANCE_OPTIONS.map((d) => (
            <Pressable
              key={d}
              onPress={() => setSelectedDistance(d)}
              style={[s.distanceChip, selectedDistance === d && s.distanceChipActive]}
            >
              <Text style={[s.distanceText, selectedDistance === d && s.distanceTextActive]}>{d} km</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Industry */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.industryRow}>
          {INDUSTRY_FILTERS.map((ind) => (
            <Pressable
              key={ind.id}
              onPress={() => setSelectedIndustry(ind.id)}
              style={[s.industryChip, selectedIndustry === ind.id && s.industryChipActive]}
            >
              <Text style={[s.industryText, selectedIndustry === ind.id && s.industryTextActive]}>
                {ind.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* ═══ COMPANY LIST ═══ */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isFetching} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={s.listHeader}>
          <Text style={s.listTitle}>Employers Near You</Text>
          <Text style={s.listCount}>{companies?.length ?? 0} companies</Text>
        </View>

        {isLoading ? (
          <View style={s.loadingWrap}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={s.skeletonCard}>
                <View style={s.skeletonLogo} />
                <View style={s.skeletonContent}>
                  <View style={s.skeletonLine1} />
                  <View style={s.skeletonLine2} />
                  <View style={s.skeletonLine3} />
                </View>
              </View>
            ))}
          </View>
        ) : companies && companies.length > 0 ? (
          companies.map((company, idx) => (
            <Pressable
              key={company.id}
              onPress={() => router.push(`/company/${company.id}`)}
              style={({ pressed }) => [
                s.companyCard,
                pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
                idx === companies.length - 1 && { marginBottom: rh(40) },
              ]}
            >
              {/* Left accent bar */}
              <View style={s.companyAccent} />

              <View style={s.companyBody}>
                <View style={s.companyTop}>
                  <Avatar name={company.name} uri={company.logo_url} size={rw(48)} />
                  <View style={s.companyInfo}>
                    <View style={s.companyNameRow}>
                      <Text style={s.companyName} numberOfLines={1}>{company.name}</Text>
                      {company.verification_status === 'verified' && (
                        <View style={s.verifiedChip}>
                          <ShieldCheck size={rw(10)} color={colors.success} strokeWidth={2.5} />
                        </View>
                      )}
                    </View>
                    {company.industry && (
                      <Text style={s.companyIndustry} numberOfLines={1}>{company.industry}</Text>
                    )}
                    <View style={s.companyMeta}>
                      {company.location && (
                        <View style={s.metaItem}>
                          <MapPin size={rw(10)} color={colors.textPlaceholder} strokeWidth={2} />
                          <Text style={s.metaText} numberOfLines={1}>{company.location}</Text>
                        </View>
                      )}
                      {company.job_count > 0 && (
                        <View style={s.metaItem}>
                          <Briefcase size={rw(10)} color={colors.primary} strokeWidth={2} />
                          <Text style={[s.metaText, { color: colors.primary }]}>{company.job_count} open</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Distance badge */}
                <View style={s.distanceBadge}>
                  <Text style={s.distanceBadgeText}>{company.distance_km.toFixed(1)} km</Text>
                </View>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={s.emptyState}>
            <View style={s.emptyIconWrap}>
              <Building2 size={rw(36)} color={colors.textPlaceholder} strokeWidth={1.5} />
            </View>
            <Text style={s.emptyTitle}>No employers found</Text>
            <Text style={s.emptyDesc}>
              Try adjusting your filters or expanding the distance range.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },

  // ── Header ──
  headerArea:  { paddingHorizontal: hp(), marginBottom: rh(8) },
  headerRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: rw(12), flex: 1 },
  headerIconWrap: { width: rw(42), height: rw(42), borderRadius: radii.lg, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  pageTitle:   { fontSize: rf(22, 18, 26), fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.4 },
  pageSubtitle:{ fontSize: 12, color: colors.textPlaceholder, fontWeight: '500', marginTop: 1 },
  locateBtn:   { width: rw(42), height: rw(42), borderRadius: radii.lg, backgroundColor: colors.bgCard, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border, ...shadows.card },

  // ── Map Area ──
  mapArea:          { marginHorizontal: hp(), height: rh(140), borderRadius: radii['2xl'], overflow: 'hidden', marginBottom: rh(12), backgroundColor: colors.bgSubtle, borderWidth: 1, borderColor: colors.borderLight },
  mapPlaceholder:   { flex: 1, alignItems: 'center', justifyContent: 'center' },
  mapPlaceholderIcon: { width: rw(56), height: rw(56), borderRadius: rw(28), backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: rh(8) },
  mapPlaceholderTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  mapPlaceholderDesc:  { fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },
  mapSearchBar:     { position: 'absolute', bottom: rh(12), left: rw(12), right: rw(12), flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bgCard, borderRadius: radii.xl, paddingHorizontal: rw(14), height: rh(44), borderWidth: 1, borderColor: colors.border, ...shadows.card },
  mapSearchPlaceholder: { flex: 1, fontSize: 13, color: colors.textPlaceholder, marginLeft: rw(8) },
  mapSearchFilter:  { width: rw(32), height: rw(32), borderRadius: radii.sm, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },

  // ── Filters ──
  filtersArea:  { marginBottom: rh(4) },
  distanceRow:  { paddingHorizontal: hp(), paddingBottom: rh(8), gap: rw(8) },
  distanceChip: { paddingHorizontal: rw(14), paddingVertical: rh(7), borderRadius: radii.pill, backgroundColor: colors.bgCard, borderWidth: 1.5, borderColor: colors.border },
  distanceChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  distanceText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  distanceTextActive: { color: colors.textInverse },
  industryRow:  { paddingHorizontal: hp(), paddingBottom: rh(8), gap: rw(8) },
  industryChip: { paddingHorizontal: rw(14), paddingVertical: rh(7), borderRadius: radii.pill, backgroundColor: colors.bgCard, borderWidth: 1.5, borderColor: colors.border },
  industryChipActive: { backgroundColor: colors.textPrimary, borderColor: colors.textPrimary },
  industryText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  industryTextActive: { color: colors.textInverse },

  // ── List ──
  scroll:       { paddingBottom: rh(40) },
  listHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(12) },
  listTitle:    { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  listCount:    { fontSize: 12, fontWeight: '600', color: colors.textPlaceholder },

  // ── Company Card ──
  companyCard:  { flexDirection: 'row', backgroundColor: colors.bgCard, borderRadius: radii['2xl'], marginBottom: rh(10), overflow: 'hidden', borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  companyAccent:{ width: rw(4), backgroundColor: colors.primary },
  companyBody:  { flex: 1, padding: rw(16) },
  companyTop:   { flexDirection: 'row', alignItems: 'center' },
  companyInfo:  { flex: 1, marginLeft: rw(12) },
  companyNameRow: { flexDirection: 'row', alignItems: 'center', gap: rw(4) },
  companyName:  { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2, flex: 1 },
  verifiedChip: { width: rw(18), height: rw(18), borderRadius: rw(9), backgroundColor: colors.successLight, alignItems: 'center', justifyContent: 'center' },
  companyIndustry: { fontSize: 12, color: colors.textMuted, fontWeight: '500', marginTop: 2 },
  companyMeta:  { flexDirection: 'row', alignItems: 'center', marginTop: rh(6), gap: rw(10) },
  metaItem:     { flexDirection: 'row', alignItems: 'center', gap: rw(4) },
  metaText:     { fontSize: 11, color: colors.textPlaceholder, fontWeight: '500' },
  distanceBadge: { alignSelf: 'flex-start', backgroundColor: colors.primaryLight, borderRadius: radii.sm, paddingHorizontal: rw(8), paddingVertical: rh(4), marginTop: rh(10) },
  distanceBadgeText: { fontSize: 11, fontWeight: '700', color: colors.primary },

  // ── Empty ──
  emptyState:    { alignItems: 'center', paddingVertical: rh(48), paddingHorizontal: hp() },
  emptyIconWrap: { width: rw(80), height: rw(80), borderRadius: rw(24), backgroundColor: colors.bgSubtle, alignItems: 'center', justifyContent: 'center', marginBottom: rh(16) },
  emptyTitle:    { fontSize: 17, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.2 },
  emptyDesc:     { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: rh(8), lineHeight: 20 },

  // ── Skeleton ──
  loadingWrap:     { gap: rh(10) },
  skeletonCard:    { flexDirection: 'row', backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: rw(16), borderWidth: 1, borderColor: colors.borderLight, gap: rw(12) },
  skeletonLogo:    { width: rw(48), height: rw(48), borderRadius: radii.lg, backgroundColor: colors.bgSubtle },
  skeletonContent: { flex: 1, gap: rh(8) },
  skeletonLine1:   { height: 14, width: '65%', borderRadius: 7, backgroundColor: colors.bgSubtle },
  skeletonLine2:   { height: 12, width: '45%', borderRadius: 6, backgroundColor: colors.bgMuted },
  skeletonLine3:   { height: 10, width: '30%', borderRadius: 5, backgroundColor: colors.bgMuted },
});
