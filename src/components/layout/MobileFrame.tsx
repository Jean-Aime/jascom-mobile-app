import { type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { shadow } from '@/src/lib/shadow';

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
          ...shadow('2xl'),
        }}
      >
        {children}
      </View>
    </View>
  );
}
