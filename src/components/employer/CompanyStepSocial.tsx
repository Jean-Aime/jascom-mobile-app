import { View, StyleSheet } from 'react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Share2 } from 'lucide-react-native';
import { rh, rw } from '@/src/utils/responsive';
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';
import type { CompanyProfileValues } from '@/src/features/employer/schemas';

interface Props {
  control: Control<CompanyProfileValues>;
  errors: FieldErrors<CompanyProfileValues>;
}

export function CompanyStepSocial({ control, errors }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentLight }]}>
            <Share2 size={18} color={colors.accent} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Social Media</Text>
            <Text style={styles.cardSub}>Connect your online presence</Text>
          </View>
        </View>

        <Controller
          control={control}
          name="linkedin_url"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="LinkedIn"
              placeholder="https://linkedin.com/company/yourcompany"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="url"
            />
          )}
        />

        <Controller
          control={control}
          name="twitter_url"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Twitter / X"
              placeholder="https://x.com/yourcompany"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.mt}
            />
          )}
        />

        <Controller
          control={control}
          name="facebook_url"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Facebook"
              placeholder="https://facebook.com/yourcompany"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.mt}
            />
          )}
        />

        <Controller
          control={control}
          name="instagram_url"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Instagram"
              placeholder="https://instagram.com/yourcompany"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.mt}
            />
          )}
        />
      </View>

      {/* Skip hint */}
      <View style={styles.skipHint}>
        <Text style={styles.skipText}>
          All social links are optional. Add them anytime from your company profile.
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
  mt:             { marginTop: rh(4) },
  skipHint:       { backgroundColor: colors.bgSubtle, borderRadius: radii.lg, padding: rw(14), borderWidth: 1, borderColor: colors.borderLight },
  skipText:       { fontSize: 12, color: colors.textPlaceholder, textAlign: 'center', lineHeight: 18 },
});
