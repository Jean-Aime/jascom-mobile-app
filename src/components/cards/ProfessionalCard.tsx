import { View, Pressable } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Avatar } from '@/src/components/ui/Avatar';
import { RatingStars } from '@/src/components/ui/RatingStars';
import { Badge } from '@/src/components/ui/Badge';
import { MapPin, ShieldCheck } from 'lucide-react-native';
import type { Profile } from '@/src/types';

interface ProfessionalCardProps {
  profile: Profile;
  onPress?: () => void;
  variant?: 'vertical' | 'horizontal';
}

const roleLabels: Record<string, string> = {
  job_seeker: 'Job Seeker',
  employer: 'Employer',
  customer: 'Customer',
  professional: 'Professional',
  admin: 'Admin',
};

export function ProfessionalCard({ profile, onPress, variant = 'vertical' }: ProfessionalCardProps) {
  const isHorizontal = variant === 'horizontal';

  return (
    <Pressable onPress={onPress} className={isHorizontal ? 'w-56' : 'w-full'}>
      <Card className={isHorizontal ? 'h-full' : 'mb-3'}>
        <View className="items-center mb-3">
          <View className="relative">
            <Avatar name={profile.full_name} uri={profile.avatar_url} size={64} />
            {profile.verification_status === 'verified' ? (
              <View className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5">
                <ShieldCheck size={16} color="#2563EB" strokeWidth={2.5} fill="#fff" />
              </View>
            ) : null}
          </View>
          <Text variant="label" weight="semiBold" className="text-neutral-900 mt-2" numberOfLines={1}>
            {profile.full_name}
          </Text>
          <Text variant="caption" className="text-neutral-500" numberOfLines={1}>
            {roleLabels[profile.role]}
          </Text>
        </View>

        {profile.bio ? (
          <Text variant="caption" className="text-neutral-600 text-center mb-3" numberOfLines={2}>
            {profile.bio}
          </Text>
        ) : null}

        <View className="flex-row items-center justify-center mb-3">
          <RatingStars rating={profile.rating} size={12} />
          <Text variant="caption" className="text-neutral-500 ml-1.5">
            {profile.rating.toFixed(1)} ({profile.review_count})
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          {profile.location ? (
            <View className="flex-row items-center">
              <MapPin size={12} color="#94A3B8" strokeWidth={2} />
              <Text variant="caption" className="text-neutral-500 ml-1" numberOfLines={1}>
                {profile.location}
              </Text>
            </View>
          ) : null}
          {profile.availability === 'available' ? (
            <Badge variant="success">Available</Badge>
          ) : profile.availability === 'busy' ? (
            <Badge variant="warning">Busy</Badge>
          ) : (
            <Badge variant="neutral">Offline</Badge>
          )}
        </View>
      </Card>
    </Pressable>
  );
}
