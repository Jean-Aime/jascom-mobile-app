import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Text } from '@/src/components/ui/Text';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { useAuthStore } from '@/src/store/authStore';
import { useUpdateProfile } from '@/src/hooks/useJobSeeker';
import { supabase } from '@/src/lib/supabase';
import {
  FileText, Upload, CheckCircle2, AlertCircle, Trash2,
  FilePlus, User, Image as ImageIcon,
} from 'lucide-react-native';

const TEAL = '#0F766E';

type DocType = { key: 'cv_url' | 'cover_photo_url'; label: string; desc: string; icon: typeof FileText; color: string; bg: string; accept: 'pdf' | 'image' };

const DOC_TYPES: DocType[] = [
  { key: 'cv_url',          label: 'Resume / CV',    desc: 'PDF format recommended. Max 5MB.',       icon: FileText,   color: '#2563EB', bg: '#EFF6FF', accept: 'pdf'   },
  { key: 'cover_photo_url', label: 'Cover Photo',    desc: 'Profile banner image. JPG/PNG, max 5MB.', icon: ImageIcon,  color: '#14B8A6', bg: '#F0FDFA', accept: 'image' },
];

export default function DocumentsScreen() {
  const user           = useAuthStore((s) => s.user);
  const profile        = useAuthStore((s) => s.profile);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const updateProfile  = useUpdateProfile();
  const [uploading, setUploading] = useState<string | null>(null);

  const uploadFile = async (docType: DocType) => {
    if (!user || !profile) return;
    try {
      setUploading(docType.key);
      let uri: string;
      let mimeType: string;
      let ext: string;

      if (docType.accept === 'image') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') { Alert.alert('Permission needed', 'Photo library access is required.'); return; }
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.85 });
        if (result.canceled || !result.assets[0]) return;
        uri = result.assets[0].uri;
        ext = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
        mimeType = 'image/' + (ext === 'jpg' ? 'jpeg' : ext);
      } else {
        const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
        if (result.canceled || !result.assets?.[0]) return;
        uri = result.assets[0].uri;
        mimeType = 'application/pdf';
        ext = 'pdf';
      }

      const bucket = docType.accept === 'image' ? 'avatars' : 'documents';
      const path   = `${docType.key}/${user.id}.${ext}`;
      const file = new FileSystem.File(uri);
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, bytes, { contentType: mimeType, upsert: true });
      if (uploadError) throw uploadError;

      let fileUrl: string;
      if (docType.accept === 'image') {
        // Cover photo is public (avatars bucket)
        const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
        fileUrl = urlData.publicUrl + '?t=' + Date.now();
      } else {
        // CV is private (documents bucket) — use a long-lived signed URL
        const { data: signedData, error: signError } = await supabase.storage
          .from(bucket)
          .createSignedUrl(path, 60 * 60 * 24 * 365 * 10); // 10 years
        if (signError) throw signError;
        fileUrl = signedData.signedUrl;
      }

      await updateProfile.mutateAsync({ id: profile.id, [docType.key]: fileUrl });
      await refreshProfile();
      Alert.alert('Success', `${docType.label} uploaded successfully!`);
    } catch (e) {
      Alert.alert('Upload failed', e instanceof Error ? e.message : 'Could not upload file.');
    } finally {
      setUploading(null);
    }
  };

  const removeFile = (docType: DocType) => {
    Alert.alert('Remove Document', `Remove your ${docType.label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            await updateProfile.mutateAsync({ id: profile!.id, [docType.key]: null });
            await refreshProfile();
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Failed to remove.');
          }
        },
      },
    ]);
  };

  const docValues: Record<string, string | null> = {
    cv_url: profile?.cv_url ?? null,
    cover_photo_url: profile?.cover_photo_url ?? null,
  };
  const uploadedCount = DOC_TYPES.filter((d) => !!docValues[d.key]).length;

  return (
    <View style={s.root}>
      <Header title="Documents" subtitle="Manage your files & uploads" showActions />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Summary card */}
        <View style={s.summaryCard}>
          <View style={s.summaryLeft}>
            <Text style={s.summaryTitle}>Your Documents</Text>
            <Text style={s.summarySub}>{uploadedCount} of {DOC_TYPES.length} uploaded</Text>
          </View>
          <View style={s.summaryBadge}>
            <Text style={s.summaryBadgeText}>{uploadedCount}/{DOC_TYPES.length}</Text>
          </View>
          <View style={s.summaryProgress}>
            <View style={[s.summaryFill, { width: `${(uploadedCount / DOC_TYPES.length) * 100}%` as any }]} />
          </View>
        </View>

        {/* Info banner */}
        <View style={s.infoBanner}>
          <AlertCircle size={16} color="#2563EB" strokeWidth={2} />
          <Text style={s.infoText}>
            Your CV is attached to every job application. Keep it up to date for best results.
          </Text>
        </View>

        {/* Document cards */}
        {DOC_TYPES.map((doc) => {
          const value = docValues[doc.key];
          const isUploading = uploading === doc.key;
          return (
            <View key={doc.key} style={s.docCard}>
              <View style={s.docHeader}>
                <View style={[s.docIcon, { backgroundColor: doc.bg }]}>
                  <doc.icon size={22} color={doc.color} strokeWidth={2} />
                </View>
                <View style={s.docInfo}>
                  <Text style={s.docLabel}>{doc.label}</Text>
                  <Text style={s.docDesc}>{doc.desc}</Text>
                </View>
                {value ? (
                  <View style={s.docStatusBadge}>
                    <CheckCircle2 size={14} color="#16A34A" strokeWidth={2.5} />
                    <Text style={s.docStatusText}>Uploaded</Text>
                  </View>
                ) : (
                  <View style={[s.docStatusBadge, s.docStatusMissing]}>
                    <AlertCircle size={14} color="#F59E0B" strokeWidth={2} />
                    <Text style={[s.docStatusText, { color: '#D97706' }]}>Missing</Text>
                  </View>
                )}
              </View>

              {/* Actions */}
              <View style={s.docActions}>
                <Pressable
                  style={[s.docBtn, s.docBtnPrimary, isUploading && { opacity: 0.6 }]}
                  onPress={() => uploadFile(doc)}
                  disabled={isUploading}
                >
                  {isUploading
                    ? <ActivityIndicator size={14} color="#fff" />
                    : <Upload size={14} color="#fff" strokeWidth={2.5} />}
                  <Text style={s.docBtnPrimaryText}>{value ? 'Replace' : 'Upload'}</Text>
                </Pressable>

                {value ? (
                  <Pressable style={[s.docBtn, s.docBtnDanger]} onPress={() => removeFile(doc)}>
                    <Trash2 size={14} color="#EF4444" strokeWidth={2} />
                    <Text style={s.docBtnDangerText}>Remove</Text>
                  </Pressable>
                ) : null}
              </View>

              {value ? (
                <View style={s.docPreviewRow}>
                  <FilePlus size={12} color="#94A3B8" strokeWidth={2} />
                  <Text style={s.docPreviewText} numberOfLines={1}>{value.split('/').pop()?.split('?')[0] ?? 'File uploaded'}</Text>
                </View>
              ) : null}
            </View>
          );
        })}

        {/* Profile completion tip */}
        <Pressable style={s.tipCard} onPress={() => router.push('/profile-edit')}>
          <View style={s.tipIcon}>
            <User size={20} color={TEAL} strokeWidth={2} />
          </View>
          <View style={s.tipText}>
            <Text style={s.tipTitle}>Complete Your Profile</Text>
            <Text style={s.tipSub}>Add education, experience & skills to boost visibility</Text>
          </View>
          <Text style={s.tipCta}>Go →</Text>
        </Pressable>

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: '#F1F5F9' },
  scroll: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 },

  summaryCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 18, marginBottom: 12,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 10 }, android: { elevation: 3 } }),
  },
  summaryLeft:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  summaryTitle:     { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  summarySub:       { fontSize: 12, color: '#64748B' },
  summaryBadge:     { backgroundColor: '#CCFBF1', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  summaryBadgeText: { fontSize: 13, fontWeight: '800', color: TEAL },
  summaryProgress:  { height: 6, backgroundColor: '#E2E8F0', borderRadius: 6, overflow: 'hidden' },
  summaryFill:      { height: '100%', backgroundColor: TEAL, borderRadius: 6 },

  infoBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: '#EFF6FF', borderRadius: 12, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#BFDBFE',
  },
  infoText: { flex: 1, fontSize: 12, color: '#1D4ED8', lineHeight: 18 },

  docCard: {
    backgroundColor: '#fff', borderRadius: 18, padding: 16, marginBottom: 12,
    ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 8 }, android: { elevation: 2 } }),
  },
  docHeader:      { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  docIcon:        { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  docInfo:        { flex: 1 },
  docLabel:       { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  docDesc:        { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 17 },
  docStatusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  docStatusMissing:{ backgroundColor: '#FFFBEB' },
  docStatusText:  { fontSize: 11, fontWeight: '600', color: '#16A34A' },

  docActions:       { flexDirection: 'row', gap: 10, marginBottom: 10 },
  docBtn:           { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12 },
  docBtnPrimary:    { backgroundColor: TEAL },
  docBtnPrimaryText:{ fontSize: 13, fontWeight: '700', color: '#fff' },
  docBtnDanger:     { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  docBtnDangerText: { fontSize: 13, fontWeight: '600', color: '#EF4444' },

  docPreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  docPreviewText:{ fontSize: 11, color: '#94A3B8', flex: 1 },

  tipCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#F0FDFA', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#CCFBF1', marginTop: 4,
  },
  tipIcon:  { width: 40, height: 40, borderRadius: 12, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center' },
  tipText:  { flex: 1 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  tipSub:   { fontSize: 12, color: '#64748B', marginTop: 2 },
  tipCta:   { fontSize: 14, fontWeight: '700', color: TEAL },
});
