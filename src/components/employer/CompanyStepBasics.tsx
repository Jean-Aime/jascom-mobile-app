import { View, StyleSheet } from 'react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Building2 } from 'lucide-react-native';
import { rh, rw } from '@/src/utils/responsive';
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';
import type { CompanyProfileValues } from '@/src/features/employer/schemas';

interface Props {
  control: Control<CompanyProfileValues>;
  errors: FieldErrors<CompanyProfileValues>;
}

export function CompanyStepBasics({ control, errors }: Props) {
  return (
    <View style={styles.container}>
      {/* Section card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconWrap}>
            <Building2 size={18} color={colors.primary} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Company Information</Text>
            <Text style={styles.cardSub}>Tell us about your organization</Text>
          </View>
        </View>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Company Name *"
              placeholder="e.g. TechFlow Solutions"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
              autoCapitalize="words"
            />
          )}
        />

        <Controller
          control={control}
          name="industry"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Industry"
              placeholder="e.g. Technology, Healthcare, Finance"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              style={styles.mt}
            />
          )}
        />

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Controller
              control={control}
              name="employee_count"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Company Size"
                  placeholder="50"
                  value={value !== undefined ? String(value) : ''}
                  onChangeText={(v) => onChange(v ? Number(v) : undefined)}
                  keyboardType="numeric"
                />
              )}
            />
          </View>
          <View style={[styles.flex1, { marginLeft: rw(12) }]}>
            <Controller
              control={control}
              name="founded_year"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Founded Year"
                  placeholder="2015"
                  value={value !== undefined ? String(value) : ''}
                  onChangeText={(v) => onChange(v ? Number(v) : undefined)}
                  keyboardType="numeric"
                />
              )}
            />
          </View>
        </View>

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Description"
              placeholder="What does your company do? What's your mission?"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              multiline
              numberOfLines={4}
              style={[styles.mt, styles.textArea]}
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
  cardHeader:     { flexDirection: 'row', alignItems: 'center', marginBottom: rh(16) },
  iconWrap:       { width: rw(40), height: rw(40), borderRadius: radii.lg, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  cardTitle:      { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  cardSub:        { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  mt:             { marginTop: rh(4) },
  row:            { flexDirection: 'row' },
  flex1:          { flex: 1 },
  textArea:       { minHeight: rh(90) },
});
