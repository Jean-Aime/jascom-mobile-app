import { View, StyleSheet } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import type { UserPresence } from '@/src/types';

interface OnlineStatusProps {
  presence: UserPresence | null;
  size?: 'sm' | 'md';
}

export function OnlineStatus({ presence, size = 'sm' }: OnlineStatusProps) {
  if (!presence) {
    return <Text variant="caption" className="text-neutral-400">Offline</Text>;
  }

  if (presence.is_online) {
    return (
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: '#22C55E' }, size === 'sm' ? styles.dotSm : styles.dotMd]} />
        <Text variant="caption" className="text-success-600">Online</Text>
      </View>
    );
  }

  const lastSeen = new Date(presence.last_seen);
  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  let lastSeenText: string;
  if (diffMin < 1) lastSeenText = 'Last seen just now';
  else if (diffMin < 60) lastSeenText = `Last seen ${diffMin}m ago`;
  else if (diffHr < 24) lastSeenText = `Last seen ${diffHr}h ago`;
  else if (diffDay < 7) lastSeenText = `Last seen ${diffDay}d ago`;
  else lastSeenText = `Last seen ${lastSeen.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;

  return (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: '#94A3B8' }, size === 'sm' ? styles.dotSm : styles.dotMd]} />
      <Text variant="caption" className="text-neutral-400">{lastSeenText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { borderRadius: 99 },
  dotSm: { width: 7, height: 7 },
  dotMd: { width: 9, height: 9 },
});
