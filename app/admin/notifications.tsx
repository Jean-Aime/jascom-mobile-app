import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, TextInput, Modal } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, Send, AlertCircle } from 'lucide-react-native';
import { useAdminNotifications, useAdminSendNotification } from '@/src/hooks/useAdmin';

const audiences = [
  { id: 'all',           label: 'Everyone'      },
  { id: 'employers',     label: 'Employers'     },
  { id: 'job_seekers',   label: 'Job Seekers'   },
  { id: 'customers',     label: 'Customers'     },
  { id: 'professionals', label: 'Professionals' },
];

export default function AdminNotificationsScreen() {
  const [showCompose, setShowCompose] = useState(false);
  const [title,    setTitle]    = useState('');
  const [body,     setBody]     = useState('');
  const [audience, setAudience] = useState('all');

  const { data: notifications, isLoading } = useAdminNotifications();
  const sendMutation = useAdminSendNotification();

  const handleSend = () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert('Missing Fields', 'Please enter a title and message.');
      return;
    }
    sendMutation.mutate({ title, body, targetAudience: audience }, {
      onSuccess: () => {
        setShowCompose(false);
        setTitle('');
        setBody('');
        setAudience('all');
      },
      onError: (e) => Alert.alert('Error', e instanceof Error ? e.message : 'Failed to send'),
    });
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <ArrowLeft size={24} color="#0F172A" strokeWidth={2} />
        </Pressable>
        <Text variant="h4" weight="bold" style={s.headerTitle}>Notification Center</Text>
      </View>

      <View style={s.composeRow}>
        <Pressable onPress={() => setShowCompose(true)} style={s.composeBtn}>
          <Bell size={18} color="#fff" strokeWidth={2} />
          <Text variant="label" weight="semiBold" style={s.composeBtnText}>Send Notification</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={s.centerWrap}><Text variant="body" style={s.mutedText}>Loading...</Text></View>
      ) : notifications && notifications.length > 0 ? (
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          <Text variant="label" weight="semiBold" style={s.listTitle}>Sent Notifications</Text>
          {notifications.map((notif) => (
            <Card key={notif.id} style={s.notifCard}>
              <Text variant="label" weight="semiBold" style={s.darkText}>{notif.title}</Text>
              <Text variant="caption" style={[s.mutedText, { marginTop: 4 }]}>{notif.body}</Text>
              <View style={s.metaRow}>
                <Badge variant="primary">{notif.target_audience.replace('_', ' ')}</Badge>
                <Text variant="caption" style={s.mutedText}>
                  {new Date(notif.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </Card>
          ))}
        </ScrollView>
      ) : (
        <View style={s.centerWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" style={[s.darkText, { marginTop: 12 }]}>No notifications sent</Text>
        </View>
      )}

      <Modal visible={showCompose} animationType="slide" transparent onRequestClose={() => setShowCompose(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalContent}>
            <Text variant="h4" weight="bold" style={s.darkText}>Send Platform Notification</Text>
            <View style={{ height: 16 }} />

            <Text variant="label" weight="medium" style={s.fieldLabel}>Target Audience</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.audienceRow}>
              {audiences.map((a) => (
                <Pressable
                  key={a.id}
                  onPress={() => setAudience(a.id)}
                  style={[s.audienceChip, audience === a.id && s.audienceChipActive]}
                >
                  <Text variant="caption" weight="medium" style={audience === a.id ? s.audienceChipTextActive : s.mutedText}>
                    {a.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={{ height: 16 }} />
            <Text variant="label" weight="medium" style={s.fieldLabel}>Title</Text>
            <View style={s.inputWrap}>
              <TextInput
                style={s.input}
                placeholder="Notification title..."
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={{ height: 12 }} />
            <Text variant="label" weight="medium" style={s.fieldLabel}>Message</Text>
            <View style={s.textAreaWrap}>
              <TextInput
                style={s.textArea}
                placeholder="Notification message..."
                placeholderTextColor="#94A3B8"
                value={body}
                onChangeText={setBody}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={{ height: 20 }} />
            <View style={s.modalActions}>
              <Pressable onPress={() => setShowCompose(false)} style={s.cancelBtn}>
                <Text variant="label" weight="medium" style={s.mutedText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSend}
                style={[s.sendBtn, (!title.trim() || !body.trim() || sendMutation.isPending) && s.sendBtnDisabled]}
                disabled={!title.trim() || !body.trim() || sendMutation.isPending}
              >
                <Send size={16} color="#fff" strokeWidth={2} />
                <Text variant="label" weight="semiBold" style={s.sendBtnText}>
                  {sendMutation.isPending ? 'Sending...' : 'Send'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#F8FAFC' },
  header:       { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 10 },
  headerTitle:  { color: '#0F172A' },
  darkText:     { color: '#0F172A' },
  mutedText:    { color: '#94A3B8' },
  composeRow:   { paddingHorizontal: 20, paddingVertical: 8 },
  composeBtn:   { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  composeBtnText: { color: '#fff' },
  centerWrap:   { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  scroll:       { paddingHorizontal: 20, paddingBottom: 32 },
  listTitle:    { color: '#0F172A', marginBottom: 12 },
  notifCard:    { marginBottom: 12 },
  metaRow:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  fieldLabel:   { color: '#374151', marginBottom: 8 },
  audienceRow:  { gap: 8, paddingBottom: 4 },
  audienceChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9' },
  audienceChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#2563EB' },
  audienceChipTextActive: { color: '#2563EB' },
  inputWrap:    { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  input:        { padding: 14, fontSize: 16, color: '#0F172A' },
  textAreaWrap: { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  textArea:     { padding: 14, fontSize: 16, color: '#0F172A', minHeight: 100 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn:    { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  sendBtn:      { flex: 1, flexDirection: 'row', gap: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { opacity: 0.5 },
  sendBtnText:  { color: '#fff' },
});
