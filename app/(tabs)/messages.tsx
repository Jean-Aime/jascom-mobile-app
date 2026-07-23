import { View, ScrollView, StyleSheet, Pressable, Alert, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Header } from '@/src/components/layout/Header';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { OnlineStatus } from '@/src/components/ui/OnlineStatus';
import { MessageCircle, Search, UserPlus, MoreVertical, Trash2, Flag, X } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useConversations, useDeleteConversation } from '@/src/hooks/useSmartPlatform';
import { GuestSignInModal } from '@/src/components/feedback/GuestSignInModal';
import { useState } from 'react';

export default function MessagesScreen() {
  const isGuest = useAuthStore((s) => s.isGuest);
  const exitGuest = useAuthStore((s) => s.exitGuest);
  const user = useAuthStore((s) => s.user);
  const [showGuestModal, setShowGuestModal] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: conversations, isLoading } = useConversations();
  const deleteConversation = useDeleteConversation();

  if (isGuest) {
    return (
      <View className="flex-1 bg-neutral-50">
        <Header title="Messages" subtitle="Your conversations" showActions={false} />
        <View className="flex-1 items-center justify-center px-5">
          <View style={styles.guestIcon}><MessageCircle size={48} color="#2563EB" strokeWidth={1.5} /></View>
          <Text variant="h4" weight="bold" className="text-neutral-900 mt-4">Sign in to message</Text>
          <Text variant="body" className="text-neutral-500 text-center mt-2">Chat with employers, professionals, and customers after signing in.</Text>
          <View className="mt-6 w-full">
            <Button variant="primary" size="lg" className="w-full" onPress={() => { exitGuest(); router.replace('/sign-in'); }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <UserPlus size={18} color="#fff" strokeWidth={2} />
                <Text variant="label" weight="semiBold" className="text-white ml-2">Sign In</Text>
              </View>
            </Button>
            <Button variant="outline" size="lg" className="w-full mt-3" onPress={() => { exitGuest(); router.replace('/sign-up'); }}>
              <Text variant="label" weight="medium" className="text-primary-600">Create Account</Text>
            </Button>
          </View>
        </View>
        <GuestSignInModal visible={showGuestModal} onClose={() => setShowGuestModal(false)} title="Sign in to Message" />
      </View>
    );
  }

  const handleDelete = (convId: string) => {
    Alert.alert('Delete Conversation', 'This will permanently delete the conversation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteConversation.mutate(convId) },
    ]);
    setMenuId(null);
  };

  return (
    <View className="flex-1 bg-neutral-50">
      <Header title="Messages" subtitle="Your conversations" showActions />

      {isLoading ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20 }}><ListSkeleton count={4} /></ScrollView>
      ) : conversations && conversations.length > 0 ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          <View style={styles.searchWrap}>
            <Search size={18} color="#94A3B8" strokeWidth={2} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search messages..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}><X size={18} color="#94A3B8" strokeWidth={2} /></Pressable>
            ) : null}
          </View>

          {conversations.filter((conv) => {
            if (!searchQuery) return true;
            const other = conv.other_participant;
            return (other?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
                   (conv.last_message?.body?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
          }).map((conv) => {
            const other = conv.other_participant;
            const lastMsg = conv.last_message;
            const isA = conv.participant_a_id === user?.id;
            const unread = isA ? conv.unread_count_a > 0 : conv.unread_count_b > 0;

            return (
              <View key={conv.id} style={styles.convWrapper}>
                <Pressable onPress={() => router.push(`/chat/${conv.id}`)} style={styles.convRow}>
                  <View style={{ position: 'relative' }}>
                    <Avatar name={other?.full_name ?? 'User'} uri={other?.avatar_url} size={52} />
                    {conv.other_presence?.is_online ? <View style={styles.onlineDot} /> : null}
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.convHeader}>
                      <Text variant="label" weight={unread ? 'semiBold' : 'medium'} className={unread ? 'text-neutral-900' : 'text-neutral-700'} numberOfLines={1}>
                        {other?.full_name ?? 'Unknown'}
                      </Text>
                      <Text variant="caption" className="text-neutral-400">
                        {conv.last_message_at ? new Date(conv.last_message_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}
                      </Text>
                    </View>
                    <View style={styles.convFooter}>
                      <Text variant="body" className={unread ? 'text-neutral-700' : 'text-neutral-400'} numberOfLines={1} style={{ flex: 1 }}>
                        {lastMsg?.body ?? 'No messages yet'}
                      </Text>
                      {unread ? <Badge variant="primary">{isA ? conv.unread_count_a : conv.unread_count_b}</Badge> : null}
                    </View>
                    <OnlineStatus presence={conv.other_presence} />
                  </View>
                </Pressable>
                <Pressable onPress={() => setMenuId(menuId === conv.id ? null : conv.id)} style={styles.menuBtn} hitSlop={8}>
                  <MoreVertical size={18} color="#94A3B8" strokeWidth={2} />
                </Pressable>
                {menuId === conv.id ? (
                  <View style={styles.menuDropdown}>
                    <Pressable onPress={() => handleDelete(conv.id)} style={styles.menuItem}>
                      <Trash2 size={14} color="#EF4444" strokeWidth={2} />
                      <Text variant="caption" className="text-danger-500 ml-2">Delete</Text>
                    </Pressable>
                    <Pressable onPress={() => { router.push(`/chat/${conv.id}`); setMenuId(null); }} style={[styles.menuItem, { borderBottomWidth: 0 }]}>
                      <Flag size={14} color="#64748B" strokeWidth={2} />
                      <Text variant="caption" className="text-neutral-600 ml-2">Open</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <EmptyState
          icon={<MessageCircle size={56} color="#2563EB" strokeWidth={1.5} />}
          title="No messages yet"
          description="Start a conversation with an employer or professional to see your chats here."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 10, gap: 8, marginBottom: 16 },
  searchInput: { flex: 1, fontSize: 16, color: '#0F172A' },
  guestIcon: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' },
  convWrapper: { position: 'relative' },
  convRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  onlineDot: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#22C55E', borderWidth: 2, borderColor: '#fff' },
  convHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  convFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  menuBtn: { position: 'absolute', top: 12, right: 0, padding: 4 },
  menuDropdown: { position: 'absolute', top: 36, right: 0, backgroundColor: '#fff', borderRadius: 12, padding: 8, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8, elevation: 5, zIndex: 100, minWidth: 120 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
});
