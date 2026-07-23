import { type ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from './Text';

type BadgeVariant = 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  primary: 'bg-primary-100',
  secondary: 'bg-secondary-100',
  accent: 'bg-accent-100',
  success: 'bg-success-100',
  warning: 'bg-warning-100',
  danger: 'bg-danger-100',
  neutral: 'bg-neutral-100',
};

const textColors: Record<BadgeVariant, string> = {
  primary: 'text-primary-700',
  secondary: 'text-secondary-700',
  accent: 'text-accent-700',
  success: 'text-success-700',
  warning: 'text-warning-700',
  danger: 'text-danger-700',
  neutral: 'text-neutral-700',
};

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return (
    <View className={['flex-row items-center rounded-full px-2.5 py-1', variantClasses[variant]].join(' ')}>
      <Text variant="caption" weight="medium" className={textColors[variant]}>
        {children}
      </Text>
    </View>
  );
}
