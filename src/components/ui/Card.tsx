import { type ReactNode } from 'react';
import { View, StyleSheet, type ViewProps, Platform } from 'react-native';

interface CardProps extends ViewProps {
  children: ReactNode;
  padded?: boolean;
  className?: string;
}

export function Card({ children, padded = true, style, className, ...props }: CardProps) {
  return (
    <View className={className} style={[s.card, padded && s.padded, style]} {...props}>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
    }),
  },
  padded: { padding: 16 },
});
