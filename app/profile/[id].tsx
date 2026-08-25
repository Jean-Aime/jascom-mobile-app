import { useState } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Linking,
  ActivityIndicator, ImageBackground, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { RatingStars } from '@/src/components/ui/RatingStars';
import {
  ArrowLeft, MapPin, ShieldCheck, Briefcase, Award,
  Mail, Phone, Calendar, Flag, MoreVertical, Lock,
  Globe, Github, Linkedin, Star, Clock, DollarSign,
  CheckCircle, ExternalLink,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { usePresence, useStartConversation } from '@/src/hooks/useSmartPlatform';
import {
  usePublicProfile, usePublicProfileSkills,
  usePublicProfileExperience, usePublicProfileReviews,
  usePublicProfileEducation, usePublicProfileCertificates,
} from '@/src/hooks/useJobSeeker';
import { OnlineStatus } from '@/src/components/ui/OnlineStatus';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { ReportModal } from '@/src/components/feedback/ReportModal';

const SKILL_LEVEL_COLOR: Record<string, string> = {
  beginner: '#94A3B8',
  intermediate: '#F59E0B',
  advanced: '#2563EB',
  expert: '#7C3AED',
};

const AVAILABILITY_COLOR: Record<string, string> = {
  available: '#22C55E',
  busy: '#F59E0B',
  unavailable: '#EF4444',
};

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { data: profile, isLoading } = usePublicProfile(id ?? '');
  const { data: skills = [] } = usePublicProfileSkills(id ?? '');
  const { data: experience = [] } = usePublicProfileExperience(id ?? '');
  const { data: education = [] } = usePublicProfileEducation(id ?? '');
  const { data: certificates = [] } = usePublicProfileCertificates(id ?? '');
  const { data: reviews = [] } = usePublicProfileReviews(id ?? '');
  const isGuest = useAuthStore((s) => s.isGuest);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const { data: presence } = usePresence(id ?? '');
  const startConversation = useStartConversation();

  const handleMessage = async () => {
    if (isGuest) { setShowGuestModal(true); return; }
    if (!profile) return;
    try {
      const convId = await startConversation.mutateAsync(profile.id);
      router.push(`/chat/${convId}`);
    } catch { /* fallback */ }
  };

  if (isLoading) {
    return (
      <View style={[s.loadWrap, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[s.loadWrap, { paddingTop: insets.top }]}>
        <Text variant="h4" weight="bold" className="text-neutral-900">Profile not found</Text>
        <Pressable onPress={() => router.back()} style={s.backFallback}>
          <Text style={s.backFallbackText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const displayTitle = profile.professional_title
    ?? profile.role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  const hasSocials = profile.linkedin_url || profile.github_url
    || profile.portfolio_website || profile.personal_website;

  const primarySkills = skills.filter(s => s.is_primary);
  const otherSkills = skills.filter(s => !s.is_primary);

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        stickyHeaderIndices={[]}
      >
        {/* ── Hero / Cover ── */}
        <View style={s.heroWrap}>
          <ImageBackground
            source={profile.cover_photo_url ? { uri: profile.cover_photo_url } : undefined}
            style={[s.coverBg, { paddingTop: insets.top + 8 }]}
            imageStyle={s.coverImg}
          >
            {/* Fallback gradient when no cover photo */}
            {!profile.cover_photo_url ? (
              <LinearGradient
                colors={['#0F172A', '#1E3A8A', '#2563EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
            ) : (
              <LinearGradient
                colors={['rgba(15,23,42,0.15)', 'rgba(15,23,42,0.55)', 'rgba(15,23,42,0.85)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFillObject}
              />
            )}

            {/* Top bar */}
            <View style={s.topBar}>
              <Pressable onPress={() => router.back()} hitSlop={12} style={s.iconBtn}>
                <ArrowLeft size={20} color="#fff" strokeWidth={2.5} />
              </Pressable>
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setShowMenu(!showMenu)} hitSlop={12} style={s.iconBtn}>
                <MoreVertical size={20} color="#fff" strokeWidth={2.5} />
              </Pressable>
            </View>

            {/* Bottom fade label — name preview while scrolling up */}
            <View style={s.coverBottom}>
              {profile.verification_status === 'verified' ? (
                <View style={s.verifiedPill}>
                  <ShieldCheck size={11} color="#fff" strokeWidth={2.5} />
                  <Text variant="caption" weight="semiBold" style={s.verifiedPillText}>Verified</Text>
                </View>
              ) : null}
            </View>
          </ImageBackground>

          {/* Floating avatar */}
          <View style={s.avatarWrap}>
            {/* Outer glow ring */}
            <View style={s.avatarGlow}>
              {/* White border ring */}
              <View style={s.avatarRing}>
                <Avatar name={profile.full_name} uri={profile.avatar_url} size={100} />
              </View>
            </View>
            {profile.verification_status === 'verified' ? (
              <View style={s.verifiedBadge}>
                <ShieldCheck size={14} color="#fff" strokeWidth={2.5} fill="#2563EB" />
              </View>
            ) : null}
          </View>
        </View>

        {/* ── Identity ── */}
        <View style={s.identityWrap}>
          {/* Name */}
          <Text variant="h3" weight="bold" style={s.nameText}>
            {profile.full_name}
          </Text>

          {/* Title */}
          <Text variant="label" weight="medium" style={s.titleText}>
            {displayTitle}
          </Text>

          {/* Meta chips row */}
          <View style={s.metaRow}>
            {profile.location ? (
              <View style={s.metaChip}>
                <MapPin size={12} color="#2563EB" strokeWidth={2} />
                <Text variant="caption" weight="medium" style={s.metaChipText}>{profile.location}</Text>
              </View>
            ) : null}
            {profile.years_of_experience ? (
              <View style={s.metaChip}>
                <Briefcase size={12} color="#2563EB" strokeWidth={2} />
                <Text variant="caption" weight="medium" style={s.metaChipText}>
                  {profile.years_of_experience}y exp
                </Text>
              </View>
            ) : null}
            {profile.hourly_rate ? (
              <View style={[s.metaChip, s.metaChipAccent]}>
                <DollarSign size={12} color="#D97706" strokeWidth={2} />
                <Text variant="caption" weight="semiBold" style={s.metaChipAccentText}>
                  {profile.hourly_rate} {profile.salary_currency ?? 'RWF'}/hr
                </Text>
              </View>
            ) : null}
          </View>

          {/* Divider */}
          <View style={s.identityDivider} />

          {/* Availability + online status side by side */}
          <View style={s.statusRow}>
            <View style={[
              s.availChip,
              { backgroundColor: AVAILABILITY_COLOR[profile.availability] + '15' },
            ]}>
              <View style={[s.availDot, { backgroundColor: AVAILABILITY_COLOR[profile.availability] }]} />
              <Text
                variant="caption"
                weight="semiBold"
                style={[s.availText, { color: AVAILABILITY_COLOR[profile.availability] }]}
              >
                {profile.availability.charAt(0).toUpperCase() + profile.availability.slice(1)}
              </Text>
            </View>

            <View style={s.statusSep} />

            <OnlineStatus presence={presence ?? null} size="sm" />
          </View>
        </View>

        {/* ── Action buttons ── */}
        <View style={s.actionRow}>
          <Pressable
            style={({ pressed }) => [s.msgBtn, pressed && { opacity: 0.88 }]}
            onPress={handleMessage}
            accessibilityRole="button"
          >
            <LinearGradient
              colors={['#3B82F6', '#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.msgBtnGradient}
            >
              <Mail size={17} color="#fff" strokeWidth={2.5} />
              <Text variant="label" weight="semiBold" style={s.msgBtnText}>Message</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.callBtn, pressed && { opacity: 0.75 }]}
            onPress={() => {
              if (isGuest) { setShowGuestModal(true); return; }
              if (profile.phone) Linking.openURL(`tel:${profile.phone}`).catch(() => {});
            }}
            accessibilityRole="button"
          >
            <Phone size={19} color={isGuest ? '#CBD5E1' : '#2563EB'} strokeWidth={2.5} />
            {isGuest ? <Lock size={10} color="#CBD5E1" strokeWidth={2.5} style={{ position: 'absolute', bottom: 8, right: 8 }} /> : null}
          </Pressable>
        </View>

        {/* ── Stats strip ── */}
        <View style={s.statsCard}>
          <View style={s.statCell}>
            <Text style={s.statValue}>{profile.rating.toFixed(1)}</Text>
            <RatingStars rating={profile.rating} size={10} />
            <Text style={s.statLabel}>{profile.review_count} reviews</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statCell}>
            <Text style={s.statValue}>{profile.completed_jobs}</Text>
            <View style={s.statIconWrap}>
              <Briefcase size={13} color="#2563EB" strokeWidth={2} />
            </View>
            <Text style={s.statLabel}>Completed</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statCell}>
            <Text style={s.statValue}>{skills.length}</Text>
            <View style={s.statIconWrap}>
              <Award size={13} color="#7C3AED" strokeWidth={2} />
            </View>
            <Text style={s.statLabel}>Skills</Text>
          </View>
          {profile.response_time ? (
            <>
              <View style={s.statDivider} />
              <View style={s.statCell}>
                <View style={s.statIconWrap}>
                  <Clock size={13} color="#D97706" strokeWidth={2} />
                </View>
                <Text style={[s.statValue, { fontSize: 13 }]} numberOfLines={1}>
                  {profile.response_time}
                </Text>
                <Text style={s.statLabel}>Response</Text>
              </View>
            </>
          ) : null}
        </View>

        {/* ── About ── */}
        {(profile.bio || profile.professional_summary) ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>About</Text>
              </View>
            </View>
            <Text style={s.aboutText}>
              {profile.professional_summary ?? profile.bio}
            </Text>
          </View>
        ) : null}

        {/* ── Skills ── */}
        {skills.length > 0 ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>Skills</Text>
              </View>
              <View style={s.skillCountPill}>
                <Text style={s.skillCountText}>{skills.length}</Text>
              </View>
            </View>

            {primarySkills.length > 0 ? (
              <>
                <Text style={s.skillGroupLabel}>PRIMARY</Text>
                <View style={s.skillsWrap}>
                  {primarySkills.map((skill, i) => (
                    <View
                      key={skill.id ?? i}
                      style={[
                        s.skillChip,
                        { borderColor: SKILL_LEVEL_COLOR[skill.level] ?? '#CBD5E1' },
                      ]}
                    >
                      <View style={[s.skillDot, { backgroundColor: SKILL_LEVEL_COLOR[skill.level] ?? '#CBD5E1' }]} />
                      <Text style={s.skillChipText}>{skill.name}</Text>
                      <Text style={[s.skillLevelText, { color: SKILL_LEVEL_COLOR[skill.level] ?? '#CBD5E1' }]}>
                        {skill.level.charAt(0).toUpperCase() + skill.level.slice(1)}
                      </Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {otherSkills.length > 0 ? (
              <>
                <Text style={[s.skillGroupLabel, primarySkills.length > 0 && { marginTop: 14 }]}>OTHER</Text>
                <View style={s.skillsWrap}>
                  {otherSkills.map((skill, i) => (
                    <View key={skill.id ?? i} style={s.skillChipPlain}>
                      <Text style={s.skillChipPlainText}>{skill.name}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </View>
        ) : null}

        {/* ── Experience ── */}
        {experience.length > 0 ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>Experience</Text>
              </View>
              <View style={s.expCountPill}>
                <Text style={s.expCountText}>{experience.length} {experience.length === 1 ? 'role' : 'roles'}</Text>
              </View>
            </View>

            <View style={s.timeline}>
              {experience.map((exp, i) => (
                <View key={exp.id ?? i} style={s.timelineRow}>
                  {/* Left column: line + dot */}
                  <View style={s.timelineLeft}>
                    <View style={s.timelineDotOuter}>
                      <View style={s.timelineDotInner} />
                    </View>
                    {i < experience.length - 1 ? (
                      <View style={s.timelineLine} />
                    ) : null}
                  </View>

                  {/* Right column: card */}
                  <View style={[s.timelineCard, i < experience.length - 1 && { marginBottom: 16 }]}>
                    {/* Icon + title row */}
                    <View style={s.timelineCardHeader}>
                      <View style={s.timelineIconBox}>
                        <Briefcase size={15} color="#2563EB" strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={s.expPosition}>{exp.position}</Text>
                        <Text style={s.expCompany}>{exp.company}</Text>
                      </View>
                      {exp.is_current ? (
                        <View style={s.currentBadge}>
                          <Text style={s.currentBadgeText}>Now</Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Date range */}
                    {(exp.start_date || exp.end_date) ? (
                      <View style={s.expDateRow}>
                        <Calendar size={11} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.expDateText}>
                          {exp.start_date ?? ''}
                          {exp.end_date
                            ? ` – ${exp.end_date}`
                            : exp.is_current ? ' – Present' : ''}
                        </Text>
                      </View>
                    ) : null}

                    {/* Responsibilities */}
                    {exp.responsibilities ? (
                      <Text style={s.expDesc}>{exp.responsibilities}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* ── Education ── */}
        {education.length > 0 ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>Education</Text>
              </View>
              <View style={s.expCountPill}>
                <Text style={s.expCountText}>{education.length} {education.length === 1 ? 'record' : 'records'}</Text>
              </View>
            </View>

            <View style={s.timeline}>
              {education.map((edu, i) => (
                <View key={edu.id ?? i} style={s.timelineRow}>
                  <View style={s.timelineLeft}>
                    <View style={[s.timelineDotOuter, { borderColor: '#7C3AED' }]}>
                      <View style={[s.timelineDotInner, { backgroundColor: '#7C3AED' }]} />
                    </View>
                    {i < education.length - 1 ? (
                      <View style={[s.timelineLine, { backgroundColor: '#DDD6FE' }]} />
                    ) : null}
                  </View>

                  <View style={[s.timelineCard, i < education.length - 1 && { marginBottom: 16 }]}>
                    <View style={s.timelineCardHeader}>
                      <View style={[s.timelineIconBox, { backgroundColor: '#F5F3FF' }]}>
                        <Award size={15} color="#7C3AED" strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <Text style={s.expPosition}>{edu.degree}{edu.field_of_study ? ` in ${edu.field_of_study}` : ''}</Text>
                        <Text style={[s.expCompany, { color: '#7C3AED' }]}>{edu.institution}</Text>
                      </View>
                      {edu.is_current ? (
                        <View style={s.currentBadge}>
                          <Text style={s.currentBadgeText}>Now</Text>
                        </View>
                      ) : null}
                    </View>

                    {(edu.start_date || edu.end_date) ? (
                      <View style={s.expDateRow}>
                        <Calendar size={11} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.expDateText}>
                          {edu.start_date ?? ''}
                          {edu.end_date
                            ? ` – ${edu.end_date}`
                            : edu.is_current ? ' – Present' : ''}
                        </Text>
                      </View>
                    ) : null}

                    {edu.description ? (
                      <Text style={s.expDesc}>{edu.description}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* ── Certificates ── */}
        {certificates.length > 0 ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={[s.sectionAccent, { backgroundColor: '#F59E0B' }]} />
                <Text style={s.sectionTitle}>Certificates</Text>
              </View>
              <View style={s.expCountPill}>
                <Text style={s.expCountText}>{certificates.length} {certificates.length === 1 ? 'certificate' : 'certificates'}</Text>
              </View>
            </View>

            {certificates.map((cert, i) => (
              <View key={cert.id ?? i} style={[s.reviewCard, i < certificates.length - 1 && { marginBottom: 12 }]}>  
                <View style={s.reviewHeader}>
                  <View style={[s.timelineIconBox, { backgroundColor: '#FFFBEB' }]}>
                    <Award size={16} color="#F59E0B" strokeWidth={2} />
                  </View>
                  <View style={s.reviewMeta}>
                    <Text style={s.reviewAuthor}>{cert.title}</Text>
                    <Text style={[s.reviewDate, { marginTop: 2 }]}>{cert.issuing_organization}</Text>
                  </View>
                </View>
                <View style={[s.reviewCommentWrap, { marginTop: 8, paddingTop: 8 }]}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {cert.issue_date ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Calendar size={11} color="#94A3B8" strokeWidth={2} />
                        <Text style={s.reviewDate}>Issued {cert.issue_date}</Text>
                      </View>
                    ) : null}
                    {cert.expiration_date ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Calendar size={11} color="#EF4444" strokeWidth={2} />
                        <Text style={[s.reviewDate, { color: '#EF4444' }]}>Expires {cert.expiration_date}</Text>
                      </View>
                    ) : null}
                  </View>
                  {cert.credential_id ? (
                    <Text style={[s.reviewDate, { marginTop: 4 }]}>ID: {cert.credential_id}</Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* ── Social / Links ── */}
        {hasSocials ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>Links</Text>
              </View>
            </View>
            <View style={s.linksWrap}>
              {profile.linkedin_url ? (
                <Pressable
                  style={({ pressed }) => [s.linkCard, pressed && { opacity: 0.75 }]}
                  onPress={() => Linking.openURL(profile.linkedin_url!).catch(() => {})}
                >
                  <View style={[s.linkIconBox, { backgroundColor: '#E8F0FE' }]}>
                    <Linkedin size={18} color="#0A66C2" strokeWidth={2} />
                  </View>
                  <View style={s.linkCardBody}>
                    <Text style={s.linkCardTitle}>LinkedIn</Text>
                    <Text style={s.linkCardSub}>View profile</Text>
                  </View>
                  <ExternalLink size={13} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              ) : null}
              {profile.github_url ? (
                <Pressable
                  style={({ pressed }) => [s.linkCard, pressed && { opacity: 0.75 }]}
                  onPress={() => Linking.openURL(profile.github_url!).catch(() => {})}
                >
                  <View style={[s.linkIconBox, { backgroundColor: '#F1F5F9' }]}>
                    <Github size={18} color="#0F172A" strokeWidth={2} />
                  </View>
                  <View style={s.linkCardBody}>
                    <Text style={s.linkCardTitle}>GitHub</Text>
                    <Text style={s.linkCardSub}>View repositories</Text>
                  </View>
                  <ExternalLink size={13} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              ) : null}
              {(profile.portfolio_website || profile.personal_website) ? (
                <Pressable
                  style={({ pressed }) => [s.linkCard, pressed && { opacity: 0.75 }]}
                  onPress={() => Linking.openURL((profile.portfolio_website ?? profile.personal_website)!).catch(() => {})}
                >
                  <View style={[s.linkIconBox, { backgroundColor: '#EFF6FF' }]}>
                    <Globe size={18} color="#2563EB" strokeWidth={2} />
                  </View>
                  <View style={s.linkCardBody}>
                    <Text style={s.linkCardTitle}>Portfolio</Text>
                    <Text style={s.linkCardSub}>View website</Text>
                  </View>
                  <ExternalLink size={13} color="#CBD5E1" strokeWidth={2} />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* ── Reviews ── */}
        {reviews.length > 0 ? (
          <View style={s.section}>
            <View style={s.sectionHeader}>
              <View style={s.sectionTitleRow}>
                <View style={s.sectionAccent} />
                <Text style={s.sectionTitle}>Reviews</Text>
              </View>
              <View style={s.ratingPill}>
                <Star size={12} color="#F59E0B" fill="#F59E0B" strokeWidth={0} />
                <Text style={s.ratingPillValue}>{profile.rating.toFixed(1)}</Text>
                <Text style={s.ratingPillCount}>({profile.review_count})</Text>
              </View>
            </View>
            {reviews.map((review, i) => (
              <View key={review.id} style={[s.reviewCard, i < reviews.length - 1 && { marginBottom: 12 }]}>
                <View style={s.reviewHeader}>
                  <Avatar name={review.author?.full_name ?? 'User'} uri={review.author?.avatar_url} size={42} />
                  <View style={s.reviewMeta}>
                    <Text style={s.reviewAuthor}>{review.author?.full_name ?? 'Anonymous'}</Text>
                    <View style={s.reviewStarsRow}>
                      <RatingStars rating={review.rating} size={11} />
                      <Text style={s.reviewDate}>
                        {new Date(review.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                      </Text>
                    </View>
                  </View>
                  {review.rating >= 4 ? (
                    <View style={s.reviewBadge}>
                      <CheckCircle size={13} color="#16A34A" strokeWidth={2.5} />
                      <Text style={s.reviewBadgeText}>Recommended</Text>
                    </View>
                  ) : null}
                </View>
                {review.comment ? (
                  <View style={s.reviewCommentWrap}>
                    <Text style={s.reviewComment}>{review.comment}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {/* Dropdown menu */}
      {showMenu ? (
        <View style={[s.menuDropdown, { top: insets.top + 52 }]}>
          <Pressable onPress={() => { setShowReport(true); setShowMenu(false); }} style={s.menuItem}>
            <Flag size={15} color="#EF4444" strokeWidth={2} />
            <Text variant="label" className="text-danger-500 ml-3">Report User</Text>
          </Pressable>
        </View>
      ) : null}

      <GuestSignInModal
        visible={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Sign in to Message"
        message="Create an account to chat with other users on JACOM CONNECT."
        action="message"
      />
      <ReportModal
        visible={showReport}
        onClose={() => setShowReport(false)}
        targetType="user"
        targetId={profile.id}
        targetLabel="User"
      />
    </View>
  );
}

const COVER_HEIGHT = 260;
const AVATAR_SIZE = 100;
const AVATAR_OFFSET = AVATAR_SIZE / 2 + 6;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', padding: 20 },
  backFallback: {
    marginTop: 16, backgroundColor: '#2563EB',
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24,
  },
  backFallbackText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  // Hero
  heroWrap: { position: 'relative', marginBottom: AVATAR_OFFSET + 16 },
  coverBg: { height: COVER_HEIGHT, backgroundColor: '#0F172A', justifyContent: 'space-between' },
  coverImg: { resizeMode: 'cover' },
  topBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
  },
  iconBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  coverBottom: {
    paddingHorizontal: 20, paddingBottom: 16,
    flexDirection: 'row', alignItems: 'flex-end',
  },
  verifiedPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(37,99,235,0.75)',
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
  },
  verifiedPillText: { color: '#fff', fontSize: 11, marginLeft: 4 },
  avatarWrap: {
    position: 'absolute',
    bottom: -(AVATAR_OFFSET),
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  avatarGlow: {
    width: AVATAR_SIZE + 16, height: AVATAR_SIZE + 16,
    borderRadius: (AVATAR_SIZE + 16) / 2,
    backgroundColor: 'rgba(37,99,235,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarRing: {
    width: AVATAR_SIZE + 8, height: AVATAR_SIZE + 8,
    borderRadius: (AVATAR_SIZE + 8) / 2,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#fff',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.2, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 8 },
    }),
  },
  verifiedBadge: {
    position: 'absolute', bottom: 6, right: 6,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5, borderColor: '#fff',
    ...Platform.select({
      ios: { shadowColor: '#2563EB', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
    }),
  },

  // Identity
  identityWrap: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  nameText: {
    fontSize: 24,
    color: '#0F172A',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  titleText: {
    fontSize: 14,
    color: '#2563EB',
    marginTop: 4,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 12,
    marginHorizontal: -4,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    margin: 4,
  },
  metaChipText: {
    color: '#1E40AF',
    fontSize: 12,
    marginLeft: 5,
  },
  metaChipAccent: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  metaChipAccentText: {
    color: '#92400E',
    fontSize: 12,
    marginLeft: 5,
  },
  identityDivider: {
    width: 40,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    marginTop: 16,
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  availChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginRight: 10,
  },
  availDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  availText: {
    fontSize: 12,
  },
  statusSep: {
    width: 1,
    height: 14,
    backgroundColor: '#E2E8F0',
  },

  // Actions
  actionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  msgBtn: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    marginRight: 10,
    ...Platform.select({
      ios: { shadowColor: '#2563EB', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 5 },
      web: { boxShadow: '0 4px 10px rgba(37,99,235,0.35)' },
    }),
  },
  msgBtnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  msgBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.1,
    marginLeft: 8,
  },
  callBtn: {
    width: 52,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.07, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(15,23,42,0.07)' },
    }),
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },

  // Stats
  statsCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 18,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 3px 12px rgba(15,23,42,0.07)' },
    }),
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 4,
  },
  statDivider: { width: 1, backgroundColor: '#F1F5F9' },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.4,
    lineHeight: 24,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    letterSpacing: 0.2,
    marginTop: 4,
    textAlign: 'center',
  },
  statIconWrap: {
    width: 26, height: 26,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },

  // Sections
  section: { paddingHorizontal: 20, marginTop: 28 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionAccent: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#2563EB',
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },

  // About
  aboutText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#475569',
    letterSpacing: 0.1,
  },

  // Skills
  skillCountPill: {
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  skillCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },
  skillGroupLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 22,
    backgroundColor: '#fff',
    borderWidth: 1.5,
    margin: 4,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 1 },
      web: { boxShadow: '0 1px 4px rgba(15,23,42,0.05)' },
    }),
  },
  skillChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 6,
  },
  skillLevelText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginLeft: 4,
  },
  skillChipPlain: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    margin: 4,
  },
  skillChipPlainText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  skillDot: { width: 7, height: 7, borderRadius: 4 },

  // Timeline (experience)
  timeline: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', marginBottom: 0 },
  timelineLeft: {
    width: 28,
    alignItems: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  timelineDotOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  timelineDotInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: '#DBEAFE',
    marginTop: 2,
    marginBottom: -4,
  },
  timelineCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 8px rgba(15,23,42,0.05)' },
    }),
  },
  timelineCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 0,
  },
  timelineIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 10,
  },
  expPosition: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.1,
  },
  expCompany: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2563EB',
    marginTop: 2,
  },
  expDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  expDateText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    marginLeft: 5,
  },
  expDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: '#64748B',
    marginTop: 8,
  },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  currentBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
    letterSpacing: 0.3,
  },
  expCountPill: {
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  expCountText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  // Links
  linksWrap: { width: '100%' },
  linkCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 10,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 8px rgba(15,23,42,0.05)' },
    }),
  },
  linkIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 12,
  },
  linkCardBody: {
    flex: 1,
    flexShrink: 1,
  },
  linkCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  linkCardSub: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },

  // Reviews
  reviewCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 1 },
      web: { boxShadow: '0 2px 8px rgba(15,23,42,0.05)' },
    }),
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center' },
  reviewMeta: { flex: 1, marginLeft: 12 },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  reviewStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  reviewDate: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
    marginLeft: 8,
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginLeft: 8,
  },
  reviewBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
    marginLeft: 4,
  },
  reviewCommentWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  reviewComment: {
    fontSize: 14,
    lineHeight: 21,
    color: '#475569',
  },
  ratingPillValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginLeft: 4,
  },
  ratingPillCount: {
    fontSize: 12,
    color: '#94A3B8',
    marginLeft: 2,
  },

  // Menu
  menuDropdown: {
    position: 'absolute', right: 16,
    backgroundColor: '#fff', borderRadius: 12,
    padding: 8, zIndex: 200, minWidth: 160,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 8 },
      web: { boxShadow: '0 4px 12px rgba(0,0,0,0.12)' },
    }),
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8 },
});
