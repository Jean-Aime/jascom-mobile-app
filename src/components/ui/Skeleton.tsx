import { View, type DimensionValue, type ViewStyle } from 'react-native';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
  className?: string;
  style?: ViewStyle;
}

export function Skeleton({ width = '100%', height = 16, rounded = 8, className, style }: SkeletonProps) {
  return (
    <View
      className={['bg-neutral-200', className ?? ''].join(' ')}
      style={[{ width, height, borderRadius: rounded }, style]}
    />
  );
}
