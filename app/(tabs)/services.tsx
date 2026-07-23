import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { Wrench, Search, X, SlidersHorizontal } from 'lucide-react-native';
import { useServices } from '@/src/hooks/useServices';

const categories = ['all', 'plumbing', 'electrical', 'cleaning', 'tutoring', 'mechanic', 'legal', 'tech', 'construction', 'beauty', 'other'] as const;
type Category = typeof categories[number];

const categoryLabels: Record<string, string> = {
  all: 'All', plumbing: 'Plumbing', electrical: 'Electrical', cleaning: 'Cleaning',
  tutoring: 'Tutoring', mechanic: 'Mechanic', legal: 'Legal', tech: 'IT Support',
  construction: 'Construction', beauty: 'Beauty', other: 'Other',
};

const sortOptions = [
  { id: 'recent', label: 'Recent' },
  { id: 'rating', label: 'Top Rated' },
  { id: 'price_low', label: 'Price: Low' },
  { id: 'price_high', label: 'Price: High' },
] as const;

type SortBy = typeof sortOptions[number]['id'];

export default function ServicesScreen() {
  const [activeCategory, setActiveCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('recent');
  const [minRating, setMinRating] = useState(0);

  const { data: services, isLoading } = useServices({
    search: searchQuery || undefined,
    category: activeCategory,
    minRating: minRating > 0 ? minRating : undefined,
    sortBy,
  });

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Services" subtitle="Hire skilled professionals" showActions onSearchPress={() => setShowSearch(!showSearch)} />

      {/* Search bar */}
      {showSearch ? (
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={18} color="#94A3B8" strokeWidth={2} />
            <TextInput style={styles.searchInput} placeholder="Search services..." placeholderTextColor="#94A3B8" value={searchQuery} onChangeText={setSearchQuery} autoCapitalize="none" />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}><X size={18} color="#94A3B8" strokeWidth={2} /></Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Sort bar */}
      <View style={styles.sortRow}>
        <Pressable onPress={() => setShowSort(!showSort)} style={styles.sortBtn}>
          <SlidersHorizontal size={16} color="#475569" strokeWidth={2} />
          <Text variant="caption" weight="medium" className="text-neutral-600 ml-2">Sort: {sortOptions.find((s) => s.id === sortBy)?.label}</Text>
        </Pressable>
        {minRating > 0 ? (
          <Pressable onPress={() => setMinRating(0)} style={styles.ratingFilter}>
            <Text variant="caption" weight="medium" className="text-warning-600">{minRating}+ stars</Text>
            <X size={12} color="#F59E0B" strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>

      {/* Sort dropdown */}
      {showSort ? (
        <View style={styles.sortDropdown}>
          {sortOptions.map((opt) => (
            <Pressable key={opt.id} onPress={() => { setSortBy(opt.id); setShowSort(false); }} style={[styles.sortOption, sortBy === opt.id && styles.sortOptionActive]}>
              <Text variant="label" weight="medium" className={sortBy === opt.id ? 'text-primary-600' : 'text-neutral-600'}>{opt.label}</Text>
            </Pressable>
          ))}
          <View style={styles.sortDivider} />
          <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Minimum Rating</Text>
          <View style={styles.ratingRow}>
            {[0, 3, 4, 4.5].map((r) => (
              <Pressable key={r} onPress={() => { setMinRating(r); setShowSort(false); }} style={[styles.ratingChip, minRating === r && styles.ratingChipActive]}>
                <Text variant="caption" weight="medium" className={minRating === r ? 'text-primary-600' : 'text-neutral-500'}>{r === 0 ? 'Any' : `${r}+`}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Category tabs */}
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          {categories.map((cat) => (
            <Pressable key={cat} onPress={() => setActiveCategory(cat)} style={[styles.filterTab, activeCategory === cat && styles.filterTabActive]}>
              <Text variant="label" weight="medium" className={activeCategory === cat ? 'text-primary-600' : 'text-neutral-500'}>{categoryLabels[cat]}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={3} /></ScrollView>
      ) : services && services.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {services.map((service) => (
            <ServiceCard key={service.id} service={service} provider={service.provider ?? undefined} onPress={() => router.push(`/service/${service.id}`)} />
          ))}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<Wrench size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No services found"
          description="Try a different category or search to find available professionals."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { paddingHorizontal: 20, paddingVertical: 8 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchInput: { flex: 1, fontSize: 16, color: '#0F172A' },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  ratingFilter: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A' },
  sortDropdown: { marginHorizontal: 20, padding: 16, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8 },
  sortOption: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  sortOptionActive: { backgroundColor: '#EFF6FF', borderRadius: 8, paddingHorizontal: 8 },
  sortDivider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 12 },
  ratingRow: { flexDirection: 'row', gap: 8 },
  ratingChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9' },
  ratingChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#2563EB' },
  filterRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  filterTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  filterTabActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
});
