import { type ReactNode } from 'react';
import { Pressable, ActivityIndicator, View, Text, StyleSheet, type PressableProps } from 'react-native';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<PressableProps, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}

const BG: Record<ButtonVariant, string> = {
  primary:   '#2563EB',
  secondary: '#14B8A6',
  accent:    '#F59E0B',
  outline:   'transparent',
  ghost:     'transparent',
  danger:    '#EF4444',
};

const BORDER: Record<ButtonVariant, string> = {
  primary:   '#2563EB',
  secondary: '#14B8A6',
  accent:    '#F59E0B',
  outline:   '#CBD5E1',
  ghost:     'transparent',
  danger:    '#EF4444',
};

const TEXT_COLOR: Record<ButtonVariant, string> = {
  primary:   '#fff',
  secondary: '#fff',
  accent:    '#0F172A',
  outline:   '#1E293B',
  ghost:     '#2563EB',
  danger:    '#fff',
};

const PAD_V: Record<ButtonSize, number> = { sm: 8, md: 12, lg: 14 };
const PAD_H: Record<ButtonSize, number> = { sm: 14, md: 18, lg: 22 };
const FONT:  Record<ButtonSize, number> = { sm: 13, md: 14, lg: 15 };
const RADIUS: Record<ButtonSize, number> = { sm: 10, md: 12, lg: 14 };

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onPress,
  children,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        s.base,
        {
          backgroundColor: BG[variant],
          borderColor: BORDER[variant],
          borderWidth: variant === 'outline' ? 1.5 : 0,
          paddingVertical: PAD_V[size],
          paddingHorizontal: PAD_H[size],
          borderRadius: RADIUS[size],
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style as any,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#2563EB' : '#fff'} size="small" />
      ) : typeof children === 'string' ? (
        <Text style={{ fontSize: FONT[size], fontWeight: '600', color: TEXT_COLOR[variant] }}>
          {children}
        </Text>
      ) : (
        <View style={s.inner}>{children}</View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  base:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
