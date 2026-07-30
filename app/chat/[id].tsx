import { useState, useRef, useEffect, useCallback } from 'react';
import { View, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform, StyleSheet, Alert, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Send, Paperclip, Phone, Video, CheckCheck, Flag, MoreVertical, Trash2 } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useMessages, useSendMessage, useMarkMessagesRead, usePresence, useDeleteConversation } from '@/src/hooks/useSmartPlatform';
import { useConversations } from '@/src/hooks/useSmartPlatform';
import { OnlineStatus } from '@/src/components/ui/OnlineStatus';
import { ReportModal } from '@/src/components/feedback/ReportModal';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const [inputText, setInputText] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const { data: conversations } = useConversations();
  const conversation = conversations?.find((c) => c.id === id);
  const otherParticipant = conversation?.other_participant;
  const { data: messages } = useMessages(id);
  const { data: presence } = usePresence(otherParticipant?.id);
  const sendMessage = useSendMessage();
  const markRead = useMarkMessagesRead();
  const deleteConversation = useDeleteConversation();

  const isA = conversation ? conversation.participant_a_id === user?.id : false;

  useEffect(() => {
    if (id && conversation && (conversation.unread_count_a > 0 || conversation.unread_count_b > 0)) {
      markRead.mutate({ conversationId: id, isA });
    }
  }, [id, conversation, isA, markRead]);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages?.length]);

  const handleSend = useCallback(() => {
    if (!inputText.trim() || !id) return;
    if (isGuest) {
      setShowGuestModal(true);
      return;
    }
    sendMessage.mutate({ conversationId: id, body: inputText.trim() });
    setInputText('');
  }, [inputText, id, sendMessage, isGuest]);

  const handleDelete = () => {
    Alert.alert('Delete Conversation', 'This will permanently delete the conversation and all messages.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        deleteConversation.mutate(id, { onSuccess: () => router.back() });
      }},
    ]);
    setShowMenu(false);
  };

  if (isGuest) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <View style={styles.guestWrap}>
          <Text style={styles.guestTitle}>Sign in to chat</Text>
          <Text style={styles.guestSub}>Messaging requires an account. Sign in to start chatting.</Text>
          <Pressable onPress={() => { exitGuest(); router.replace('/sign-in'); }} style={styles.signInBtn}>
            <Text style={styles.signInBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!conversation || !otherParticipant) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        </View>
        <View style={styles.errorWrap}>
          <Text style={styles.errorTitle}>Conversation not found</Text>
          <Text style={styles.errorSub}>This conversation may have been deleted.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const displayName = otherParticipant?.full_name ?? 'User';
  const avatarUri = otherParticipant?.avatar_url;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}><ArrowLeft size={24} color="#0F172A" strokeWidth={2} /></Pressable>
        <Avatar name={displayName} uri={avatarUri} size={40} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.headerName}>{displayName}</Text>
          <OnlineStatus presence={presence ?? null} />
        </View>
        <Pressable hitSlop={8} onPress={() => { if (otherParticipant?.phone) { Linking.openURL(`tel:${otherParticipant.phone}`).catch(() => {}); } }}><Phone size={20} color="#475569" strokeWidth={2} /></Pressable>
        <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => { if (otherParticipant?.phone) { Linking.openURL(`tel:${otherParticipant.phone}`).catch(() => {}); } }}><Video size={20} color="#475569" strokeWidth={2} /></Pressable>
        <Pressable hitSlop={8} style={{ marginLeft: 16 }} onPress={() => setShowMenu(!showMenu)}>
          <MoreVertical size={20} color="#475569" strokeWidth={2} />
        </Pressable>
      </View>

      {/* Menu dropdown */}
      {showMenu ? (
        <View style={styles.menuDropdown}>
          <Pressable onPress={() => { setShowReport(true); setShowMenu(false); }} style={styles.menuItem}>
            <Flag size={16} color="#EF4444" strokeWidth={2} />
            <Text style={styles.menuItemText}>Report User</Text>
          </Pressable>
          <Pressable onPress={handleDelete} style={[styles.menuItem, { borderBottomWidth: 0 }]}>
            <Trash2 size={16} color="#EF4444" strokeWidth={2} />
            <Text style={styles.menuItemText}>Delete Conversation</Text>
          </Pressable>
        </View>
      ) : null}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView ref={scrollViewRef} contentContainerStyle={{ padding: 20, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
          {(messages ?? []).length === 0 ? (
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>No messages yet. Say hello!</Text>
            </View>
          ) : null}
          {(messages ?? []).map((msg) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <View key={msg.id} style={[styles.msgBubble, isMe ? styles.msgMe : styles.msgThem]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
                  <Text style={isMe ? styles.msgTextMe : styles.msgTextThem}>{msg.body}</Text>
                </View>
                <View style={[styles.msgMeta, isMe && { alignSelf: 'flex-end' }]}>
                  <Text style={styles.msgTime}>
                    {new Date(msg.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                  {isMe ? (
                    <CheckCheck size={14} color={msg.is_read ? '#2563EB' : '#94A3B8'} strokeWidth={2} style={{ marginLeft: 4 }} />
                  ) : null}
                </View>
              </View>
            );
          })}
        </ScrollView>

        <View style={styles.inputBar}>
          <Pressable hitSlop={8} onPress={() => {}}><Paperclip size={22} color="#94A3B8" strokeWidth={2} /></Pressable>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <Pressable style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]} hitSlop={8} onPress={handleSend} disabled={!inputText.trim()}>
            <Send size={20} color="#fff" strokeWidth={2} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <ReportModal
        visible={showReport}
        onClose={() => setShowReport(false)}
        targetType="user"
        reportedId={otherParticipant?.id}
        targetLabel="User"
      />

      <GuestSignInModal
        visible={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        title="Sign in to Send Messages"
        message="Create an account to chat with employers, professionals, and service providers."
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', backgroundColor: '#fff' },
  menuDropdown: { position: 'absolute', top: 56, right: 20, backgroundColor: '#fff', borderRadius: 12, padding: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 100, minWidth: 180 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  msgBubble: { marginBottom: 12, maxWidth: '80%' },
  msgMe: { alignSelf: 'flex-end' },
  msgThem: { alignSelf: 'flex-start' },
  bubble: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 18 },
  bubbleMe: { backgroundColor: '#2563EB', borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: '#fff', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#E2E8F0' },
  msgMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  inputBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E2E8F0', gap: 10 },
  textInput: { flex: 1, minHeight: 40, maxHeight: 100, borderRadius: 20, backgroundColor: '#F1F5F9', paddingHorizontal: 16, paddingVertical: 10, fontSize: 16, color: '#0F172A' },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: '#CBD5E1' },
  errorWrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  errorTitle:   { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  errorSub:     { fontSize: 14, color: '#64748B', marginTop: 8, textAlign: 'center' },
  guestWrap:    { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  guestTitle:   { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  guestSub:     { fontSize: 14, color: '#64748B', textAlign: 'center', marginTop: 8 },
  signInBtn:    { marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: '#2563EB' },
  signInBtnText:{ fontSize: 14, fontWeight: '700', color: '#fff' },
  headerName:   { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  menuItemText: { fontSize: 13, fontWeight: '600', color: '#EF4444', marginLeft: 12 },
  emptyChat:    { paddingVertical: 60 },
  emptyChatText:{ fontSize: 14, color: '#94A3B8', textAlign: 'center' },
  msgTextMe:    { fontSize: 15, color: '#fff', lineHeight: 22 },
  msgTextThem:  { fontSize: 15, color: '#0F172A', lineHeight: 22 },
  msgTime:      { fontSize: 11, color: '#CBD5E1' },
});
