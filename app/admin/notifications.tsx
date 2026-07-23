import { useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Alert, TextInput, Modal } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, Send, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react-native';
import { useAdminNotifications, useAdminSendNotification } from '@/src/hooks/useAdmin';

const audiences = [
  { id: 'all', label: 'Everyone' },
  { id: 'employers', label: 'Employers' },
  { id: 'job_seekers', label: 'Job Seekers' },
  { id: 'customers', label: 'Customers' },
  { id: 'professionals', label: 'Professionals' },
];

export default function AdminNotificationsScreen() {
  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState('all');

  const { data: notifications, isLoading } = useAdminNotifications();
  const sendMutation = useAdminSendNotification();

  const handleSend = () => {
    if (!title.trim() || !body.trim()) return;
    sendMutation.mutate({ title, body, targetAudience: audience }, {
      onSuccess: () => {
        setShowCompose(false);
        setTitle('');
        setBody('');
        setAudience('all');
      },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Text variant="h4" weight="bold" className="text-neutral-900 ml-3">Notification Center</Text>
      </View>

      <View style={styles.composeRow}>
        <Pressable onPress={() => setShowCompose(true)} style={styles.composeBtn}>
          <Bell size={18} color="#fff" strokeWidth={2} />
          <Text variant="label" weight="semiBold" className="text-white ml-2">Send Notification</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}><Text variant="body" className="text-neutral-400">Loading...</Text></View>
      ) : notifications && notifications.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          <Text variant="label" weight="semiBold" className="text-neutral-900 mb-3">Sent Notifications</Text>
          {notifications.map((notif) => (
            <Card key={notif.id} className="mb-3">
              <Text variant="label" weight="semiBold" className="text-neutral-900">{notif.title}</Text>
              <Text variant="caption" className="text-neutral-500 mt-1">{notif.body}</Text>
              <View style={styles.metaRow}>
                <Badge variant="primary">{notif.target_audience.replace('_', ' ')}</Badge>
                <Text variant="caption" className="text-neutral-400">{new Date(notif.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
              </View>
            </Card>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.emptyWrap}>
          <AlertCircle size={48} color="#94A3B8" strokeWidth={1.5} />
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-3">No notifications sent</Text>
        </View>
      )}

      <Modal visible={showCompose} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text variant="h4" weight="bold" className="text-neutral-900">Send Platform Notification</Text>
            <View style={{ height: 16 }} />
            <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Target Audience</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {audiences.map((a) => (
                <Pressable key={a.id} onPress={() => setAudience(a.id)} style={[styles.audienceChip, audience === a.id && styles.audienceChipActive]}>
                  <Text variant="caption" weight="medium" className={audience === a.id ? 'text-primary-600' : 'text-neutral-500'}>{a.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ height: 16 }} />
            <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Title</Text>
            <View style={styles.inputWrap}><TextInput style={styles.input} placeholder="Notification title..." placeholderTextColor="#94A3B8" value={title} onChangeText={setTitle} /></View>
            <View style={{ height: 12 }} />
            <Text variant="label" weight="medium" className="text-neutral-700 mb-2">Message</Text>
            <View style={styles.textAreaWrap}><TextInput style={styles.textArea} placeholder="Notification message..." placeholderTextColor="#94A3B8" value={body} onChangeText={setBody} multiline numberOfLines={4} textAlignVertical="top" /></View>
            <View style={{ height: 20 }} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowCompose(false)} style={styles.cancelBtn}><Text variant="label" weight="medium" className="text-neutral-600">Cancel</Text></Pressable>
              <Pressable onPress={handleSend} style={styles.sendBtn} disabled={!title.trim() || !body.trim() || sendMutation.isPending}>
                <Send size={16} color="#fff" strokeWidth={2} />
                <Text variant="label" weight="semiBold" className="text-white ml-2">{sendMutation.isPending ? 'Sending...' : 'Send'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  composeRow: { paddingHorizontal: 20, paddingVertical: 8 },
  composeBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  audienceChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F1F5F9' },
  audienceChipActive: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#2563EB' },
  inputWrap: { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  input: { padding: 14, fontSize: 16, color: '#0F172A' },
  textAreaWrap: { borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
  textArea: { padding: 14, fontSize: 16, color: '#0F172A', minHeight: 100 },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
  sendBtn: { flex: 1, flexDirection: 'row', paddingVertical: 14, borderRadius: 12, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
});
