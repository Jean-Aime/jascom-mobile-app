import { View, StyleSheet } from 'react-native';
import { Skeleton } from '@/src/components/ui/Skeleton';

export function JobCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Skeleton width={44} height={44} rounded={22} />
        <View style={{ flex: 1, marginLeft: 12, gap: 6 }}>
          <Skeleton width="80%" height={14} />
          <Skeleton width="50%" height={12} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        <Skeleton width={70} height={24} rounded={12} />
        <Skeleton width={60} height={24} rounded={12} />
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
        <Skeleton width={80} height={12} />
        <Skeleton width={60} height={12} />
      </View>
    </View>
  );
}

export function ServiceCardSkeleton() {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Skeleton width={48} height={48} rounded={24} />
        <View style={{ flex: 1, marginLeft: 12, gap: 6 }}>
          <Skeleton width="60%" height={14} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
      <Skeleton width="90%" height={16} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
        <Skeleton width={100} height={12} />
        <Skeleton width={50} height={16} />
      </View>
    </View>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={{ gap: 12 }}>
      {Array.from({ length: count }).map((_, i) => (
        <JobCardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  header: { flexDirection: 'row', alignItems: 'center' },
});
