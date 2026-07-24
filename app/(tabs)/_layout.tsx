import { Tabs } from 'expo-router';
import { Home, Briefcase, Wrench, MessageCircle, User, MapPin, Lock } from 'lucide-react-native';
import { Platform, View } from 'react-native';
import { useAuthStore } from '@/src/store/authStore';

const tabIcon = (Icon: typeof Home) => ({ color, size }: { color: string; size: number }) => (
  <Icon color={color} size={size} strokeWidth={2} />
);

function RestrictedTabIcon({ Icon, color, size }: { Icon: typeof Home; color: string; size: number }) {
  return (
    <View style={{ position: 'relative' }}>
      <Icon color={color} size={size} strokeWidth={2} />
      <View style={{
        position: 'absolute',
        bottom: -2,
        right: -4,
        backgroundColor: '#F59E0B',
        borderRadius: 6,
        width: 12,
        height: 12,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Lock size={7} color="#fff" strokeWidth={3} />
      </View>
    </View>
  );
}

export default function TabLayout() {
  const isGuest = useAuthStore((s) => s.isGuest);

  const restrictedIcon = (Icon: typeof Home) =>
    ({ color, size }: { color: string; size: number }) =>
      isGuest
        ? <RestrictedTabIcon Icon={Icon} color={color} size={size} />
        : <Icon color={color} size={size} strokeWidth={2} />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2E8F0',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 84 : 62,
          paddingBottom: Platform.OS === 'ios' ? 24 : 6,
          paddingTop: 8,
          elevation: 8,
          shadowColor: '#0F172A',
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -2 },
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: tabIcon(Home),
          tabBarAccessibilityLabel: 'Home',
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
        name="services"
        options={{
          title: 'Services',
          tabBarIcon: tabIcon(Wrench),
          tabBarAccessibilityLabel: 'Services',
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: tabIcon(MapPin),
          tabBarAccessibilityLabel: 'Map',
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarIcon: restrictedIcon(MessageCircle),
          tabBarAccessibilityLabel: isGuest ? 'Messages — sign in required' : 'Messages',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: restrictedIcon(User),
          tabBarAccessibilityLabel: isGuest ? 'Profile — sign in required' : 'Profile',
        }}
      />
    </Tabs>
  );
}
