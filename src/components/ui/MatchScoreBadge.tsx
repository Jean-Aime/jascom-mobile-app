import { View, StyleSheet } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import type { MatchScore } from '@/src/types';

interface MatchScoreBadgeProps {
  match: MatchScore | null;
  size?: 'sm' | 'md' | 'lg';
}

export function MatchScoreBadge({ match, size = 'md' }: MatchScoreBadgeProps) {
  if (!match) return null;

  const { score } = match;
  const color = score >= 75 ? '#22C55E' : score >= 50 ? '#F59E0B' : '#EF4444';
  const bgColor = score >= 75 ? '#F0FDF4' : score >= 50 ? '#FFFBEB' : '#FEF2F2';
  const label = score >= 75 ? 'Excellent' : score >= 50 ? 'Good' : 'Low';

  const sizeStyles = {
    sm: { px: 8, py: 3, fontSize: 11, iconSize: 10 },
    md: { px: 10, py: 4, fontSize: 12, iconSize: 12 },
    lg: { px: 12, py: 5, fontSize: 13, iconSize: 14 },
  }[size];

  return (
    <View style={[styles.container, { backgroundColor: bgColor, paddingHorizontal: sizeStyles.px, paddingVertical: sizeStyles.py }]}>
      <View style={[styles.dot, { backgroundColor: color, width: sizeStyles.iconSize, height: sizeStyles.iconSize, borderRadius: sizeStyles.iconSize / 2 }]} />
      <Text variant="caption" weight="bold" style={{ color, fontSize: sizeStyles.fontSize }}>
        {score}% {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    gap: 5,
  },
  dot: {},
});
