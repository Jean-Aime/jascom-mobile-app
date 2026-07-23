import { type ReactNode } from 'react';
import { View, ScrollView, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenProps {
  children: ReactNode;
  scrollable?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  className?: string;
}

export function Screen({
  children,
  scrollable = false,
  padded = true,
  style,
  className,
}: ScreenProps) {
  const insets = useSafeAreaInsets();

  const containerStyle: ViewStyle = {
    flex: 1,
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
    ...style,
  };

  const content = scrollable ? (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1, padding: padded ? 20 : 0 }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={{ flex: 1, padding: padded ? 20 : 0 }}>{children}</View>
  );

  return (
    <View className={['bg-neutral-50', className ?? ''].join(' ')} style={containerStyle}>
      {content}
    </View>
  );
}
