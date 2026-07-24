import { View, Pressable } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Avatar } from '@/src/components/ui/Avatar';
import { MapPin, Briefcase, DollarSign, Bookmark, Lock } from 'lucide-react-native';
import type { Job, Company } from '@/src/types';

interface JobCardProps {
  job: Job;
  company?: Company;
  onPress?: () => void;
  onBookmark?: () => void;
  isBookmarked?: boolean;
  isGuest?: boolean;
  variant?: 'vertical' | 'horizontal';
}

const jobTypeLabels: Record<string, string> = {
  full_time: 'Full-time',
  part_time: 'Part-time',
  contract: 'Contract',
  temporary: 'Temporary',
  internship: 'Internship',
};

export function JobCard({ job, company, onPress, onBookmark, isBookmarked, isGuest, variant = 'vertical' }: JobCardProps) {
  const isHorizontal = variant === 'horizontal';

  const bookmarkButton = onBookmark ? (
    <Pressable
      onPress={onBookmark}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={isGuest ? 'Sign in to save job' : isBookmarked ? 'Remove bookmark' : 'Save job'}
      style={{ position: 'absolute', top: 16, right: 16, padding: 4, zIndex: 10 }}
    >
      {isGuest ? (
        <Lock size={16} color="#CBD5E1" strokeWidth={2} />
      ) : (
        <Bookmark
          size={18}
          color={isBookmarked ? '#2563EB' : '#CBD5E1'}
          strokeWidth={2}
          fill={isBookmarked ? '#2563EB' : 'transparent'}
        />
      )}
    </Pressable>
  ) : null;

  return (
    <View style={isHorizontal ? { width: 256 } : { width: '100%' }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${job.title} at ${company?.name ?? 'Company'}`}
      >
        <Card className={isHorizontal ? 'h-full' : 'mb-3'}>
          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-row items-center flex-1">
              <Avatar name={company?.name ?? 'Company'} uri={company?.logo_url} size={44} />
              <View className="ml-3 flex-1">
                <Text variant="label" weight="semiBold" className="text-neutral-900" numberOfLines={1}>
                  {job.title}
                </Text>
                <Text variant="caption" className="text-neutral-500" numberOfLines={1}>
                  {company?.name ?? 'Unknown Company'}
                </Text>
              </View>
            </View>
            {!onBookmark && (
              <View className="ml-2">
                <Bookmark size={18} color="#CBD5E1" strokeWidth={2} />
              </View>
            )}
          </View>

        <View className="flex-row items-center gap-2 mb-3">
          <Badge variant="primary">{jobTypeLabels[job.job_type] ?? job.job_type}</Badge>
          {job.is_remote ? <Badge variant="success">Remote</Badge> : null}
        </View>

        <View className="flex-row items-center gap-4 mb-2">
          {job.location ? (
            <View className="flex-row items-center">
              <MapPin size={14} color="#94A3B8" strokeWidth={2} />
              <Text variant="caption" className="text-neutral-500 ml-1">{job.location}</Text>
            </View>
          ) : null}
          {job.salary_min ? (
            <View className="flex-row items-center">
              <DollarSign size={14} color="#94A3B8" strokeWidth={2} />
              <Text variant="caption" className="text-neutral-700 ml-0.5">
                {(job.salary_min / 1000).toFixed(0)}k{job.salary_max ? `–${(job.salary_max / 1000).toFixed(0)}k` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="flex-row items-center gap-1">
          <Briefcase size={12} color="#94A3B8" strokeWidth={2} />
          <Text variant="caption" className="text-neutral-400">
            {job.application_count} applicants
          </Text>
        </View>
        </Card>
      </Pressable>
      {bookmarkButton}
    </View>
  );
}
