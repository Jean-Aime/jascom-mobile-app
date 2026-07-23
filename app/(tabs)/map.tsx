import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Avatar } from '@/src/components/ui/Avatar';
import { MapPin, Navigation, Briefcase, Wrench, Building2, User, X } from 'lucide-react-native';
import { useJobs } from '@/src/hooks/useJobSeeker';
import { useServices } from '@/src/hooks/useServices';
import { mockCompanies, mockProfiles } from '@/src/data/mockData';
import { useAuthStore } from '@/src/store/authStore';

type MapTab = 'jobs' | 'services' | 'companies' | 'professionals';

const tabs: { id: MapTab; label: string; icon: typeof Briefcase }[] = [
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'services', label: 'Services', icon: Wrench },
  { id: 'companies', label: 'Companies', icon: Building2 },
  { id: 'professionals', label: 'Professionals', icon: User },
];

export default function MapScreen() {
  const [activeTab, setActiveTab] = useState<MapTab>('jobs');
  const [radius, setRadius] = useState(10);
  const [showRadius, setShowRadius] = useState(false);
  const isGuest = useAuthStore((s) => s.isGuest);

  const { data: jobs, isLoading: jobsLoading } = useJobs();
  const { data: services, isLoading: servicesLoading } = useServices();

  const isLoading = activeTab === 'jobs' ? jobsLoading : activeTab === 'services' ? servicesLoading : false;

  const nearbyJobs = (jobs ?? []).filter((j) => !!j.location).slice(0, 20);
  const nearbyServices = (services ?? []).filter((s) => !!s.location).slice(0, 20);
  const nearbyCompanies = mockCompanies.filter((c) => !!c.location).slice(0, 20);
  const nearbyProfessionals = mockProfiles.filter((p) => p.role === 'professional' && !!p.location).slice(0, 20);

  const items = activeTab === 'jobs'
    ? nearbyJobs.map((j) => ({ id: j.id, title: j.title, subtitle: j.company?.name ?? '', location: j.location ?? '', route: `/job/${j.id}` as const, icon: Briefcase, color: '#2563EB' }))
    : activeTab === 'services'
    ? nearbyServices.map((s) => ({ id: s.id, title: s.title, subtitle: s.provider?.full_name ?? '', location: s.location ?? '', route: `/service/${s.id}` as const, icon: Wrench, color: '#14B8A6' }))
    : activeTab === 'companies'
    ? nearbyCompanies.map((c) => ({ id: c.id, title: c.name, subtitle: c.industry ?? '', location: c.location ?? '', route: `/company/${c.id}` as const, icon: Building2, color: '#F59E0B' }))
    : nearbyProfessionals.map((p) => ({ id: p.id, title: p.full_name, subtitle: p.professional_title ?? '', location: p.location ?? '', route: `/profile/${p.id}` as const, icon: User, color: '#8B5CF6' }));

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Map" subtitle="Discover nearby opportunities" showActions />

      {/* Tab selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
        {tabs.map((tab) => (
          <Pressable key={tab.id} onPress={() => setActiveTab(tab.id)} style={[styles.tab, activeTab === tab.id && styles.tabActive]}>
            <tab.icon size={16} color={activeTab === tab.id ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
            <Text variant="label" weight="medium" className={activeTab === tab.id ? 'text-primary-600' : 'text-neutral-500'}>{tab.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Radius control */}
      <View style={styles.radiusRow}>
        <Pressable onPress={() => setShowRadius(!showRadius)} style={styles.radiusBtn}>
          <MapPin size={16} color="#475569" strokeWidth={2} />
          <Text variant="caption" weight="medium" className="text-neutral-600 ml-2">Radius: {radius} km</Text>
        </Pressable>
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: activeTab === 'jobs' ? '#2563EB' : activeTab === 'services' ? '#14B8A6' : '#F59E0B' }]} />
            <Text variant="caption" className="text-neutral-500">{items.length} results</Text>
          </View>
        </View>
      </View>

      {/* Radius slider */}
      {showRadius ? (
        <View style={styles.radiusPanel}>
          <Text variant="caption" className="text-neutral-500 mb-2">Search radius: {radius} km</Text>
          <View style={styles.sliderTrack}>
            {[5, 10, 25, 50, 100].map((r) => (
              <Pressable key={r} onPress={() => { setRadius(r); setShowRadius(false); }} style={[styles.sliderChip, radius === r && styles.sliderChipActive]}>
                <Text variant="caption" weight="medium" className={radius === r ? 'text-primary-600' : 'text-neutral-500'}>{r} km</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Map placeholder */}
      <View style={styles.mapContainer}>
        <View style={styles.mapPlaceholder}>
          <View style={styles.mapGrid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <View key={i} style={styles.mapGridLine} />
            ))}
          </View>
          <View style={styles.mapCenter}>
            <View style={styles.userDot} />
            <View style={[styles.radiusRing, { width: 120, height: 120, borderRadius: 60 }]} />
            <View style={[styles.radiusRing, { width: 200, height: 200, borderRadius: 100, opacity: 0.5 }]} />
          </View>
          {items.slice(0, 8).map((item, i) => {
            const angle = (i / 8) * 2 * Math.PI;
            const dist = 60 + (i % 3) * 30;
            const x = Math.cos(angle) * dist;
            const y = Math.sin(angle) * dist;
            return (
              <View key={item.id} style={[styles.marker, { left: '50%', top: '50%', transform: [{ translateX: x - 12 }, { translateY: y - 12 }] }]}>
                <View style={[styles.markerDot, { backgroundColor: item.color }]}>
                  <item.icon size={12} color="#fff" strokeWidth={2.5} />
                </View>
              </View>
            );
          })}
          <View style={styles.mapLabel}>
            <Text variant="caption" className="text-neutral-400">Interactive Map View</Text>
          </View>
        </View>
      </View>

      {/* Results list */}
      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : items.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          <Text variant="label" weight="semiBold" className="text-neutral-900 mb-3 mt-4">Nearby {activeTab === 'jobs' ? 'Jobs' : activeTab === 'services' ? 'Services' : activeTab === 'companies' ? 'Companies' : 'Professionals'}</Text>
          {items.map((item) => (
            <Pressable key={item.id} onPress={() => router.push(item.route)}>
              <Card className="mb-3">
                <View style={styles.resultRow}>
                  <View style={[styles.resultIcon, { backgroundColor: `${item.color}15` }]}>
                    <item.icon size={18} color={item.color} strokeWidth={2} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>{item.title}</Text>
                    <Text variant="caption" className="text-neutral-500" numberOfLines={1}>{item.subtitle}</Text>
                    <View style={styles.resultLocation}>
                      <MapPin size={12} color="#94A3B8" strokeWidth={2} />
                      <Text variant="caption" className="text-neutral-400 ml-1">{item.location}</Text>
                    </View>
                  </View>
                  <Navigation size={18} color="#2563EB" strokeWidth={2} />
                </View>
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<MapPin size={56} color="#2563EB" strokeWidth={1.5} />}
          title={`No nearby ${activeTab === 'jobs' ? 'jobs' : activeTab === 'services' ? 'services' : activeTab === 'companies' ? 'companies' : 'professionals'}`}
          description="Try increasing your search radius or check back later."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  tabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  radiusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  radiusBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  legendRow: { flexDirection: 'row', alignItems: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  radiusPanel: { marginHorizontal: 20, padding: 16, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8 },
  sliderTrack: { flexDirection: 'row', gap: 8 },
  sliderChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9' },
  sliderChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#2563EB' },
  mapContainer: { height: 280, marginHorizontal: 20, marginBottom: 8 },
  mapPlaceholder: { flex: 1, borderRadius: 16, backgroundColor: '#E8EEF4', overflow: 'hidden', position: 'relative' },
  mapGrid: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  mapGridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#D1DCE6' },
  mapCenter: { position: 'absolute', top: '50%', left: '50%', transform: [{ translateX: -100 }, { translateY: -100 }], width: 200, height: 200, alignItems: 'center', justifyContent: 'center' },
  userDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#2563EB', borderWidth: 3, borderColor: '#fff', zIndex: 10 },
  radiusRing: { position: 'absolute', borderWidth: 1.5, borderColor: '#2563EB', borderStyle: 'dashed', opacity: 0.3 },
  marker: { position: 'absolute' },
  markerDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  mapLabel: { position: 'absolute', bottom: 8, left: 0, right: 0, alignItems: 'center' },
  resultRow: { flexDirection: 'row', alignItems: 'center' },
  resultIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  resultLocation: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
});
