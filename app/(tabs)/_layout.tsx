import { Tabs } from 'expo-router';
import { Home, Briefcase, Wrench, MessageCircle, User, MapPin } from 'lucide-react-native';
import { Platform } from 'react-native';

const tabIcon = (Icon: typeof Home) => ({ color, size }: { color: string; size: number }) => (
  <Icon color={color} size={size} strokeWidth={2} />
);

export default function TabLayout() {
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
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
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
          tabBarIcon: tabIcon(MessageCircle),
          tabBarAccessibilityLabel: 'Messages',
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
    </Tabs>
  );
}
