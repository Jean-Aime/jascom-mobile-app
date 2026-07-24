import { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase, Users, ShoppingBag, Wrench,
  ArrowRight, ArrowLeft, CheckCircle2,
  MapPin, Star, Clock, Shield,
} from 'lucide-react-native';
import type { UserRole } from '@/src/types';
import {
  rw, rh, rf, hp, cp, gap, btnH, iconSz,
  isSmallPhone, isTablet,
} from '@/src/utils/responsive';

interface RoleConfig {
  id: UserRole;
  icon: typeof Briefcase;
  title: string;
  subtitle: string;
  description: string;
  color: string;
  bg: string;
  perks: string[];
  cta: string;
}

const roles: RoleConfig[] = [
  {
    id: 'job_seeker',
    icon: Briefcase,
    title: 'Job Seeker',
    subtitle: 'Find your dream job',
    description: 'Browse thousands of job listings, apply with one tap, and track your applications in real time.',
    color: '#2563EB', bg: '#EFF6FF',
    perks: ['Smart job matching', 'One-tap applications', 'Application tracking', 'Interview scheduling'],
    cta: 'Find Jobs',
  },
  {
    id: 'employer',
    icon: Users,
    title: 'Employer',
    subtitle: 'Hire top talent',
    description: 'Post jobs, review candidates, schedule interviews, and build your dream team — all in one place.',
    color: '#0D9488', bg: '#F0FDFA',
    perks: ['Unlimited job posts', 'AI candidate matching', 'Interview tools', 'Company verification'],
    cta: 'Start Hiring',
  },
  {
    id: 'professional',
    icon: Wrench,
    title: 'Professional',
    subtitle: 'Grow your freelance business',
    description: 'Offer your services, get booked by customers, build your reputation, and earn more.',
    color: '#16A34A', bg: '#F0FDF4',
    perks: ['Service listings', 'Instant bookings', 'Earnings dashboard', 'Verified badge'],
    cta: 'Offer Services',
  },
  {
    id: 'customer',
    icon: ShoppingBag,
    title: 'Customer',
    subtitle: 'Book services near you',
    description: 'Find and book verified professionals for any service — from plumbing to IT support.',
    color: '#D97706', bg: '#FFFBEB',
    perks: ['Verified professionals', 'Instant booking', 'Secure payments', 'Review system'],
    cta: 'Book Services',
  },
];

const TRUST = [
  { icon: Shield, text: 'Verified profiles' },
  { icon: Star,   text: 'Rated platform'    },
  { icon: Clock,  text: 'Quick setup'        },
];

