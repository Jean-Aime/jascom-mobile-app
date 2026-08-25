import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { Home, Briefcase, Users, MapPin, User } from 'lucide-react-native';
import { Text } from '@/src/components/ui/Text';
import { shadow } from '@/src/lib/shadow';
import { colors, spacing } from '@/src/styles/tokens';
import { rw, rh, rf } from '@/src/utils/responsive';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const TAB_ICONS: Record<string, typeof Home> = {
  dashboard: Home,
  jobs: Briefcase,
  map: MapPin,
  applicants: Users,
  profile: User,
};

const TAB_LABELS: Record<string, string> = {
  dashboard: 'Home',
  jobs: 'Jobs',
  map: 'Nearby',
  applicants: 'Applicants',
  profile: 'Profile',
};

const TAB_ORDER = ['dashboard', 'jobs', 'map', 'applicants', 'profile'];

export function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  return (
    <View style={s.container}>
      <View style={s.tabRow}>
        {TAB_ORDER.map((tabKey, index) => {
          const route = state.routes.find((r) => r.name === tabKey);
          if (!route) return null;

          const isFocused = state.index === index;
          const isMap = tabKey === 'map';
          const Icon = TAB_ICONS[tabKey] ?? Home;
          const label = TAB_LABELS[tabKey] ?? tabKey;

          if (isMap) {
            return (
              <Pressable
                key={tabKey}
                onPress={() => navigation.navigate(route.name)}
                style={s.mapContainer}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={label}
              >
                <View style={[s.mapBtn, isFocused && s.mapBtnActive]}>
                  <MapPin
                    size={rw(26)}
                    color={isFocused ? '#fff' : colors.primary}
                    strokeWidth={2.5}
                  />
                </View>
                <Text style={[s.mapLabel, isFocused && s.mapLabelActive]}>{label}</Text>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={tabKey}
              onPress={() => navigation.navigate(route.name)}
              style={s.tabItem}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={label}
            >
              <View style={[s.iconWrap, isFocused && s.iconWrapActive]}>
                <Icon
                  size={rw(22)}
                  color={isFocused ? colors.primary : colors.textPlaceholder}
                  strokeWidth={isFocused ? 2.5 : 1.8}
                />
              </View>
              <Text style={[s.tabLabel, isFocused && s.tabLabelActive]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    backgroundColor: colors.bgCard,
    borderTopWidth: 0,
    paddingTop: rh(6),
    paddingBottom: Platform.OS === 'ios' ? rh(10) : rh(6),
    ...shadow({ blur: 16, color: '#0F172A', opacity: 0.1, offsetY: -4, elevation: 12 }),
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: rh(2),
    gap: rh(4),
  },
  iconWrap: {
    width: rw(40),
    height: rw(40),
    borderRadius: rw(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primaryLight,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: colors.textPlaceholder,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },

  // ── Map Center Button ──
  mapContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: rh(2),
    marginTop: -rw(22),
  },
  mapBtn: {
    width: rw(62),
    height: rw(62),
    borderRadius: rw(31),
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primary,
    ...shadow({ blur: 20, color: colors.primary, opacity: 0.3, offsetY: 4, elevation: 14 }),
  },
  mapBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
    ...shadow({ blur: 24, color: colors.primary, opacity: 0.4, offsetY: 6, elevation: 16 }),
  },
  mapLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textPlaceholder,
    marginTop: rh(4),
  },
  mapLabelActive: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
});
