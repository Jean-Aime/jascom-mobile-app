import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, TrendingUp, Users, Briefcase, Wrench, Calendar, FileText, BarChart3 } from 'lucide-react-native';
import { useAdminAnalytics } from '@/src/hooks/useAdmin';

const periods = [
  { id: 'daily' as const, label: 'Daily' },
  { id: 'weekly' as const, label: 'Weekly' },
  { id: 'monthly' as const, label: 'Monthly' },
];

export default function AdminAnalyticsScreen() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const { data, isLoading } = useAdminAnalytics(period);

  const charts = [
    { title: 'User Growth', data: data?.userGrowth, icon: Users, color: '#2563EB' },
    { title: 'Job Activity', data: data?.jobGrowth, icon: Briefcase, color: '#F59E0B' },
    { title: 'Service Activity', data: data?.serviceGrowth, icon: Wrench, color: '#14B8A6' },
    { title: 'Booking Trends', data: data?.bookingGrowth, icon: Calendar, color: '#EC4899' },
    { title: 'Applications', data: data?.applicationGrowth, icon: FileText, color: '#06B6D4' },
  ];

  const getMaxValue = (chartData: Record<string, number> | undefined) => {
    if (!chartData) return 1;
    const values = Object.values(chartData);
    return Math.max(...values, 1);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Analytics</Text>
      </View>

      <View style={styles.periodRow}>
        {periods.map((p) => (
          <Pressable key={p.id} onPress={() => setPeriod(p.id)} style={[styles.periodChip, period === p.id && styles.periodChipActive]}>
            <Text variant="label" weight="medium" className={period === p.id ? 'text-primary-600' : 'text-neutral-500'}>{p.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {isLoading ? (
          <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading analytics...</Text></View>
        ) : (
          <>
            {charts.map((chart) => {
              const maxVal = getMaxValue(chart.data);
              const entries = chart.data ? Object.entries(chart.data).sort((a, b) => a[0].localeCompare(b[0])) : [];
              const total = entries.reduce((sum, [, v]) => sum + v, 0);

              return (
                <Card key={chart.title} className="mb-4">
                  <View style={styles.chartHeader}>
                    <View style={[styles.chartIcon, { backgroundColor: `${chart.color}15` }]}>
                      <chart.icon size={18} color={chart.color} strokeWidth={2} />
                    </View>
                    <Text variant="label" weight="semiBold" className="text-neutral-900">{chart.title}</Text>
                    <Text variant="caption" className="text-neutral-500 ml-auto">{total} total</Text>
                  </View>
                  {entries.length > 0 ? (
                    <View style={styles.barChart}>
                      {entries.map(([key, value]) => (
                        <View key={key} style={styles.barCol}>
                          <View style={styles.barWrap}>
                            <View style={[styles.bar, { height: `${(value / maxVal) * 100}%`, backgroundColor: chart.color }]} />
                          </View>
                          <Text variant="caption" className="text-neutral-400" style={{ fontSize: 9 }}>{key.replace('Bucket ', 'B')}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text variant="body" className="text-neutral-400 text-center mt-4">No data for this period</Text>
                  )}
                </Card>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  periodRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 8 },
  periodChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E2E8F0' },
  periodChipActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  chartIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 },
  barCol: { flex: 1, alignItems: 'center' },
  barWrap: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 4, minHeight: 2 },
});
