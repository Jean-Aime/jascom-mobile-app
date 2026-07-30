import { useState, useCallback, useRef } from 'react';
import {
  View, StyleSheet, Pressable, FlatList,
  TextInput, ActivityIndicator, KeyboardAvoidingView,
  Platform, Keyboard,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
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
import { rw, rh, rf } from '@/src/utils/responsive';

type Tab = 'jobs' | 'services' | 'companies' | 'professionals';

const TABS: { id: Tab; label: string; Icon: typeof Briefcase }[] = [
  { id: 'jobs',          label: 'Jobs',      Icon: Briefcase },
  { id: 'services',      label: 'Services',  Icon: Wrench    },
  { id: 'companies',     label: 'Companies', Icon: Building2 },
  { id: 'professionals', label: 'People',    Icon: User      },
];

const JOB_FILTERS = ['Full-time', 'Part-time', 'Remote', 'Contract', 'Internship'];

const ACCENT: Record<Tab, string> = {
  jobs:          '#2563EB',
  services:      '#14B8A6',
  companies:     '#F59E0B',
  professionals: '#8B5CF6',
};

export default function SearchScreen() {
  const insets  = useSafeAreaInsets();
  const isGuest = useAuthStore((s) => s.isGuest);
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

  const { data: jobs,            isLoading: jobsLoading }          = useJobs({
    search:   query || undefined,
    isRemote: activeFilters.includes('Remote') ? true : undefined,
    jobType:  activeFilters.includes('Full-time')  ? 'full_time'
            : activeFilters.includes('Part-time')  ? 'part_time'
            : activeFilters.includes('Contract')   ? 'contract'
            : activeFilters.includes('Internship') ? 'internship'
            : undefined,
  });
  const { data: services,        isLoading: servicesLoading }      = useServices({ search: query || undefined });
  const { data: companies  = [], isLoading: companiesLoading }     = useSearchCompanies(query || undefined);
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

  const switchTab = useCallback((id: Tab) => {
    setActiveTab(id);
    setShowFilters(false);
    Keyboard.dismiss();
  }, []);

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
          <View style={styles.rowCard}>
            <View style={[styles.accentBar, { backgroundColor: ACCENT.companies }]} />
            <View style={styles.rowInner}>
              <Avatar name={c.name} uri={c.logo_url} size={rw(44)} />
              <View style={styles.rowInfo}>
                <View style={styles.rowTitleRow}>
                  <Text style={styles.rowTitle} numberOfLines={1}>{c.name}</Text>
                  {c.verification_status === 'verified' && (
                    <ShieldCheck size={rw(13)} color="#2563EB" strokeWidth={2} />
                  )}
                </View>
                {c.industry ? (
                  <Text style={styles.rowSub} numberOfLines={1}>{c.industry}</Text>
                ) : null}
                {c.location ? (
                  <View style={styles.metaRow}>
                    <MapPin size={rw(11)} color="#94A3B8" strokeWidth={2} />
                    <Text style={styles.rowMeta} numberOfLines={1}> {c.location}</Text>
                  </View>
                ) : null}
              </View>
              {c.employee_count ? (
                <View style={styles.countPill}>
                  <Text style={styles.countText}>{c.employee_count}+</Text>
                </View>
              ) : null}
            </View>
          </View>
        </Pressable>
      );
    }
    const p = item.data;
    return (
      <Pressable
        style={styles.itemWrap}
        onPress={() => router.push(`/profile/${p.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`View ${p.full_name}`}
      >
        <View style={styles.rowCard}>
          <View style={[styles.accentBar, { backgroundColor: ACCENT.professionals }]} />
          <View style={styles.rowInner}>
            <Avatar name={p.full_name} uri={p.avatar_url} size={rw(44)} />
            <View style={styles.rowInfo}>
              <View style={styles.rowTitleRow}>
                <Text style={styles.rowTitle} numberOfLines={1}>{p.full_name}</Text>
                {p.verification_status === 'verified' && (
                  <ShieldCheck size={rw(13)} color="#2563EB" strokeWidth={2} />
                )}
              </View>
              {p.professional_title ? (
                <Text style={styles.rowSub} numberOfLines={1}>{p.professional_title}</Text>
              ) : null}
              {p.location ? (
                <View style={styles.metaRow}>
                  <MapPin size={rw(11)} color="#94A3B8" strokeWidth={2} />
                  <Text style={styles.rowMeta} numberOfLines={1}> {p.location}</Text>
                </View>
              ) : null}
            </View>
            <View style={styles.ratingPill}>
              <Star size={rw(11)} color="#F59E0B" strokeWidth={2} fill="#F59E0B" />
              <Text style={styles.ratingText}> {p.rating?.toFixed(1) ?? '—'}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  }, [isGuest, showGuestModal]);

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
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {/* ── GRADIENT HEADER ── */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.header, { paddingTop: insets.top + rh(12) }]}
      >
        {/* Back */}
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.frostedBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={rw(20)} color="#fff" strokeWidth={2} />
        </Pressable>

        {/* Search input */}
        <View style={styles.inputWrap}>
          <Search size={rw(16)} color="rgba(255,255,255,0.5)" strokeWidth={2} />
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Search jobs, services, companies…"
            placeholderTextColor="rgba(255,255,255,0.4)"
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
              <X size={rw(16)} color="rgba(255,255,255,0.5)" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter toggle (jobs only) */}
        {activeTab === 'jobs' ? (
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            hitSlop={12}
            style={[styles.frostedBtn, showFilters && styles.frostedBtnActive]}
            accessibilityLabel="Toggle filters"
          >
            <SlidersHorizontal size={rw(18)} color={showFilters ? '#60A5FA' : 'rgba(255,255,255,0.7)'} strokeWidth={2} />
          </Pressable>
        ) : null}
      </LinearGradient>

      {/* ── TABS ── */}
      <View style={styles.tabsBar}>
        {TABS.map(({ id, label, Icon }, i) => {
          const active = activeTab === id;
          return (
            <Pressable
              key={id}
              onPress={() => switchTab(id)}
              style={[styles.tab, i > 0 && { marginLeft: rw(6) }, active && styles.tabActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${label} tab`}
            >
              <Icon size={rw(13)} color={active ? '#fff' : '#64748B'} strokeWidth={2} />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* ── JOB FILTERS ── */}
      {showFilters && activeTab === 'jobs' ? (
        <View style={styles.filtersBar}>
          <FlatList
            horizontal
            data={JOB_FILTERS}
            keyExtractor={(f) => f}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersList}
            renderItem={({ item: f, index }) => {
              const on = activeFilters.includes(f);
              return (
                <Pressable
                  onPress={() => toggleFilter(f)}
                  style={[styles.chip, index > 0 && { marginLeft: rw(8) }, on && styles.chipActive]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextActive]}>{f}</Text>
                  {on ? <X size={rw(11)} color="#2563EB" strokeWidth={2.5} style={{ marginLeft: rw(3) }} /> : null}
                </Pressable>
              );
            }}
          />
        </View>
      ) : null}

      {/* ── RESULT COUNT ── */}
      {query ? (
        <View style={styles.resultBar}>
          <Text style={styles.resultText}>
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
          <Text style={styles.loadingText}>Searching…</Text>
        </View>
      ) : listData.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDesc} />
        </View>
      ) : (
        <FlatList
          data={listData}
          keyExtractor={(item, i) => item.data.id ?? String(i)}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + rh(24) }]}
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
  root: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  // ── Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rw(16),
    paddingBottom: rh(14),
  },
  frostedBtn: {
    width: rw(34),
    height: rw(34),
    borderRadius: rw(10),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  frostedBtnActive: {
    backgroundColor: 'rgba(96,165,250,0.25)',
    borderColor: 'rgba(96,165,250,0.4)',
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rw(12),
    paddingHorizontal: rw(12),
    paddingVertical: Platform.OS === 'ios' ? rh(9) : rh(7),
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    marginLeft: rw(10),
    marginRight: rw(10),
  },
  input: {
    flex: 1,
    fontSize: rf(14),
    color: '#fff',
    padding: 0,
    margin: 0,
    marginLeft: rw(8),
  },

  // ── Tabs
  tabsBar: {
    flexDirection: 'row',
    paddingHorizontal: rw(14),
    paddingVertical: rh(10),
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rh(8),
    borderRadius: rw(10),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  tabText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#64748B',
    marginLeft: rw(4),
  },
  tabTextActive: {
    color: '#fff',
  },

  // ── Filters
  filtersBar: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: rh(8),
  },
  filtersList: {
    paddingHorizontal: rw(16),
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rw(12),
    paddingVertical: rh(6),
    borderRadius: rw(16),
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  chipText: {
    fontSize: rf(12),
    fontWeight: '500',
    color: '#475569',
  },
  chipTextActive: {
    color: '#2563EB',
    fontWeight: '600',
  },

  // ── Result count
  resultBar: {
    paddingHorizontal: rw(20),
    paddingVertical: rh(6),
    backgroundColor: '#F8FAFC',
  },
  resultText: {
    fontSize: rf(12),
    color: '#64748B',
  },

  // ── Loading / empty
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: rf(14),
    color: '#64748B',
    marginTop: rh(10),
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },

  // ── List
  list: {
    paddingTop: rh(10),
    paddingHorizontal: rw(16),
  },
  itemWrap: {
    marginBottom: rh(10),
  },

  // ── Row cards (companies / professionals)
  rowCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: rw(14),
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.06)' },
    }),
  },
  accentBar: {
    width: rw(4),
  },
  rowInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: rw(14),
  },
  rowInfo: {
    flex: 1,
    marginLeft: rw(10),
  },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
    marginRight: rw(4),
  },
  rowSub: {
    fontSize: rf(12),
    color: '#64748B',
    marginTop: rh(2),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rh(3),
  },
  rowMeta: {
    fontSize: rf(11),
    color: '#94A3B8',
  },
  countPill: {
    paddingHorizontal: rw(8),
    paddingVertical: rh(3),
    borderRadius: rw(8),
    backgroundColor: '#F1F5F9',
    marginLeft: rw(8),
  },
  countText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#475569',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rw(8),
    paddingVertical: rh(4),
    borderRadius: rw(8),
    backgroundColor: '#FFFBEB',
    marginLeft: rw(8),
  },
  ratingText: {
    fontSize: rf(12),
    fontWeight: '700',
    color: '#0F172A',
  },
});
