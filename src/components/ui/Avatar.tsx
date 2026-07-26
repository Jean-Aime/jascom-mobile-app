import { Image, View, Text, StyleSheet } from 'react-native';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
}

const BG_COLORS = ['#3B82F6', '#14B8A6', '#F59E0B', '#22C55E', '#EF4444'];

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function pickBg(name?: string): string {
  if (!name) return BG_COLORS[0];
  return BG_COLORS[name.charCodeAt(0) % BG_COLORS.length];
}

export function Avatar({ uri, name, size = 48 }: AvatarProps) {
  const radius = size / 2;
  const fontSize = Math.floor(size * 0.38);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: pickBg(name),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize, fontWeight: '700', color: '#fff', lineHeight: fontSize * 1.2 }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}
