import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Bell, Search } from 'lucide-react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';
import { useState } from 'react';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showAvatar?: boolean;
  avatarName?: string;
  avatarUri?: string | null;
  showActions?: boolean;
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
}

export function Header({
  title,
  subtitle,
  showAvatar = false,
  avatarName,
  avatarUri,
  showActions = true,
  onSearchPress,
  onNotificationPress,
}: HeaderProps) {
  const insets = useSafeAreaInsets();
  const isGuest = useAuthStore((s) => s.isGuest);
  const [showGuestModal, setShowGuestModal] = useState(false);

  const handleNotificationPress = () => {
    if (onNotificationPress) { onNotificationPress(); return; }
    if (isGuest) { setShowGuestModal(true); return; }
    router.push('/notifications');
  };

  return (
    <>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.left}>
          {showAvatar ? (
            <View style={styles.avatarWrap}>
              <Avatar name={avatarName ?? title} uri={avatarUri} size={38} />
            </View>
          ) : null}
          <View style={styles.titleWrap}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
        {showActions ? (
          <View style={styles.actions}>
            <Pressable
              style={styles.iconBtn}
              onPress={onSearchPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Search"
            >
              <Search size={20} color="#334155" strokeWidth={2} />
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={handleNotificationPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isGuest ? 'Sign in to view notifications' : 'Notifications'}
            >
              <Bell size={20} color="#334155" strokeWidth={2} />
            </Pressable>
          </View>
        ) : null}
      </View>

      <GuestSignInModal
        visible={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Sign in for Notifications"
        message="Get real-time alerts for job matches, booking updates, and messages."
        action="default"
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarWrap: {
    marginRight: 10,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  subtitle: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '400',
    lineHeight: 16,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
});
