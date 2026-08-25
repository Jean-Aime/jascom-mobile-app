import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { Home, Briefcase, Users, MapPin, User } from 'lucide-react-native';
import { CustomTabBar } from '@/src/components/employer/CustomTabBar';
import { shadow } from '@/src/lib/shadow';
import { colors, radii } from '@/src/styles/tokens';
import { rw, rh } from '@/src/utils/responsive';

const tabIcon = (Icon: typeof Home) => ({ color, size }: { color: string; size: number }) => (
  <Icon color={color} size={size} strokeWidth={2} />
);

export default function EmployerLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textPlaceholder,
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Home',
          tabBarIcon: tabIcon(Home),
          tabBarAccessibilityLabel: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: 'Jobs',
          tabBarIcon: tabIcon(Briefcase),
          tabBarAccessibilityLabel: 'Jobs',
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Nearby',
          tabBarIcon: tabIcon(MapPin),
          tabBarAccessibilityLabel: 'Nearby Employers',
        }}
      />
      <Tabs.Screen
        name="applicants"
        options={{
          title: 'Applicants',
          tabBarIcon: tabIcon(Users),
          tabBarAccessibilityLabel: 'Applicants',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: tabIcon(User),
          tabBarAccessibilityLabel: 'Profile',
        }}
      />
      {/* Hidden screens — accessible via navigation but not shown in tab bar */}
      <Tabs.Screen
        name="interviews"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="job-create"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="candidates"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="interview-schedule"
        options={{ href: null }}
      />
    </Tabs>
  );
}
