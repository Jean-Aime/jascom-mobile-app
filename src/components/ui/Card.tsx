import { type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}

export function Card({ children, className, padded = true, ...props }: CardProps) {
  return (
    <View
      className={[
        'bg-white rounded-2xl',
        padded ? 'p-5' : '',
        className ?? '',
      ].join(' ')}
      style={[{ shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }, props.style]}
      {...props}
    >
      {children}
    </View>
  );
}
