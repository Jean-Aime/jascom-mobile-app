import { useState, useCallback } from 'react';
import { View, ScrollView, StyleSheet, Pressable, TextInput, RefreshControl } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';
import { Wrench, Search, X, SlidersHorizontal, LogIn } from 'lucide-react-native';
import { useServices } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';

const categories = ['all', 'plumbing', 'electrical', 'cleaning', 'tutoring', 'mechanic', 'legal', 'tech', 'construction', 'beauty', 'other'] as const;
type Category = typeof categories[number];

const categoryLabels: Record<string, string> = {
  all: 'All', plumbing: 'Plumbing', electrical: 'Electrical', cleaning: 'Cleaning',
  tutoring: 'Tutoring', mechanic: 'Mechanic', legal: 'Legal', tech: 'IT Support',
  construction: 'Construction', beauty: 'Beauty', other: 'Other',
};

const sortOptions = [
  { id: 'recent',     label: 'Recent'      },
  { id: 'rating',     label: 'Top Rated'   },
  { id: 'price_low',  label: 'Price: Low'  },
  { id: 'price_high', label: 'Price: High' },
] as const;
type SortBy = typeof sortOptions[number]['id'];

export default function ServicesScreen() {
  const isGuest   = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [activeCategory, setActiveCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery]       = useState('');
  const [showSearch, setShowSearch]         = useState(false);
  const [showSort, setShowSort]             = useState(false);
  const [sortBy, setSortBy]                 = useState<SortBy>('recent');
  const [minRating, setMinRating]           = useState(0);
  const [refreshing, setRefreshing]         = useState(false);

  const { data: services, isLoading, refetch } = useServices({
    search:    searchQuery || undefined,
    category:  activeCategory,
    minRating: minRating > 0 ? minRating : undefined,
    sortBy,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const activeSortLabel = sortOptions.find((s) => s.id === sortBy)?.label ?? 'Recent';

  return (
    <View style={styles.root}>
      <Header
        title="Services"
        subtitle="Hire skilled professionals"
        showActions
        onSearchPress={() => { setShowSearch((v) => !v); if (showSearch) setSearchQuery(''); }}
      />
      <GuestBanner />

      {/* Search bar */}
      {showSearch ? (
        <View style={styles.searchRow}>
          <View style={styles.searchWrap}>
            <Search size={18} color="#2563EB" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search services..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoFocus
              accessibilityLabel="Search services"
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear">
                <X size={16} color="#94A3B8" strokeWidth={2} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Sort + rating row */}
      <View style={styles.controlRow}>
        <Pressable
          onPress={() => setShowSort((v) => !v)}
          style={[styles.sortBtn, showSort && styles.sortBtnActive]}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${activeSortLabel}`}
        >
          <SlidersHorizontal size={14} color={showSort ? '#2563EB' : '#475569'} strokeWidth={2} />
          <Text style={[styles.sortBtnText, showSort && { color: '#2563EB' }]}>
            {activeSortLabel}
          </Text>
        </Pressable>
        {minRating > 0 ? (
          <Pressable
            onPress={() => setMinRating(0)}
            style={styles.ratingBadge}
            accessibilityRole="button"
            accessibilityLabel="Clear rating filter"
          >
            <Text style={styles.ratingBadgeText}>{minRating}+ ★</Text>
            <X size={11} color="#D97706" strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>

      {/* Sort dropdown */}
      {showSort ? (
        <View style={styles.sortPanel}>
          <Text style={styles.sortPanelLabel}>Sort by</Text>
          <View style={styles.sortChips}>
            {sortOptions.map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => { setSortBy(opt.id); setShowSort(false); }}
                style={[styles.sortChip, sortBy === opt.id && styles.sortChipActive]}
                accessibilityRole="button"
              >
                <Text style={[styles.sortChipText, sortBy === opt.id && styles.sortChipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.divider} />
          <Text style={styles.sortPanelLabel}>Min Rating</Text>
          <View style={styles.sortChips}>
            {[0, 3, 4, 4.5].map((r) => (
              <Pressable
                key={r}
                onPress={() => { setMinRating(r); setShowSort(false); }}
                style={[styles.sortChip, minRating === r && styles.sortChipActive]}
                accessibilityRole="button"
              >
                <Text style={[styles.sortChipText, minRating === r && styles.sortChipTextActive]}>
                  {r === 0 ? 'Any' : `${r}+`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Category chips */}
      <View style={styles.catBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {categories.map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setActiveCategory(cat)}
              style={[styles.catChip, activeCategory === cat && styles.catChipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: activeCategory === cat }}
              accessibilityLabel={`Category: ${categoryLabels[cat]}`}
            >
              <Text style={[styles.catChipText, activeCategory === cat && styles.catChipTextActive]}>
                {categoryLabels[cat]}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {isLoading ? (
        <ScrollView contentContainerStyle={styles.skeletonPad}>
          <ListSkeleton count={3} />
        </ScrollView>
      ) : services && services.length > 0 ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          {/* Guest CTA strip */}
          {isGuest ? (
            <Pressable
              style={styles.guestStrip}
              onPress={() => { exitGuest(); router.replace('/sign-in'); }}
              accessibilityRole="button"
            >
              <LogIn size={15} color="#14B8A6" strokeWidth={2.5} />
              <Text style={[styles.guestStripText, { color: '#0F766E' }]}>Sign in to book professionals instantly</Text>
              <Text style={[styles.guestStripCta, { color: '#14B8A6' }]}>Sign In →</Text>
            </Pressable>
          ) : null}

          <View style={styles.listPad}>
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                provider={service.provider ?? undefined}
                onPress={() => router.push(`/service/${service.id}`)}
              />
            ))}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.emptyScroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563EB" colors={['#2563EB']} />}
        >
          <EmptyState
            icon={<Wrench size={44} color="#14B8A6" strokeWidth={1.5} />}
            title="No services found"
            description={
              searchQuery
                ? `No results for "${searchQuery}". Try different keywords.`
                : activeCategory !== 'all'
                ? `No ${categoryLabels[activeCategory]} services available right now.`
                : 'No services match your filters. Try adjusting them.'
            }
            action={
              isGuest ? (
                <Pressable
                  style={[styles.emptyBtn, { backgroundColor: '#14B8A6' }]}
                  onPress={() => { exitGuest(); router.replace('/sign-up'); }}
                  accessibilityRole="button"
                >
                  <Text style={styles.emptyBtnText}>Sign Up to Book Services</Text>
                </Pressable>
              ) : undefined
            }
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  searchRow: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 12, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 9, gap: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#0F172A' },

  controlRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  sortBtnActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  sortBtnText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FDE68A' },
  ratingBadgeText: { fontSize: 12, fontWeight: '600', color: '#D97706' },

  sortPanel: { marginHorizontal: 16, marginBottom: 4, padding: 14, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  sortPanelLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.5, marginBottom: 8, textTransform: 'uppercase' },
  sortChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sortChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#F1F5F9' },
  sortChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1.5, borderColor: '#2563EB' },
  sortChipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  sortChipTextActive: { color: '#2563EB' },
  divider: { height: 1, backgroundColor: '#F1F5F9', marginVertical: 10 },

  catBar: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  catScroll: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  catChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#F1F5F9', borderWidth: 1.5, borderColor: 'transparent' },
  catChipActive: { backgroundColor: '#F0FDFA', borderColor: '#14B8A6' },
  catChipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  catChipTextActive: { color: '#0D9488' },

  skeletonPad: { paddingHorizontal: 16, paddingTop: 16 },
  scrollContent: { paddingBottom: 48 },
  emptyScroll: { flexGrow: 1 },

  guestStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: 16, marginTop: 14, marginBottom: 4,
    backgroundColor: '#F0FDFA', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 11,
    borderWidth: 1, borderColor: '#99F6E4',
  },
  guestStripText: { flex: 1, fontSize: 12, fontWeight: '500' },
  guestStripCta:  { fontSize: 12, fontWeight: '700' },

  listPad: { paddingHorizontal: 16, paddingTop: 12 },

  emptyBtn: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 24, alignItems: 'center', width: '100%' },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
