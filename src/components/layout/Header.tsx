import { View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Bell, Search } from 'lucide-react-native';
import { Pressable } from 'react-native';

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
  return (
    <View className="flex-row items-center justify-between px-5 pt-4 pb-3">
      <View className="flex-row items-center flex-1">
        {showAvatar ? (
          <View className="mr-3">
            <Avatar name={avatarName ?? title} uri={avatarUri} size={40} />
          </View>
        ) : null}
        <View className="flex-1">
          <Text variant="h2" weight="bold" className="text-neutral-900">
            {title}
          </Text>
          {subtitle ? (
            <Text variant="caption" className="text-neutral-500 mt-0.5">
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {showActions ? (
        <View className="flex-row items-center gap-3">
          <Pressable onPress={onSearchPress} hitSlop={8}>
            <Search size={22} color="#475569" strokeWidth={2} />
          </Pressable>
          <Pressable onPress={onNotificationPress} hitSlop={8}>
            <Bell size={22} color="#475569" strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