export default function OnboardingScreen() {
  const [selected, setSelected] = useState<UserRole | null>(null);
  const selectedRole = roles.find((r) => r.id === selected);

  const iconWrapSz = isSmallPhone ? rw(42) : isTablet ? rw(56) : rw(48);
  const iconWrapR  = isSmallPhone ? rw(12) : rw(14);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>

      {/* ── Header ── */}
      <View style={[s.header, { paddingHorizontal: hp() }]}>
        <Pressable
          onPress={() => router.back()}
          style={s.backBtn}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={iconSz(20)} color="#334155" strokeWidth={2} />
        </Pressable>
        <View style={s.headerCenter}>
          <Text style={[s.headerTitle, { fontSize: rf(17, 15, 19) }]}>Choose your role</Text>
          <Text style={[s.headerSub,   { fontSize: rf(12, 11, 13) }]}>How will you use JACOM?</Text>
        </View>
        <View style={{ width: rw(36) }} />
      </View>

      {/* ── Progress dots ── */}
      <View style={s.progressRow}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={[s.dot, i === 0 && s.dotActive]} />
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[s.scroll, { paddingHorizontal: hp() }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[s.prompt, { fontSize: rf(13, 12, 14) }]}>
          Select the option that best describes you. You can always update this later.
        </Text>

        {/* ── Role cards ── */}
        <View style={[s.roleList, { gap: gap(12) }]}>
          {roles.map((role) => {
            const isSelected = selected === role.id;
            return (
              <Pressable
                key={role.id}
                onPress={() => setSelected(role.id)}
                style={[
                  s.roleCard,
                  { padding: cp(), borderRadius: isTablet ? 22 : 18 },
                  isSelected && { borderColor: role.color, borderWidth: 2, backgroundColor: role.bg },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Select ${role.title} role`}
              >
                {/* Icon */}
                <View style={[
                  s.roleIconWrap,
                  { width: iconWrapSz, height: iconWrapSz, borderRadius: iconWrapR, marginRight: rw(14) },
                  { backgroundColor: isSelected ? role.color : role.bg },
                ]}>
                  <role.icon size={iconSz(22)} color={isSelected ? '#fff' : role.color} strokeWidth={2} />
                </View>

                {/* Content */}
                <View style={s.roleContent}>
                  <View style={s.roleTitleRow}>
                    <Text style={[s.roleTitle, { fontSize: rf(15, 13, 17) }, isSelected && { color: role.color }]}>
                      {role.title}
                    </Text>
                    <Text style={[s.roleCta, { fontSize: rf(11, 10, 12), color: role.color }]}>{role.cta}</Text>
                  </View>
                  <Text style={[s.roleSubtitle, { fontSize: rf(12, 11, 13) }]}>{role.subtitle}</Text>

                  {isSelected ? (
                    <View style={[s.perksWrap, { gap: gap(5) }]}>
                      {role.perks.map((perk) => (
                        <View key={perk} style={s.perkRow}>
                          <CheckCircle2 size={iconSz(13)} color={role.color} strokeWidth={2.5} />
                          <Text style={[s.perkText, { fontSize: rf(12, 11, 13), color: role.color }]}>{perk}</Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text style={[s.roleDesc, { fontSize: rf(12, 11, 13) }]} numberOfLines={2}>
                      {role.description}
                    </Text>
                  )}
                </View>

                {/* Radio */}
                <View style={[s.radio, isSelected && { borderColor: role.color, backgroundColor: role.color }]}>
                  {isSelected ? <View style={s.radioInner} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* ── Trust badges ── */}
        <View style={[s.trustRow, { gap: gap(16), marginBottom: rh(8) }]}>
          {TRUST.map((b) => (
            <View key={b.text} style={s.trustItem}>
              <b.icon size={iconSz(14)} color="#64748B" strokeWidth={2} />
              <Text style={[s.trustText, { fontSize: rf(11, 10, 12) }]}>{b.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* ── Bottom CTA ── */}
      <View style={[s.bottomBar, { paddingHorizontal: hp() }]}>
        <Pressable
          style={[
            s.continueBtn,
            { borderRadius: isTablet ? 18 : 16, paddingVertical: btnH() * 0.29 },
            !selected && s.continueBtnDisabled,
            selected && { backgroundColor: selectedRole?.color },
          ]}
          onPress={() => {
            if (!selected) return;
            router.push({ pathname: '/sign-up', params: { role: selected } });
          }}
          disabled={!selected}
          accessibilityRole="button"
          accessibilityLabel="Continue with selected role"
        >
          <Text style={[s.continueBtnText, { fontSize: rf(15, 13, 17) }, !selected && { color: '#94A3B8' }]}>
            {selected ? `Continue as ${selectedRole?.title}` : 'Select a role to continue'}
          </Text>
          {selected ? <ArrowRight size={iconSz(18)} color="#fff" strokeWidth={2.5} /> : null}
        </Pressable>

        <View style={s.signInRow}>
          <Text style={[s.signInText, { fontSize: rf(13, 12, 14) }]}>Already have an account? </Text>
          <Pressable onPress={() => router.push('/sign-in')} accessibilityRole="button">
            <Text style={[s.signInLink, { fontSize: rf(13, 12, 14) }]}>Sign In</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  header:       { flexDirection: 'row', alignItems: 'center', paddingVertical: rh(12) },
  backBtn:      { width: rw(36), height: rw(36), borderRadius: rw(10), backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle:  { fontWeight: '700', color: '#0F172A', letterSpacing: -0.3 },
  headerSub:    { color: '#94A3B8', fontWeight: '400', marginTop: rh(1) },

  progressRow: { flexDirection: 'row', justifyContent: 'center', gap: rw(6), marginBottom: rh(4) },
  dot:         { width: rw(6), height: rw(6), borderRadius: rw(3), backgroundColor: '#E2E8F0' },
  dotActive:   { width: rw(20), backgroundColor: '#2563EB' },

  scroll:  { paddingBottom: rh(16) },
  prompt:  { color: '#64748B', textAlign: 'center', marginBottom: rh(20), lineHeight: rh(19) },

  roleList: { marginBottom: rh(20) },
  roleCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderWidth: 1.5, borderColor: '#E2E8F0',
    shadowColor: '#0F172A', shadowOpacity: 0.04, shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  roleIconWrap:  { alignItems: 'center', justifyContent: 'center' },
  roleContent:   { flex: 1 },
  roleTitleRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rh(2) },
  roleTitle:     { fontWeight: '700', color: '#0F172A' },
  roleCta:       { fontWeight: '700', letterSpacing: 0.2 },
  roleSubtitle:  { color: '#64748B', marginBottom: rh(6) },
  roleDesc:      { color: '#94A3B8', lineHeight: rh(17) },
  perksWrap:     { marginTop: rh(4) },
  perkRow:       { flexDirection: 'row', alignItems: 'center', gap: rw(6) },
  perkText:      { fontWeight: '500' },
  radio:         { width: rw(22), height: rw(22), borderRadius: rw(11), borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', marginLeft: rw(10), marginTop: rh(2) },
  radioInner:    { width: rw(8), height: rw(8), borderRadius: rw(4), backgroundColor: '#fff' },

  trustRow:  { flexDirection: 'row', justifyContent: 'center' },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: rw(5) },
  trustText: { color: '#94A3B8', fontWeight: '500' },

  bottomBar:           { paddingBottom: rh(8), paddingTop: rh(12), backgroundColor: '#F8FAFC', borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  continueBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rw(8), backgroundColor: '#E2E8F0', shadowColor: '#2563EB', shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 },
  continueBtnDisabled: { shadowOpacity: 0, elevation: 0 },
  continueBtnText:     { fontWeight: '700', color: '#fff' },
  signInRow:           { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingTop: rh(12) },
  signInText:          { color: '#94A3B8' },
  signInLink:          { fontWeight: '700', color: '#2563EB' },
});
