import { useState, useCallback, useRef } from 'react';
import {
  View, StyleSheet, Pressable, FlatList,
  TextInput, ActivityIndicator, KeyboardAvoidingView,
  Platform, Keyboard, useColorScheme,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { JobCard } from '@/src/components/cards/JobCard';
import { ServiceCard } from '@/src/components/cards/ServiceCard';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import {
  ArrowLeft, Search, SlidersHorizontal, X,
  Briefcase, Wrench, Building2, User, MapPin, ShieldCheck, Star,
} from 'lucide-react-native';
import { useJobs, useSearchCompanies, useSearchProfessionals } from '@/src/hooks/useJobSeeker';
import { useServices } from '@/src/hooks/useServices';
import { useAuthStore } from '@/src/store/authStore';
import { useGuestModal } from '@/src/hooks/useGuestModal';

type Tab = 'jobs' | 'services' | 'companies' | 'professionals';

const TABS: { id: Tab; label: string; Icon: typeof Briefcase }[] = [
  { id: 'jobs',          label: 'Jobs',       Icon: Briefcase  },
  { id: 'services',      label: 'Services',   Icon: Wrench     },
  { id: 'companies',     label: 'Companies',  Icon: Building2  },
  { id: 'professionals', label: 'People',     Icon: User       },
];

const JOB_FILTERS = ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship'];

export default function SearchScreen() {
  const insets   = useSafeAreaInsets();
  const scheme   = useColorScheme();
  const isDark   = scheme === 'dark';
  const isGuest  = useAuthStore((s) => s.isGuest);
  const { visible, options, showGuestModal, hideGuestModal } = useGuestModal();

  const inputRef = useRef<TextInput>(null);

  const [query,         setQuery]         = useState('');
  const [activeTab,     setActiveTab]     = useState<Tab>('jobs');
  const [showFilters,   setShowFilters]   = useState(false);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const toggleFilter = useCallback((f: string) => {
    setActiveFilters((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  }, []);

  const { data: jobs,      isLoading: jobsLoading }    = useJobs({
    search:  query || undefined,
    isRemote: activeFilters.includes('Remote') ? true : undefined,
    jobType:  activeFilters.includes('Full-time')  ? 'full_time'
            : activeFilters.includes('Part-time')  ? 'part_time'
            : activeFilters.includes('Contract')   ? 'contract'
            : activeFilters.includes('Internship') ? 'internship'
            : undefined,
  });
  const { data: services,   isLoading: servicesLoading }     = useServices({ search: query || undefined });
  const { data: companies  = [], isLoading: companiesLoading }    = useSearchCompanies(query || undefined);
  const { data: professionals = [], isLoading: professionalsLoading } = useSearchProfessionals(query || undefined);

  const isLoading =
    activeTab === 'jobs'          ? jobsLoading
    : activeTab === 'services'    ? servicesLoading
    : activeTab === 'companies'   ? companiesLoading
    : professionalsLoading;

  const resultCount =
    activeTab === 'jobs'          ? (jobs ?? []).length
    : activeTab === 'services'    ? (services ?? []).length
    : activeTab === 'companies'   ? companies.length
    : professionals.length;

  // ── colours ──────────────────────────────────────────────────────────────
  const bg          = isDark ? '#0F172A' : '#F8FAFC';
  const headerBg    = isDark ? '#1E293B' : '#fff';
  const inputBg     = isDark ? '#334155' : '#F1F5F9';
  const inputColor  = isDark ? '#F1F5F9' : '#0F172A';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const textPrimary = isDark ? '#F1F5F9' : '#0F172A';
  const textMuted   = isDark ? '#94A3B8' : '#64748B';
  const cardBg      = isDark ? '#1E293B' : '#fff';

  // ── tab switch ────────────────────────────────────────────────────────────
  const switchTab = useCallback((id: Tab) => {
    setActiveTab(id);
    setShowFilters(false);
    Keyboard.dismiss();
  }, []);

  // ── list data ─────────────────────────────────────────────────────────────
  type ListItem =
    | { _type: 'job';          data: NonNullable<typeof jobs>[number] }
    | { _type: 'service';      data: NonNullable<typeof services>[number] }
    | { _type: 'company';      data: typeof companies[number] }
    | { _type: 'professional'; data: typeof professionals[number] };

  const listData: ListItem[] =
    activeTab === 'jobs'
      ? (jobs ?? []).map((d) => ({ _type: 'job', data: d }))
    : activeTab === 'services'
      ? (services ?? []).map((d) => ({ _type: 'service', data: d }))
    : activeTab === 'companies'
      ? companies.map((d) => ({ _type: 'company', data: d }))
      : professionals.map((d) => ({ _type: 'professional', data: d }));

  const renderItem = useCallback(({ item }: { item: ListItem }) => {
    if (item._type === 'job') {
      return (
        <View style={styles.itemWrap}>
          <JobCard
            job={item.data}
            company={item.data.company ?? undefined}
            onPress={() => router.push(`/job/${item.data.id}`)}
            onBookmark={() =>
              isGuest
                ? showGuestModal({ title: 'Sign in to Save Jobs', message: 'Bookmark jobs and track your applications.', action: 'save' })
                : undefined
            }
            isGuest={isGuest}
          />
        </View>
      );
    }
    if (item._type === 'service') {
      return (
        <View style={styles.itemWrap}>
          <ServiceCard
            service={item.data}
            provider={item.data.provider ?? undefined}
            onPress={() => router.push(`/service/${item.data.id}`)}
          />
        </View>
      );
    }
    if (item._type === 'company') {
      const c = item.data;
      return (
        <Pressable
          style={styles.itemWrap}
          onPress={() => router.push(`/company/${c.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`View ${c.name}`}
        >
          <View style={[styles.rowCard, { backgroundColor: cardBg, borderColor }]}>
            <Avatar name={c.name} uri={c.logo_url} size={48} />
            <View style={styles.rowInfo}>
              <View style={styles.rowTitleRow}>
                <Text style={[styles.rowTitle, { color: textPrimary }]} numberOfLines={1}>{c.name}</Text>
                {c.verification_status === 'verified' && (
                  <ShieldCheck size={14} color="#2563EB" strokeWidth={2} />
                )}
              </View>
              {c.industry ? (
                <Text style={[styles.rowSub, { color: textMuted }]} numberOfLines={1}>{c.industry}</Text>
              ) : null}
              {c.location ? (
                <View style={styles.locationRow}>
                  <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                  <Text style={[styles.rowMeta, { color: textMuted }]} numberOfLines={1}> {c.location}</Text>
                </View>
              ) : null}
            </View>
            {c.employee_count ? (
              <Badge variant="neutral">{c.employee_count}+</Badge>
            ) : null}
          </View>
        </Pressable>
      );
    }
    // professional
    const p = item.data;
    return (
      <Pressable
        style={styles.itemWrap}
        onPress={() => router.push(`/profile/${p.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`View ${p.full_name}`}
      >
        <View style={[styles.rowCard, { backgroundColor: cardBg, borderColor }]}>
          <Avatar name={p.full_name} uri={p.avatar_url} size={48} />
          <View style={styles.rowInfo}>
            <View style={styles.rowTitleRow}>
              <Text style={[styles.rowTitle, { color: textPrimary }]} numberOfLines={1}>{p.full_name}</Text>
              {p.verification_status === 'verified' && (
                <ShieldCheck size={14} color="#2563EB" strokeWidth={2} />
              )}
            </View>
            {p.professional_title ? (
              <Text style={[styles.rowSub, { color: textMuted }]} numberOfLines={1}>{p.professional_title}</Text>
            ) : null}
            {p.location ? (
              <View style={styles.locationRow}>
                <MapPin size={11} color="#94A3B8" strokeWidth={2} />
                <Text style={[styles.rowMeta, { color: textMuted }]} numberOfLines={1}> {p.location}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.ratingWrap}>
            <Star size={11} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
            <Text style={[styles.ratingText, { color: textPrimary }]}> {p.rating?.toFixed(1) ?? '—'}</Text>
          </View>
        </View>
      </Pressable>
    );
  }, [isGuest, showGuestModal, cardBg, borderColor, textPrimary, textMuted]);

  const emptyIcon = {
    jobs:          <Briefcase  size={48} color="#2563EB" strokeWidth={1.5} />,
    services:      <Wrench     size={48} color="#14B8A6" strokeWidth={1.5} />,
    companies:     <Building2  size={48} color="#F59E0B" strokeWidth={1.5} />,
    professionals: <User       size={48} color="#8B5CF6" strokeWidth={1.5} />,
  }[activeTab];

  const emptyTitle = {
    jobs:          query ? 'No jobs found'          : 'Search for jobs',
    services:      query ? 'No services found'      : 'Search for services',
    companies:     query ? 'No companies found'     : 'Search for companies',
    professionals: query ? 'No professionals found' : 'Search for professionals',
  }[activeTab];

  const emptyDesc = {
    jobs:          query ? `No results for "${query}". Try different keywords.` : 'Type above to search open positions.',
    services:      query ? `No results for "${query}". Try different keywords.` : 'Type above to find skilled professionals.',
    companies:     query ? `No results for "${query}".`                         : 'Type above to find companies hiring near you.',
    professionals: query ? `No results for "${query}".`                         : 'Type above to find skilled professionals near you.',
  }[activeTab];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {/* ── STATUS BAR SPACER ── */}
      <View style={{ height: insets.top, backgroundColor: headerBg }} />

      {/* ── SEARCH HEADER ── */}
      <View style={[styles.header, { backgroundColor: headerBg, borderBottomColor: borderColor }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={22} color={textPrimary} strokeWidth={2} />
        </Pressable>

        <View style={[styles.inputWrap, { backgroundColor: inputBg }]}>
          <Search size={17} color="#94A3B8" strokeWidth={2} />
          <TextInput
            ref={inputRef}
            style={[styles.input, { color: inputColor }]}
            placeholder="Search jobs, services, companies…"
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoFocus
            returnKeyType="search"
            onSubmitEditing={Keyboard.dismiss}
            accessibilityLabel="Search input"
          />
          {query ? (
            <Pressable
              onPress={() => { setQuery(''); inputRef.current?.focus(); }}
              hitSlop={10}
              accessibilityLabel="Clear search"
            >
              <X size={17} color="#94A3B8" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        {activeTab === 'jobs' ? (
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            hitSlop={12}
            style={[styles.filterBtn, showFilters && { backgroundColor: '#EFF6FF' }]}
            accessibilityLabel="Toggle filters"
          >
            <SlidersHorizontal size={20} color={showFilters ? '#2563EB' : textMuted} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      {/* ── TABS ── */}
      <View style={[styles.tabsBar, { backgroundColor: headerBg, borderBottomColor: borderColor }]}>
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <Pressable
              key={id}
              onPress={() => switchTab(id)}
              style={[styles.tab, active && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${label} tab`}
            >
              <Icon size={14} color={active ? '#2563EB' : '#94A3B8'} strokeWidth={2} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* ── JOB FILTERS ── */}
      {showFilters && activeTab === 'jobs' ? (
        <View style={[styles.filtersBar, { backgroundColor: headerBg, borderBottomColor: borderColor }]}>
          <FlatList
            horizontal
            data={JOB_FILTERS}
            keyExtractor={(f) => f}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersList}
            renderItem={({ item: f }) => {
              const on = activeFilters.includes(f);
              return (
                <Pressable
                  onPress={() => toggleFilter(f)}
                  style={[styles.chip, on && styles.chipActive]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextActive]}>{f}</Text>
                  {on ? <X size={11} color="#2563EB" strokeWidth={2.5} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      ) : null}

      {/* ── RESULT COUNT ── */}
      {query ? (
        <View style={[styles.resultBar, { backgroundColor: bg }]}>
          <Text style={[styles.resultText, { color: textMuted }]}>
            {isLoading
              ? 'Searching…'
              : `${resultCount} result${resultCount !== 1 ? 's' : ''} for "${query}"`}
          </Text>
        </View>
      ) : null}

      {/* ── RESULTS ── */}
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={[styles.loadingText, { color: textMuted }]}>Searching…</Text>
        </View>
      ) : listData.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDesc}
          />
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item, i) =>
            item._type === 'job'          ? item.data.id
            : item._type === 'service'   ? item.data.id
            : item._type === 'company'   ? item.data.id
            : item._type === 'professional' ? item.data.id
            : String(i)
          }
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
        />
      )}

      <GuestSignInModal
        visible={visible}
        onClose={hideGuestModal}
        title={options.title}
        message={options.message}
        action={options.action}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  // ── Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    padding: 0,
    margin: 0,
  },
  filterBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Tabs
  tabsBar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: 'transparent',
  },
  tabActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: '#2563EB',
  },

  // ── Filters
  filtersBar: {
    borderBottomWidth: 1,
    paddingVertical: 8,
  },
  filtersList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  chipTextActive: {
    color: '#2563EB',
    fontWeight: '600',
  },

  // ── Result count
  resultBar: {
    paddingHorizontal: 20,
    paddingVertical: 6,
  },
  resultText: {
    fontSize: 13,
  },

  // ── Loading / empty
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  // ── List
  list: {
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  itemWrap: {
    marginBottom: 10,
  },

  // ── Row cards (companies / professionals)
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  rowSub: {
    fontSize: 13,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  rowMeta: {
    fontSize: 12,
  },
  ratingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FFFBEB',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
