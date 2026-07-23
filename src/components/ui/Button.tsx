import { type ReactNode } from 'react';
import { Pressable, type PressableProps, ActivityIndicator, View } from 'react-native';
import { Text } from './Text';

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

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary-600',
  secondary: 'bg-secondary-500',
  accent: 'bg-accent-500',
  outline: 'bg-transparent border border-neutral-300',
  ghost: 'bg-transparent',
  danger: 'bg-danger-500',
};

const textColors: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-white',
  accent: 'text-neutral-900',
  outline: 'text-neutral-900',
  ghost: 'text-primary-600',
  danger: 'text-white',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 rounded-lg',
  md: 'px-5 py-3 rounded-xl',
  lg: 'px-6 py-4 rounded-xl',
};

const textSizes: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onPress,
  children,
  className,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isString = typeof children === 'string';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={[
        'flex-row items-center justify-center',
        sizeClasses[size],
        variantClasses[variant],
        isDisabled ? 'opacity-50' : '',
        className ?? '',
      ].join(' ')}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#2563EB' : '#fff'} />
      ) : isString ? (
        <Text
          variant="label"
          weight="medium"
          className={[textColors[variant], textSizes[size]].join(' ')}
        >
          {children}
        </Text>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {children}
        </View>
      )}
    </Pressable>
  );
}
