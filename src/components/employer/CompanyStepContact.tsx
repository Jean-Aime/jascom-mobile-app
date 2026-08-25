import { View, StyleSheet } from 'react-native';
import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Text } from '@/src/components/ui/Text';
import { Input } from '@/src/components/ui/Input';
import { Globe, MapPin, Phone } from 'lucide-react-native';
import { rh, rw } from '@/src/utils/responsive';
import { colors, spacing, radii, shadows } from '@/src/styles/tokens';
import type { CompanyProfileValues } from '@/src/features/employer/schemas';

interface Props {
  control: Control<CompanyProfileValues>;
  errors: FieldErrors<CompanyProfileValues>;
}

export function CompanyStepContact({ control, errors }: Props) {
  return (
    <View style={styles.container}>
      {/* ── Contact Info Card ── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.warningLight }]}>
            <Phone size={18} color={colors.warning} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Contact Information</Text>
            <Text style={styles.cardSub}>How can candidates reach you?</Text>
          </View>
        </View>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Company Email"
              placeholder="contact@company.com"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              error={error?.message}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          )}
        />

        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Phone Number"
              placeholder="+250 788 123 456"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="phone-pad"
              style={styles.mt}
            />
          )}
        />

        <Controller
          control={control}
          name="website"
          render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
            <Input
              label="Website"
              placeholder="https://company.com"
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

      {/* ── Location Card ── */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconWrap, { backgroundColor: colors.dangerLight }]}>
            <MapPin size={18} color={colors.danger} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Location</Text>
            <Text style={styles.cardSub}>Where is your company located?</Text>
          </View>
        </View>

        <Controller
          control={control}
          name="country"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Country"
              placeholder="e.g. Rwanda"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
            />
          )}
        />

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Controller
              control={control}
              name="province"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Province / State"
                  placeholder="e.g. Kigali"
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
          </View>
          <View style={[styles.flex1, { marginLeft: rw(12) }]}>
            <Controller
              control={control}
              name="district"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="District / City"
                  placeholder="e.g. Kicukiro"
                  value={value ?? ''}
                  onChangeText={onChange}
                  onBlur={onBlur}
                />
              )}
            />
          </View>
        </View>

        <Controller
          control={control}
          name="sector"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Sector / Area"
              placeholder="e.g. Kimironko"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              style={styles.mt}
            />
          )}
        />

        <Controller
          control={control}
          name="address"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Street Address"
              placeholder="e.g. KN 5 Rd, Kigali"
              value={value ?? ''}
              onChangeText={onChange}
              onBlur={onBlur}
              style={styles.mt}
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
  iconWrap:       { width: rw(40), height: rw(40), borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: rw(12) },
  cardTitle:      { fontSize: 15, fontWeight: '700', color: colors.textPrimary, letterSpacing: -0.1 },
  cardSub:        { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  mt:             { marginTop: rh(4) },
  row:            { flexDirection: 'row' },
  flex1:          { flex: 1 },
});
