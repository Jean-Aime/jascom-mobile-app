import { View, StyleSheet, Pressable, Image } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Camera, Building2, ImageIcon } from 'lucide-react-native';
import { rh, rw } from '@/src/utils/responsive';
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';

interface Props {
  logoUri: string | null;
  coverUri: string | null;
  onPickLogo: () => void;
  onPickCover: () => void;
  isUploadingLogo: boolean;
  isUploadingCover: boolean;
}

export function CompanyStepBranding({
  logoUri, coverUri,
  onPickLogo, onPickCover,
  isUploadingLogo, isUploadingCover,
}: Props) {
  return (
    <View style={styles.container}>
      {/* Cover photo */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentLight }]}>
            <ImageIcon size={16} color={colors.accent} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Cover Photo</Text>
            <Text style={styles.cardSub}>A banner image that represents your company</Text>
          </View>
        </View>
        <Pressable onPress={onPickCover} style={styles.coverContainer}>
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <View style={styles.coverPlaceholder}>
              <View style={styles.coverIconWrap}>
                <Camera size={rw(24)} color={colors.textPlaceholder} strokeWidth={1.5} />
              </View>
              <Text style={styles.coverHint}>Tap to add cover photo</Text>
              <Text style={styles.coverHintSub}>Recommended: 1200×400px</Text>
            </View>
          )}
          <View style={styles.editBadge}>
            <Camera size={rw(14)} color="#fff" strokeWidth={2} />
          </View>
          {isUploadingCover && (
            <View style={styles.uploadOverlay}>
              <Text style={styles.uploadText}>Uploading...</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Logo */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.primaryLight }]}>
            <Building2 size={16} color={colors.primary} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Company Logo</Text>
            <Text style={styles.cardSub}>Your brand mark — appears on job posts and profiles</Text>
          </View>
        </View>
        <View style={styles.logoRow}>
          <Pressable onPress={onPickLogo} style={styles.logoContainer}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logoImage} resizeMode="cover" />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Building2 size={rw(28)} color={colors.textPlaceholder} strokeWidth={1.5} />
              </View>
            )}
            <View style={styles.logoEditBadge}>
              <Camera size={rw(12)} color="#fff" strokeWidth={2} />
            </View>
            {isUploadingLogo && (
              <View style={styles.uploadOverlay}>
                <Text style={styles.uploadText}>...</Text>
              </View>
            )}
          </Pressable>
          <View style={styles.logoHintBox}>
            <Text style={styles.logoHintTitle}>Upload Logo</Text>
            <Text style={styles.logoHintSub}>Tap the circle to upload.{'\n'}Recommended: 400×400px</Text>
          </View>
        </View>
      </View>

      {/* Skip hint */}
      <View style={styles.skipHint}>
        <Text style={styles.skipText}>
          You can skip this and add images later from your company settings.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { gap: spacing.md },
  card:           { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: rw(18), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  cardHeader:     { flexDirection: 'row', alignItems: 'center', marginBottom: rh(16) },
  iconWrap:       { width: rw(40), height: rw(40), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  cardTitle:      { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  cardSub:        { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  // Cover
  coverContainer: { height: rh(140), borderRadius: radii.xl, overflow: 'hidden', backgroundColor: colors.bgSubtle },
  coverImage:     { width: '100%', height: '100%' },
  coverPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  coverIconWrap:  { width: rw(48), height: rw(48), borderRadius: rw(24), backgroundColor: colors.bgMuted, alignItems: 'center', justifyContent: 'center', marginBottom: rh(8) },
  coverHint:      { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  coverHintSub:   { fontSize: 11, color: colors.textPlaceholder, marginTop: 2 },
  editBadge:      { position: 'absolute', bottom: rh(10), right: rw(10), width: rw(32), height: rw(32), borderRadius: rw(16), backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', ...shadows.card },

  // Logo
  logoRow:        { flexDirection: 'row', alignItems: 'center' },
  logoContainer:  { width: rw(80), height: rw(80), borderRadius: radii['2xl'], overflow: 'hidden', borderWidth: 3, borderColor: colors.bgCard, backgroundColor: colors.bgSubtle, ...shadows.card },
  logoImage:      { width: '100%', height: '100%' },
  logoPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  logoEditBadge:  { position: 'absolute', bottom: 0, right: 0, width: rw(24), height: rw(24), borderRadius: rw(12), backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoHintBox:    { flex: 1, marginLeft: rw(14) },
  logoHintTitle:  { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  logoHintSub:    { fontSize: 12, color: colors.textMuted, marginTop: 4, lineHeight: 18 },

  uploadOverlay:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  uploadText:     { color: '#fff', fontSize: 12, fontWeight: '600' },

  skipHint:       { backgroundColor: colors.bgSubtle, borderRadius: radii.lg, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight },
  skipText:       { fontSize: 12, color: colors.textPlaceholder, textAlign: 'center', lineHeight: 18 },
});
