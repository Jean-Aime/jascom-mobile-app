import { type ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '@/src/components/ui/Text';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center px-6 py-12">
      {icon ? <View className="mb-4">{icon}</View> : null}
      <Text variant="h4" weight="bold" className="text-neutral-900 text-center">
        {title}
      </Text>
      {description ? (
        <Text variant="body" className="text-neutral-500 text-center mt-2">
          {description}
        </Text>
      ) : null}
      {action ? <View className="mt-6">{action}</View> : null}
    </View>
  );
}
