import { View, StyleSheet } from 'react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Lightbulb, Eye } from 'lucide-react-native';
import { rh, rw } from '@/src/utils/responsive';
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';
import type { CompanyProfileValues } from '@/src/features/employer/schemas';

interface Props {
  control: Control<CompanyProfileValues>;
  errors: FieldErrors<CompanyProfileValues>;
}

export function CompanyStepMission({ control, errors }: Props) {
  return (
    <View style={styles.container}>
      {/* Mission card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.warningLight }]}>
            <Lightbulb size={16} color={colors.warning} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Mission</Text>
            <Text style={styles.cardSub}>What is your company's purpose? Why does it exist?</Text>
          </View>
        </View>
        <Controller
          control={control}
          name="mission"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              placeholder="e.g. To empower businesses through innovative technology solutions..."
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              numberOfLines={3}
              error={errors.mission?.message}
              style={styles.textArea}
            />
          )}
        />
      </View>

      {/* Vision card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.accentLight }]}>
            <Eye size={16} color={colors.accent} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Vision</Text>
            <Text style={styles.cardSub}>Where do you see your company in the future?</Text>
          </View>
        </View>
        <Controller
          control={control}
          name="vision"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              placeholder="e.g. To become the leading technology partner in East Africa..."
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              numberOfLines={3}
              error={errors.vision?.message}
              style={styles.textArea}
            />
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { gap: spacing.md },
  card:           { backgroundColor: colors.bgCard, borderRadius: radii['2xl'], padding: rw(18), borderWidth: 1, borderColor: colors.borderLight, ...shadows.card },
  cardHeader:     { flexDirection: 'row', alignItems: 'center', marginBottom: rh(14) },
  iconWrap:       { width: rw(40), height: rw(40), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  cardTitle:      { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  cardSub:        { fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  textArea:       { minHeight: rh(80) },
});
