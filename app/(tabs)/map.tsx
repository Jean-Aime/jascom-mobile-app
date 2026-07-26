import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Avatar } from '@/src/components/ui/Avatar';
import { MapPin, Navigation, Briefcase, Wrench, Building2, User } from 'lucide-react-native';
import { useJobs } from '@/src/hooks/useJobSeeker';
import { useServices } from '@/src/hooks/useServices';
import { useSearchCompanies, useSearchProfessionals } from '@/src/hooks/useJobSeeker';
import { useAuthStore } from '@/src/store/authStore';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type MapTab = 'jobs' | 'services' | 'companies' | 'professionals';

const tabs: { id: MapTab; label: string; icon: typeof Briefcase; color: string }[] = [
  { id: 'jobs',          label: 'Jobs',          icon: Briefcase,  color: '#2563EB' },
  { id: 'services',      label: 'Services',      icon: Wrench,     color: '#14B8A6' },
  { id: 'companies',     label: 'Companies',     icon: Building2,  color: '#F59E0B' },
  { id: 'professionals', label: 'Professionals', icon: User,       color: '#8B5CF6' },
];

const radiusOptions = [5, 10, 25, 50, 100];

export default function MapScreen() {
  const [activeTab, setActiveTab] = useState<MapTab>('jobs');
  const [radius, setRadius]       = useState(10);
  const [showRadius, setShowRadius] = useState(false);
  const isGuest = useAuthStore((s) => s.isGuest);

  const { data: jobs,     isLoading: jobsLoading }     = useJobs();
  const { data: services, isLoading: servicesLoading } = useServices();
  const { data: companies = [], isLoading: companiesLoading } = useSearchCompanies();
  const { data: professionals = [], isLoading: professionalsLoading } = useSearchProfessionals();

  const isLoading =
    activeTab === 'jobs' ? jobsLoading
    : activeTab === 'services' ? servicesLoading
    : activeTab === 'companies' ? companiesLoading
    : professionalsLoading;

  const nearbyJobs          = (jobs     ?? []).filter((j) => !!j.location).slice(0, 20);
  const nearbyServices      = (services ?? []).filter((s) => !!s.location).slice(0, 20);
  const nearbyCompanies     = companies.filter((c) => !!c.location).slice(0, 20);
  const nearbyProfessionals = professionals.filter((p) => !!p.location).slice(0, 20);

  const activeColor = tabs.find((t) => t.id === activeTab)?.color ?? '#2563EB';

  const items =
    activeTab === 'jobs'
      ? nearbyJobs.map((j) => ({ id: j.id, title: j.title, subtitle: j.company?.name ?? '', location: j.location ?? '', route: `/job/${j.id}` as const, icon: Briefcase, color: '#2563EB' }))
    : activeTab === 'services'
      ? nearbyServices.map((s) => ({ id: s.id, title: s.title, subtitle: s.provider?.full_name ?? '', location: s.location ?? '', route: `/service/${s.id}` as const, icon: Wrench, color: '#14B8A6' }))
    : activeTab === 'companies'
      ? nearbyCompanies.map((c) => ({ id: c.id, title: c.name, subtitle: c.industry ?? '', location: c.location ?? '', route: `/company/${c.id}` as const, icon: Building2, color: '#F59E0B' }))
      : nearbyProfessionals.map((p) => ({ id: p.id, title: p.full_name, subtitle: p.professional_title ?? '', location: p.location ?? '', route: `/profile/${p.id}` as const, icon: User, color: '#8B5CF6' }));

  const tabLabel = activeTab === 'jobs' ? 'Jobs' : activeTab === 'services' ? 'Services' : activeTab === 'companies' ? 'Companies' : 'Professionals';

  return (
    <View style={styles.root}>
      <Header title="Map" subtitle="Discover nearby opportunities" showActions />
      <GuestBanner />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        stickyHeaderIndices={[0]}
      >
        {/* Sticky tab + controls block */}
        <View style={styles.stickyBlock}>
          {/* Tab selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsRow}
          >
            {tabs.map((tab) => (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.tab, activeTab === tab.id && { borderColor: tab.color, backgroundColor: `${tab.color}12` }]}
                accessibilityRole="button"
                accessibilityState={{ selected: activeTab === tab.id }}
                accessibilityLabel={`${tab.label} tab`}
              >
                <tab.icon size={15} color={activeTab === tab.id ? tab.color : '#94A3B8'} strokeWidth={2} />
                <Text style={[styles.tabLabel, activeTab === tab.id && { color: tab.color }]}>
                  {tab.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Radius row */}
          <View style={styles.radiusRow}>
            <Pressable
              onPress={() => setShowRadius(!showRadius)}
              style={styles.radiusBtn}
              accessibilityRole="button"
              accessibilityLabel={`Search radius: ${radius} km`}
            >
              <MapPin size={14} color="#475569" strokeWidth={2} />
              <Text style={styles.radiusBtnText}>Within {radius} km</Text>
            </Pressable>
            <View style={styles.resultPill}>
              <View style={[styles.resultDot, { backgroundColor: activeColor }]} />
              <Text style={styles.resultCount}>{items.length} results</Text>
            </View>
          </View>

          {/* Radius picker */}
          {showRadius ? (
            <View style={styles.radiusPicker}>
              <Text style={styles.radiusPickerLabel}>Search radius</Text>
              <View style={styles.radiusChips}>
                {radiusOptions.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => { setRadius(r); setShowRadius(false); }}
                    style={[styles.radiusChip, radius === r && styles.radiusChipActive]}
                    accessibilityRole="button"
                    accessibilityLabel={`${r} km radius`}
                  >
                    <Text style={[styles.radiusChipText, radius === r && styles.radiusChipTextActive]}>
                      {r} km
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        {/* Map visual */}
        <View style={styles.mapWrap}>
          <View style={styles.mapBg}>
            {/* Grid lines */}
            {[0.2, 0.4, 0.6, 0.8].map((pct) => (
              <View key={pct} style={[styles.gridH, { top: `${pct * 100}%` as any }]} />
            ))}
            {[0.25, 0.5, 0.75].map((pct) => (
              <View key={pct} style={[styles.gridV, { left: `${pct * 100}%` as any }]} />
            ))}

            {/* Radius rings */}
            <View style={styles.mapCenter}>
              <View style={[styles.ring, { width: 160, height: 160, borderRadius: 80, borderColor: `${activeColor}30` }]} />
              <View style={[styles.ring, { width: 100, height: 100, borderRadius: 50, borderColor: `${activeColor}50` }]} />
              <View style={[styles.userPin, { backgroundColor: activeColor }]}>
                <View style={styles.userPinInner} />
              </View>
            </View>

            {/* Item markers */}
            {items.slice(0, 8).map((item, i) => {
              const angle = (i / 8) * 2 * Math.PI - Math.PI / 4;
              const dist  = 55 + (i % 3) * 22;
              const x = Math.cos(angle) * dist;
              const y = Math.sin(angle) * dist;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => router.push(item.route)}
                  style={[styles.marker, { transform: [{ translateX: x - 16 }, { translateY: y - 16 }] }]}
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                >
                  <View style={[styles.markerBubble, { backgroundColor: item.color }]}>
                    <item.icon size={11} color="#fff" strokeWidth={2.5} />
                  </View>
                  <View style={[styles.markerTail, { borderTopColor: item.color }]} />
                </Pressable>
              );
            })}

            {/* Map label */}
            <View style={styles.mapBadge}>
              <MapPin size={11} color="#64748B" strokeWidth={2} />
              <Text style={styles.mapBadgeText}>Tap a pin to view details</Text>
            </View>
          </View>
        </View>

        {/* Results section */}
        <View style={styles.resultsSection}>
          <View style={styles.resultsSectionHeader}>
            <Text style={styles.resultsSectionTitle}>Nearby {tabLabel}</Text>
            <Text style={styles.resultsSectionCount}>{items.length} found</Text>
          </View>

          {isLoading ? (
            <ListSkeleton count={3} />
          ) : items.length > 0 ? (
            items.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(item.route)}
                accessibilityRole="button"
                accessibilityLabel={`View ${item.title}`}
              >
                <View style={styles.resultCard}>
                  <View style={[styles.resultIconWrap, { backgroundColor: `${item.color}15` }]}>
                    <item.icon size={18} color={item.color} strokeWidth={2} />
                  </View>
                  <View style={styles.resultInfo}>
                    <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
                    {item.subtitle ? (
                      <Text style={styles.resultSubtitle} numberOfLines={1}>{item.subtitle}</Text>
                    ) : null}
                    <View style={styles.resultLocationRow}>
                      <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                      <Text style={styles.resultLocation} numberOfLines={1}>{item.location}</Text>
                    </View>
                  </View>
                  <View style={[styles.navBtn, { backgroundColor: `${item.color}15` }]}>
                    <Navigation size={15} color={item.color} strokeWidth={2} />
                  </View>
                </View>
              </Pressable>
            ))
          ) : (
            <EmptyState
              icon={<MapPin size={40} color="#2563EB" strokeWidth={1.5} />}
              title={`No nearby ${tabLabel.toLowerCase()}`}
              description="Try increasing your search radius or check back later."
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const MAP_HEIGHT = Math.min(260, Dimensions.get('window').height * 0.3);

const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F8FAFC' },
  scroll: { paddingBottom: 40 },

  // sticky block
  stickyBlock: { backgroundColor: '#F8FAFC', paddingBottom: 4 },
  tabsRow:     { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 13, paddingVertical: 7,
    borderRadius: 12, backgroundColor: '#fff',
    borderWidth: 1.5, borderColor: '#E2E8F0',
  },
  tabLabel: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },

  radiusRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 8,
  },
  radiusBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 10, backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  radiusBtnText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  resultPill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  resultDot:  { width: 8, height: 8, borderRadius: 4 },
  resultCount: { fontSize: 12, color: '#64748B', fontWeight: '500' },

  radiusPicker: {
    marginHorizontal: 16, marginBottom: 8,
    backgroundColor: '#fff', borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: '#E2E8F0',
  },
  radiusPickerLabel: { fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 10 },
  radiusChips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  radiusChip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 10, backgroundColor: '#F1F5F9',
  },
  radiusChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1.5, borderColor: '#2563EB' },
  radiusChipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  radiusChipTextActive: { color: '#2563EB' },

  // map
  mapWrap: { marginHorizontal: 16, marginBottom: 16 },
  mapBg: {
    height: MAP_HEIGHT, borderRadius: 20,
    backgroundColor: '#E8EEF4', overflow: 'hidden',
    position: 'relative', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#D1DCE6',
  },
  gridH: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#D1DCE6' },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: '#D1DCE6' },
  mapCenter: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed' },
  userPin: {
    width: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, elevation: 4,
  },
  userPinInner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  marker: { position: 'absolute', alignItems: 'center' },
  markerBubble: {
    width: 28, height: 28, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#fff',
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, elevation: 3,
  },
  markerTail: {
    width: 0, height: 0,
    borderLeftWidth: 4, borderRightWidth: 4, borderTopWidth: 5,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
    marginTop: -1,
  },
  mapBadge: {
    position: 'absolute', bottom: 10, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  mapBadgeText: { fontSize: 11, color: '#64748B', fontWeight: '500' },

  // results
  resultsSection: { paddingHorizontal: 16 },
  resultsSectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 12,
  },
  resultsSectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', letterSpacing: -0.2 },
  resultsSectionCount: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },

  resultCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', borderRadius: 16,
    padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: '#F1F5F9',
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  resultIconWrap: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  resultInfo:     { flex: 1, marginLeft: 12 },
  resultTitle:    { fontSize: 14, fontWeight: '600', color: '#0F172A', marginBottom: 2 },
  resultSubtitle: { fontSize: 12, color: '#64748B', marginBottom: 3 },
  resultLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  resultLocation: { fontSize: 11, color: '#94A3B8', flex: 1 },
  navBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
