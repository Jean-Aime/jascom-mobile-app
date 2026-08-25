import { useState } from 'react';
import { View, ScrollView, StyleSheet, Platform, ActivityIndicator, Alert, Modal, Image, TouchableOpacity } from 'react-native';
import { Pressable } from 'react-native';
import { Text as RNText } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Header } from '@/src/components/layout/Header';
import { useAuthStore } from '@/src/store/authStore';
import { useMyApplications, useBookmarkedJobs } from '@/src/hooks/useJobSeeker';
import { useUploadAvatar } from '@/src/hooks/useJobSeekerV2';
import { useMyCompany, useEmployerDashboard } from '@/src/hooks/useEmployer';
import { useProfessionalDashboard, useCustomerDashboard } from '@/src/hooks/useServices';
import {
  Briefcase, Award, Settings, ChevronRight, ShieldCheck,
  FileText, Heart, LogOut, Calendar, Bell, Activity,
  UserPlus, Building2, LayoutDashboard, Users, Star,
  Wrench, ShieldAlert, User, Camera, Image as ImageIcon, X, Upload, Trash2,
} from 'lucide-react-native';
import { GuestWall } from '@/src/components/feedback/GuestWall';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';

export default function ProfileScreen() {
  const user    = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const isGuest = useAuthStore((s) => s.isGuest);

  const [avatarModal, setAvatarModal] = useState(false);
  const [previewModal, setPreviewModal] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const uploadAvatar = useUploadAvatar();

  const { data: applications }      = useMyApplications();
  const { data: savedJobs }         = useBookmarkedJobs();
  const { data: company }           = useMyCompany();
  const { data: dashboardStats }    = useEmployerDashboard();
  const { data: proDashboard }      = useProfessionalDashboard();
  const { data: customerDashboard } = useCustomerDashboard();

  const isEmployer     = profile?.role === 'employer';
  const isProfessional = profile?.role === 'professional';
  const isCustomer     = profile?.role === 'customer';

  const appliedCount = applications?.length ?? 0;
  const savedCount   = savedJobs?.length ?? 0;
  const completion   = isEmployer ? (company?.profile_completion ?? 0) : (profile?.profile_completion ?? 0);
  const displayName  = profile?.full_name || profile?.first_name || user?.email?.split('@')[0] || 'Guest User';
  const roleLabel    = profile?.role ? profile.role.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'User';
  const profileSetupRoute = isEmployer ? '/company-setup' : isProfessional ? '/professional-setup' : '/profile-edit';

  const stats: { label: string; value: number }[] = isEmployer
    ? [
        { label: 'Active Jobs',  value: dashboardStats?.activeJobs ?? 0 },
        { label: 'Applicants',   value: dashboardStats?.totalApplicants ?? 0 },
        { label: 'Hires',        value: dashboardStats?.hiresMade ?? 0 },
      ]
    : isProfessional
    ? [
        { label: 'Bookings',  value: proDashboard?.activeBookings ?? 0 },
        { label: 'Services',  value: proDashboard?.activeServices ?? 0 },
        { label: 'Completed', value: proDashboard?.completedJobs ?? 0 },
      ]
    : isCustomer
    ? [
        { label: 'Active',    value: customerDashboard?.activeBookings ?? 0 },
        { label: 'Completed', value: customerDashboard?.completedBookings ?? 0 },
        { label: 'Favorites', value: customerDashboard?.favoriteProviders ?? 0 },
      ]
    : [
        { label: 'Applied',  value: appliedCount },
        { label: 'Saved',    value: savedCount },
        { label: 'Reviews',  value: profile?.review_count ?? 0 },
      ];

  type MenuItem = { icon: React.ElementType; label: string; color: string; bg: string; route: string };

  const jobSeekerMenu: MenuItem[] = [
    { icon: Briefcase,   label: 'My Applications', color: colors.primary, bg: colors.primaryLight, route: '/applications' },
    { icon: Heart,       label: 'Saved Jobs',       color: colors.warning, bg: colors.warningLight, route: '/bookmarks' },
    { icon: Activity,    label: 'Activity',          color: colors.info, bg: colors.infoLight, route: '/activity' },
    { icon: Calendar,    label: 'My Bookings',       color: colors.accent, bg: colors.accentLight, route: '/bookings' },
    { icon: FileText,    label: 'Documents',         color: colors.success, bg: colors.successLight, route: '/documents' },
    { icon: Award,       label: 'Certificates',      color: colors.warning, bg: colors.warningLight, route: '/certificates' },
    { icon: ShieldCheck, label: 'Verification',      color: colors.info, bg: colors.infoLight, route: '/job-seeker/apply-check' },
    { icon: Bell,        label: 'Notifications',     color: colors.danger, bg: colors.dangerLight, route: '/notifications' },
    { icon: Settings,    label: 'Settings',          color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
  ];

  const employerMenu: MenuItem[] = [
    { icon: LayoutDashboard, label: 'Dashboard',         color: colors.primary, bg: colors.primaryLight, route: '/employer/dashboard' },
    { icon: Briefcase,       label: 'My Jobs',            color: colors.info, bg: colors.infoLight, route: '/employer/jobs' },
    { icon: Users,           label: 'Applicants',         color: colors.warning, bg: colors.warningLight, route: '/employer/applicants' },
    { icon: Calendar,        label: 'Interviews',         color: colors.accent, bg: colors.accentLight, route: '/employer/interviews' },
    { icon: Star,            label: 'Saved Candidates',   color: colors.success, bg: colors.successLight, route: '/employer/candidates' },
    { icon: Building2,       label: 'Company Profile',    color: colors.primary, bg: colors.primaryLight, route: '/company-setup' },
    { icon: ShieldCheck,     label: 'Verification',       color: colors.info, bg: colors.infoLight, route: '/company-verification' },
    { icon: Bell,            label: 'Notifications',      color: colors.danger, bg: colors.dangerLight, route: '/notifications' },
    { icon: Settings,        label: 'Settings',           color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
  ];

  const professionalMenu: MenuItem[] = [
    { icon: LayoutDashboard, label: 'Dashboard',           color: colors.primary, bg: colors.primaryLight, route: '/professional/dashboard' },
    { icon: Wrench,          label: 'My Services',          color: colors.info, bg: colors.infoLight, route: '/professional/services' },
    { icon: Calendar,        label: 'Bookings',             color: colors.accent, bg: colors.accentLight, route: '/bookings' },
    { icon: UserPlus,        label: 'Professional Profile', color: colors.success, bg: colors.successLight, route: '/professional-setup' },
    { icon: ShieldCheck,     label: 'Verification',         color: colors.info, bg: colors.infoLight, route: '/professional-setup' },
    { icon: Bell,            label: 'Notifications',        color: colors.danger, bg: colors.dangerLight, route: '/notifications' },
    { icon: Settings,        label: 'Settings',             color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
  ];

  const customerMenu: MenuItem[] = [
    { icon: Calendar,    label: 'My Bookings',        color: colors.primary, bg: colors.primaryLight, route: '/bookings' },
    { icon: Heart,       label: 'Saved Services',     color: colors.warning, bg: colors.warningLight, route: '/bookmarks' },
    { icon: Star,        label: 'Favorite Providers', color: colors.info, bg: colors.infoLight, route: '/bookmarks' },
    { icon: UserPlus,    label: 'My Profile',         color: colors.success, bg: colors.successLight, route: '/profile-edit' },
    { icon: Bell,        label: 'Notifications',      color: colors.danger, bg: colors.dangerLight, route: '/notifications' },
    { icon: Settings,    label: 'Settings',           color: colors.neutral, bg: colors.neutralLight, route: '/settings' },
  ];

  const menuItems = isEmployer ? employerMenu : isProfessional ? professionalMenu : isCustomer ? customerMenu : jobSeekerMenu;

  const pickImage = async (source: 'camera' | 'gallery') => {
    setAvatarModal(false);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') { Alert.alert('Permission needed', 'Camera access is required.'); return; }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') { Alert.alert('Permission needed', 'Photo library access is required.'); return; }
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      }
      if (!result.canceled && result.assets[0]) {
        setPreviewUri(result.assets[0].uri);
        setPreviewModal(true);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not open picker.');
    }
  };

  const confirmUpload = async () => {
    if (!previewUri) return;
    setPreviewModal(false);
    try {
      const ext = previewUri.split('.').pop()?.toLowerCase() ?? 'jpg';
      const fileName = `avatar_${Date.now()}.${ext}`;
      await uploadAvatar.mutateAsync({ uri: previewUri, fileName, mimeType: 'image/' + (ext === 'jpg' ? 'jpeg' : ext) });
      setPreviewUri(null);
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Could not upload photo.');
    }
  };

  if (isGuest) {
    return (
      <View style={s.root}>
        <Header title="Profile" subtitle="Manage your account" showActions={false} />
        <GuestBanner />
        <GuestWall
          icon={User}
          title="Your profile awaits"
          description="Sign in to manage your profile, track applications, save jobs, and connect with employers."
          signInLabel="Sign In to Continue"
          features={['Track all your job applications', 'Save jobs and services', 'Build a verified profile', 'Access your dashboard']}
        />
      </View>
    );
  }

  return (
    <View style={s.root}>
      <Header title="Profile" subtitle="Manage your account" showActions />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Hero card ── */}
        <View style={s.heroCard}>
          {/* Teal band */}
          <View style={s.heroBand} />

          {/* Avatar overlapping band — uses negative marginTop to pull up */}
          <View style={s.avatarRow}>
            <TouchableOpacity onPress={() => setAvatarModal(true)} style={s.avatarWrap} activeOpacity={0.85}>
              <Avatar name={displayName} uri={profile?.avatar_url} size={88} />
              <View style={s.cameraBtn}>
                {uploadAvatar.isPending
                  ? <ActivityIndicator size={12} color="#fff" />
                  : <Camera size={14} color="#fff" strokeWidth={2.5} />}
              </View>
            </TouchableOpacity>
          </View>

          <View style={s.heroBody}>
            <RNText style={s.heroName}>{displayName}</RNText>
            {profile?.professional_title ? <RNText style={s.heroTitle}>{profile.professional_title}</RNText> : null}
            <RNText style={s.heroEmail}>{user?.email ?? ''}</RNText>
            <View style={s.roleBadge}><RNText style={s.roleBadgeText}>{roleLabel}</RNText></View>
          </View>

          <View style={s.statsRow}>
            {stats.map((st, i) => (
              <View key={st.label} style={[s.statItem, i < stats.length - 1 && s.statDivider]}>
                <RNText style={s.statValue}>{st.value}</RNText>
                <RNText style={s.statLabel}>{st.label}</RNText>
              </View>
            ))}
          </View>
        </View>

        {/* ── Profile completion ── */}
        <TouchableOpacity
          onPress={() => router.push(profileSetupRoute as never)}
          activeOpacity={0.95}
          style={s.completionCard}
        >
          <View style={s.completionInner}>
            <View style={s.completionLeft}>
              <RNText style={s.completionTitle}>{isEmployer ? 'Company Completion' : 'Profile Completion'}</RNText>
              <RNText style={s.completionSub}>
                {completion < 100 ? 'Complete your profile to improve visibility' : 'Your profile is complete!'}
              </RNText>
            </View>
            <View style={s.completionPct}><RNText style={s.completionPctText}>{completion}%</RNText></View>
          </View>
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${completion}%` as `${number}%` }]} />
          </View>
          {completion < 100 ? (
            <View style={s.completionCta}>
              <RNText style={s.completionCtaText}>Complete Your Profile</RNText>
              <ChevronRight size={16} color="#0F766E" strokeWidth={2.5} />
            </View>
          ) : null}
        </TouchableOpacity>

        {/* ── Menu ── */}
        <View style={s.menuCard}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={item.label}
              activeOpacity={0.7}
              onPress={() => router.push(item.route as never)}
              style={[s.menuRow, index < menuItems.length - 1 && s.menuRowBorder]}
            >
              <View style={[s.menuIcon, { backgroundColor: item.bg }]}>
                <item.icon size={19} color={item.color} strokeWidth={2} />
              </View>
              <RNText style={s.menuLabel} numberOfLines={1}>{item.label}</RNText>
              <ChevronRight size={17} color="#CBD5E1" strokeWidth={2} />
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Admin ── */}
        {profile?.admin_role ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/admin' as never)}
            style={s.adminCard}
          >
            <View style={s.adminIcon}><ShieldAlert size={22} color="#fff" strokeWidth={2} /></View>
            <View style={s.adminText}>
              <RNText style={s.adminTitle}>Admin Dashboard</RNText>
              <RNText style={s.adminSub}>Manage platform · {profile.admin_role.replace('_', ' ')}</RNText>
            </View>
            <ChevronRight size={20} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        ) : null}

        {/* ── Sign out ── */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: signOut }])}
          style={s.signOutBtn}
        >
          <LogOut size={18} color="#EF4444" strokeWidth={2} />
          <RNText style={s.signOutText}>Sign Out</RNText>
        </TouchableOpacity>

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Avatar source picker modal ── */}
      <Modal visible={avatarModal} transparent animationType="slide" onRequestClose={() => setAvatarModal(false)}>
        <Pressable style={s.modalOverlay} onPress={() => setAvatarModal(false)}>
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <RNText style={s.modalTitle}>Update Profile Photo</RNText>
            <RNText style={s.modalSub}>Choose how you'd like to update your photo</RNText>

            <TouchableOpacity style={s.modalOption} onPress={() => pickImage('camera')}>
              <View style={[s.modalOptionIcon, { backgroundColor: colors.primaryLight }]}>
                <Camera size={24} color={colors.primary} strokeWidth={2} />
              </View>
              <View style={s.modalOptionText}>
                <RNText style={s.modalOptionTitle}>Take Photo</RNText>
                <RNText style={s.modalOptionSub}>Use your camera</RNText>
              </View>
              <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
            </TouchableOpacity>

            <TouchableOpacity style={s.modalOption} onPress={() => pickImage('gallery')}>
              <View style={[s.modalOptionIcon, { backgroundColor: colors.successLight }]}>
                <ImageIcon size={24} color={colors.success} strokeWidth={2} />
              </View>
              <View style={s.modalOptionText}>
                <RNText style={s.modalOptionTitle}>Choose from Gallery</RNText>
                <RNText style={s.modalOptionSub}>Pick from your photos</RNText>
              </View>
              <ChevronRight size={18} color="#CBD5E1" strokeWidth={2} />
            </TouchableOpacity>

            <TouchableOpacity style={s.modalCancel} onPress={() => setAvatarModal(false)}>
              <X size={18} color="#64748B" strokeWidth={2} />
              <RNText style={s.modalCancelText}>Cancel</RNText>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* ── Image preview / confirm modal ── */}
      <Modal visible={previewModal} transparent animationType="fade" onRequestClose={() => { setPreviewModal(false); setPreviewUri(null); }}>
        <View style={s.previewOverlay}>
          <View style={s.previewCard}>
            <RNText style={s.previewTitle}>Preview Photo</RNText>
            <RNText style={s.previewSub}>This is how your profile photo will look</RNText>

            {/* Large circular preview */}
            <View style={s.previewImageWrap}>
              {previewUri ? (
                <Image source={{ uri: previewUri }} style={s.previewImage} />
              ) : null}
              <View style={s.previewRing} />
            </View>

            {/* Side-by-side: current vs new */}
            <View style={s.previewCompare}>
              <View style={s.previewCompareItem}>
                <Avatar name={displayName} uri={profile?.avatar_url} size={52} />
                <RNText style={s.previewCompareLabel}>Current</RNText>
              </View>
              <View style={s.previewArrow}>
                <ChevronRight size={20} color="#CBD5E1" strokeWidth={2} />
              </View>
              <View style={s.previewCompareItem}>
                {previewUri ? <Image source={{ uri: previewUri }} style={s.previewCompareImg} /> : null}
                <RNText style={[s.previewCompareLabel, { color: TEAL, fontWeight: '700' }]}>New</RNText>
              </View>
            </View>

            {/* Actions */}
            <View style={s.previewActions}>
              <TouchableOpacity
                style={s.previewRetake}
                onPress={() => { setPreviewModal(false); setPreviewUri(null); setTimeout(() => setAvatarModal(true), 300); }}
              >
                <Trash2 size={16} color="#64748B" strokeWidth={2} />
                <RNText style={s.previewRetakeText}>Retake</RNText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[s.previewConfirm, uploadAvatar.isPending && { opacity: 0.7 }]}
                onPress={confirmUpload}
                disabled={uploadAvatar.isPending}
              >
                {uploadAvatar.isPending
                  ? <ActivityIndicator size={16} color="#fff" />
                  : <Upload size={16} color="#fff" strokeWidth={2.5} />}
                <RNText style={s.previewConfirmText}>
                  {uploadAvatar.isPending ? 'Uploading…' : 'Use This Photo'}
                </RNText>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

import { colors, spacing, shadows, radii } from '@/src/styles/tokens';

const TEAL = colors.infoDark;
const TEAL_LIGHT = colors.infoLight;

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: spacing.lg },

  // Hero
  heroCard: {
    backgroundColor: colors.bgCard,
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: radii['3xl'],
    borderWidth: 1, borderColor: colors.borderLight,
    ...shadows.card,
  },
  heroBand: { height: 80, backgroundColor: TEAL, borderTopLeftRadius: radii['3xl'], borderTopRightRadius: radii['3xl'] },
  avatarRow: { alignItems: 'center', marginTop: -44 },
  avatarWrap: {
    width: 94, height: 94,
    borderRadius: 47,
    borderWidth: 3, borderColor: colors.bgCard,
    backgroundColor: colors.bgCard,
    alignItems: 'center', justifyContent: 'center',
  },
  cameraBtn: {
    position: 'absolute', bottom: 2, right: 2,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: TEAL, borderWidth: 2.5, borderColor: colors.bgCard,
    alignItems: 'center', justifyContent: 'center',
  },
  heroBody:      { alignItems: 'center', paddingTop: 10, paddingHorizontal: 20, paddingBottom: 16 },
  heroName:      { fontSize: 20, fontWeight: '700', color: colors.textPrimary, letterSpacing: 0.2 },
  heroTitle:     { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  heroEmail:     { fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },
  roleBadge:     { marginTop: 8, backgroundColor: TEAL_LIGHT, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radii.pill },
  roleBadgeText: { fontSize: 12, fontWeight: '600', color: TEAL },
  statsRow:      { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.borderLight, paddingVertical: 14, paddingHorizontal: 8 },
  statItem:      { flex: 1, alignItems: 'center' },
  statDivider:   { borderRightWidth: 1, borderRightColor: colors.border },
  statValue:     { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
  statLabel:     { fontSize: 11, color: colors.textPlaceholder, marginTop: 2, fontWeight: '500' },

  // Completion
  completionCard: {
    backgroundColor: colors.bgCard, marginHorizontal: spacing.lg, marginTop: spacing.md,
    borderRadius: radii['2xl'], padding: spacing.lg,
    borderWidth: 1, borderColor: colors.borderLight,
    ...shadows.card,
  },
  completionLeft:    { flex: 1 },
  completionTitle:   { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  completionSub:     { fontSize: 12, color: colors.textMuted, marginTop: 2, lineHeight: 17 },
  completionPct:     { backgroundColor: TEAL_LIGHT, borderRadius: radii.sm, paddingHorizontal: 10, paddingVertical: 4, marginLeft: spacing.md },
  completionPctText: { fontSize: 15, fontWeight: '800', color: TEAL },
  progressTrack:     { height: 7, backgroundColor: colors.border, borderRadius: radii.pill, overflow: 'hidden' },
  progressFill:      { height: '100%', backgroundColor: TEAL, borderRadius: radii.pill },
  completionInner:   { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  completionCta:     { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  completionCtaText: { fontSize: 13, fontWeight: '600', color: TEAL, flex: 1 },

  // Menu
  menuCard: {
    backgroundColor: colors.bgCard, marginHorizontal: spacing.lg, marginTop: spacing.md,
    borderRadius: radii['2xl'], overflow: 'hidden',
    borderWidth: 1, borderColor: colors.borderLight,
    ...shadows.card,
  },
  menuRow:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: 14, backgroundColor: colors.bgCard },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  menuIcon:      { width: 38, height: 38, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  menuLabel:     { flex: 1, fontSize: 14, fontWeight: '500', color: colors.textSecondary },

  // Admin
  adminCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.primary, marginHorizontal: spacing.lg, marginTop: spacing.md,
    borderRadius: radii['2xl'], padding: spacing.lg,
    ...shadows.strong,
  },
  adminIcon:  { width: 44, height: 44, borderRadius: radii.xl, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  adminText:  { flex: 1 },
  adminTitle: { fontSize: 15, fontWeight: '700', color: colors.textInverse },
  adminSub:   { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  // Sign out
  signOutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginHorizontal: spacing.lg, marginTop: spacing.md, paddingVertical: 14, borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.dangerBorder, backgroundColor: colors.dangerLight, gap: 8 },
  signOutText: { fontSize: 14, fontWeight: '600', color: colors.danger },

  // Avatar source picker modal
  modalOverlay:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet:        { backgroundColor: colors.bgCard, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 36, paddingTop: 12 },
  modalHandle:       { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle:        { fontSize: 18, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  modalSub:          { fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: 4, marginBottom: 24 },
  modalOption:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  modalOptionIcon:   { width: 48, height: 48, borderRadius: radii.xl, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  modalOptionText:   { flex: 1 },
  modalOptionTitle:  { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  modalOptionSub:    { fontSize: 12, color: colors.textPlaceholder, marginTop: 2 },
  modalCancel:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 20, gap: 8 },
  modalCancelText:   { fontSize: 15, fontWeight: '600', color: colors.textMuted },

  // Image preview modal
  previewOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  previewCard:        { backgroundColor: colors.bgCard, borderRadius: 28, padding: 24, width: '100%', alignItems: 'center', ...shadows.strong },
  previewTitle:       { fontSize: 20, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 },
  previewSub:         { fontSize: 13, color: colors.textMuted, marginBottom: 24, textAlign: 'center' },
  previewImageWrap:   { width: 140, height: 140, borderRadius: 70, overflow: 'hidden', marginBottom: 20, position: 'relative', borderWidth: 4, borderColor: TEAL },
  previewImage:       { width: '100%', height: '100%' },
  previewRing:        { position: 'absolute', inset: 0, borderRadius: 70, borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)' },
  previewCompare:     { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28, backgroundColor: colors.bgSubtle, borderRadius: radii['2xl'], padding: spacing.lg, width: '100%', justifyContent: 'center' },
  previewCompareItem: { alignItems: 'center', gap: 6 },
  previewCompareImg:  { width: 52, height: 52, borderRadius: 26 },
  previewCompareLabel:{ fontSize: 11, fontWeight: '600', color: colors.textPlaceholder },
  previewArrow:       { opacity: 0.4 },
  previewActions:     { flexDirection: 'row', gap: 12, width: '100%' },
  previewRetake:      { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: radii.xl, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.bgSubtle },
  previewRetakeText:  { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  previewConfirm:     { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: radii.xl, backgroundColor: TEAL },
  previewConfirmText: { fontSize: 14, fontWeight: '700', color: colors.textInverse },
});
