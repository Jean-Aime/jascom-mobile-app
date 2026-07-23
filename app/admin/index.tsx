import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Users, Building2, Briefcase, Wrench, Calendar, FileText,
  Flag, ShieldCheck, Bell, FileEdit, BarChart3, Settings,
  ScrollText, LayoutDashboard, ArrowLeft, UserCheck, Star,
  MessageSquare, TrendingUp, AlertCircle,
} from 'lucide-react-native';
import { useAdminDashboardStats } from '@/src/hooks/useAdmin';
import { useAuthStore } from '@/src/store/authStore';

const menuItems = [
  { icon: Users, label: 'Users', color: '#2563EB', route: '/admin/users' as const },
  { icon: Building2, label: 'Companies', color: '#14B8A6', route: '/admin/companies' as const },
  { icon: UserCheck, label: 'Professionals', color: '#22C55E', route: '/admin/professionals' as const },
  { icon: Briefcase, label: 'Jobs', color: '#F59E0B', route: '/admin/jobs' as const },
  { icon: Wrench, label: 'Services', color: '#8B5CF6', route: '/admin/services' as const },
  { icon: Calendar, label: 'Bookings', color: '#EC4899', route: '/admin/bookings' as const },
  { icon: FileText, label: 'Applications', color: '#06B6D4', route: '/admin/applications' as const },
  { icon: Flag, label: 'Reports', color: '#EF4444', route: '/admin/reports' as const },
  { icon: ShieldCheck, label: 'Verification', color: '#3B82F6', route: '/admin/verification' as const },
  { icon: ScrollText, label: 'Moderation', color: '#6366F1', route: '/admin/moderation' as const },
  { icon: Bell, label: 'Notifications', color: '#F97316', route: '/admin/notifications' as const },
  { icon: FileEdit, label: 'CMS', color: '#84CC16', route: '/admin/cms' as const },
  { icon: BarChart3, label: 'Analytics', color: '#0EA5E9', route: '/admin/analytics' as const },
  { icon: Settings, label: 'Settings', color: '#64748B', route: '/admin/settings' as const },
  { icon: ScrollText, label: 'Audit Logs', color: '#7C3AED', route: '/admin/audit-logs' as const },
];

export default function AdminDashboardScreen() {
  const profile = useAuthStore((s) => s.profile);
  const { data: stats, isLoading, error } = useAdminDashboardStats();

  const statCards = [
    { icon: Users, label: 'Total Users', value: stats?.totalUsers ?? 0, color: '#2563EB', bg: '#EFF6FF' },
    { icon: TrendingUp, label: 'Active Users', value: stats?.activeUsers ?? 0, color: '#22C55E', bg: '#F0FDF4' },
    { icon: Users, label: 'Online Now', value: stats?.onlineUsers ?? 0, color: '#14B8A6', bg: '#F0FDFA' },
    { icon: Briefcase, label: 'Job Seekers', value: stats?.jobSeekers ?? 0, color: '#F59E0B', bg: '#FFFBEB' },
    { icon: Building2, label: 'Employers', value: stats?.employers ?? 0, color: '#8B5CF6', bg: '#F5F3FF' },
    { icon: Users, label: 'Customers', value: stats?.customers ?? 0, color: '#EC4899', bg: '#FDF2F8' },
    { icon: UserCheck, label: 'Professionals', value: stats?.professionals ?? 0, color: '#06B6D4', bg: '#ECFEFF' },
    { icon: Building2, label: 'Companies', value: stats?.companies ?? 0, color: '#3B82F6', bg: '#EFF6FF' },
    { icon: Briefcase, label: 'Jobs', value: stats?.jobs ?? 0, color: '#F97316', bg: '#FFF7ED' },
    { icon: Wrench, label: 'Services', value: stats?.services ?? 0, color: '#84CC16', bg: '#F7FEE7' },
    { icon: Calendar, label: 'Bookings', value: stats?.bookings ?? 0, color: '#EC4899', bg: '#FDF2F8' },
    { icon: FileText, label: 'Applications', value: stats?.applications ?? 0, color: '#06B6D4', bg: '#ECFEFF' },
    { icon: MessageSquare, label: 'Messages', value: stats?.messages ?? 0, color: '#6366F1', bg: '#EEF2FF' },
    { icon: Star, label: 'Reviews', value: stats?.reviews ?? 0, color: '#F59E0B', bg: '#FFFBEB' },
    { icon: Flag, label: 'Reports', value: stats?.reports ?? 0, color: '#EF4444', bg: '#FEF2F2' },
    { icon: ShieldCheck, label: 'Verifications', value: stats?.verificationsPending ?? 0, color: '#0EA5E9', bg: '#F0F9FF' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.replace('/(tabs)')} hitSlop={8}>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text variant="h3" weight="bold" className="text-neutral-900">Admin Dashboard</Text>
          <Text variant="caption" className="text-neutral-500">{profile?.admin_role?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())} · {profile?.full_name}</Text>
        </View>
        <Pressable onPress={() => router.push('/admin/settings')} hitSlop={8}>
          <Settings size={22} color="#475569" strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {error ? (
          <View style={styles.errorBanner}>
            <AlertCircle size={18} color="#EF4444" strokeWidth={2} />
            <Text variant="caption" className="text-danger-500 ml-2">Failed to load some stats</Text>
          </View>
        ) : null}

        {/* Stats grid */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-4 mb-3">Platform Overview</Text>
        {isLoading ? (
          <Text variant="body" className="text-neutral-400">Loading stats...</Text>
        ) : (
          <View style={styles.statsGrid}>
            {statCards.map((stat) => (
              <Card key={stat.label} className="flex-1" padded={false}>
                <View style={[styles.statIcon, { backgroundColor: stat.bg }]}>
                  <stat.icon size={18} color={stat.color} strokeWidth={2} />
                </View>
                <Text variant="h4" weight="bold" className="text-neutral-900 mt-2">{stat.value}</Text>
                <Text variant="caption" className="text-neutral-500 text-center">{stat.label}</Text>
              </Card>
            ))}
          </View>
        )}

        {/* Management menu */}
        <Text variant="h4" weight="bold" className="text-neutral-900 mt-6 mb-3">Management</Text>
        <View style={styles.menuGrid}>
          {menuItems.map((item) => (
            <Pressable key={item.label} onPress={() => router.push(item.route)} style={styles.menuItem}>
              <Card className="items-center" padded={false}>
                <View style={[styles.menuIcon, { backgroundColor: `${item.color}15` }]}>
                  <item.icon size={22} color={item.color} strokeWidth={2} />
                </View>
                <Text variant="caption" weight="medium" className="text-neutral-700 mt-2 text-center">{item.label}</Text>
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#FEF2F2', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  menuItem: { width: '31%', flexGrow: 1 },
  menuIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
