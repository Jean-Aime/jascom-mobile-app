import { type ReactNode } from 'react';
import { Platform, View } from 'react-native';

const MOBILE_MAX_WIDTH = 430;

export function MobileFrame({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') return <>{children}</>;

  return (
    <View style={{ flex: 1, backgroundColor: '#0F172A', alignItems: 'center' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: MOBILE_MAX_WIDTH,
          overflow: 'hidden',
          backgroundColor: '#F8FAFC',
          // subtle shadow so the phone frame stands out on wide screens
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 32,
          shadowOffset: { width: 0, height: 0 },
        }}
      >
        {children}
      </View>
    </View>
  );
}
