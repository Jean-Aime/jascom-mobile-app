import { View } from 'react-native';
import { Star } from 'lucide-react-native';

interface RatingStarsProps {
  rating: number;
  size?: number;
  color?: string;
}

export function RatingStars({ rating, size = 14, color = '#F59E0B' }: RatingStarsProps) {
  return (
    <View className="flex-row items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          color={color}
          strokeWidth={2}
          fill={star <= Math.round(rating) ? color : 'transparent'}
        />
      ))}
    </View>
  );
}
