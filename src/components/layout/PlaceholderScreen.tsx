import { View } from 'react-native';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { Header } from '@/src/components/layout/Header';
import { type LucideIcon } from 'lucide-react-native';

interface PlaceholderScreenProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  description: string;
}

export function PlaceholderScreen({ title, subtitle, icon: Icon, description }: PlaceholderScreenProps) {
  return (
    <View className="flex-1 bg-neutral-50">
      <Header title={title} subtitle={subtitle} showActions />
      <View className="flex-1 items-center justify-center px-6">
        <EmptyState
          icon={<Icon size={56} color="#2563EB" strokeWidth={1.5} />}
          title={`${title} coming soon`}
          description={description}
        />
      </View>
    </View>
  );
}
