import { View, Pressable } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { RatingStars } from '@/src/components/ui/RatingStars';
import { MapPin } from 'lucide-react-native';
import type { Service, Profile } from '@/src/types';

interface ServiceCardProps {
  service: Service;
  provider?: Profile;
  onPress?: () => void;
  variant?: 'vertical' | 'horizontal';
}

const categoryLabels: Record<string, string> = {
  plumbing: 'Plumbing',
  electrical: 'Electrical',
  cleaning: 'Cleaning',
  tutoring: 'Tutoring',
  mechanic: 'Mechanic',
  legal: 'Legal',
  tech: 'Technology',
  construction: 'Construction',
  beauty: 'Beauty',
  other: 'Other',
};

const priceUnitLabels: Record<string, string> = {
  hour: '/hr',
  day: '/day',
  fixed: ' fixed',
  project: '/project',
};

export function ServiceCard({ service, provider, onPress, variant = 'vertical' }: ServiceCardProps) {
  const isHorizontal = variant === 'horizontal';

  return (
    <Pressable onPress={onPress} className={isHorizontal ? 'w-64' : 'w-full'}>
      <Card className={isHorizontal ? 'h-full' : 'mb-3'}>
        <View className="flex-row items-center mb-3">
          <Avatar name={provider?.full_name ?? 'Provider'} uri={provider?.avatar_url} size={48} />
          <View className="ml-3 flex-1">
            <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>
              {provider?.full_name ?? 'Provider'}
            </Text>
            <Text variant="caption" className="text-neutral-500" numberOfLines={1}>
              {categoryLabels[service.category]}
            </Text>
          </View>
          {service.is_available ? (
            <Badge variant="success">Available</Badge>
          ) : (
            <Badge variant="neutral">Busy</Badge>
          )}
        </View>

        <Text variant="body" weight="medium" className="text-neutral-900 mb-2" numberOfLines={2}>
          {service.title}
        </Text>

        <View className="flex-row items-center mb-3">
          <RatingStars rating={service.rating} size={12} />
          <Text variant="caption" className="text-neutral-500 ml-1.5">
            {service.rating.toFixed(1)} ({service.review_count})
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            {service.location ? (
              <View className="flex-row items-center">
                <MapPin size={13} color="#94A3B8" strokeWidth={2} />
                <Text variant="caption" className="text-neutral-500 ml-1" numberOfLines={1}>
                  {service.location}
                </Text>
              </View>
            ) : null}
          </View>
          <Text variant="label" weight="bold" className="text-primary-600">
            ${service.price}
            <Text variant="caption" className="text-neutral-400 font-normal">
              {priceUnitLabels[service.price_unit]}
            </Text>
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}
