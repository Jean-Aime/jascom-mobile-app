import { Image, View } from 'react-native';
import { Text } from './Text';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  className?: string;
}

const colorPalette = [
  'bg-primary-500',
  'bg-secondary-500',
  'bg-accent-500',
  'bg-success-500',
  'bg-danger-500',
];

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function pickColor(name?: string): string {
  if (!name) return colorPalette[0];
  const hash = name.charCodeAt(0) % colorPalette.length;
  return colorPalette[hash];
}

export function Avatar({ uri, name, size = 48, className }: AvatarProps) {
  const fontSize = Math.floor(size * 0.4);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        className={className}
      />
    );
  }

  return (
    <View
      className={['items-center justify-center rounded-full', pickColor(name)].join(' ')}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    >
      <Text
        variant="h4"
        weight="bold"
        className="text-white"
        style={{ fontSize }}
      >
        {getInitials(name)}
      </Text>
    </View>
  );
}
