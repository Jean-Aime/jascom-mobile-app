import { useState, useCallback } from 'react';
import {
  View, ScrollView, StyleSheet, Pressable, Alert,
  TextInput, RefreshControl, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/src/components/ui/Text';
import { Avatar } from '@/src/components/ui/Avatar';
import { EmptyState } from '@/src/components/feedback/EmptyState';
import { ListSkeleton } from '@/src/components/feedback/Skeletons';
import { GuestWall } from '@/src/components/feedback/GuestWall';
import { GuestBanner } from '@/src/components/feedback/GuestBanner';
import { OnlineStatus } from '@/src/components/ui/OnlineStatus';
import {
  MessageCircle, Search, MoreVertical, Trash2, Flag, X,
} from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { useConversations, useDeleteConversation } from '@/src/hooks/useSmartPlatform';
import { rw, rh, rf } from '@/src/utils/responsive';

export default function MessagesScreen() {
  const insets  = useSafeAreaInsets();
  const isGuest = useAuthStore((s) => s.isGuest);
  const user    = useAuthStore((s) => s.user);

  const [menuId,      setMenuId]      = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing,  setRefreshing]  = useState(false);

  const { data: conversations, isLoading, refetch } = useConversations();
  const deleteConversation = useDeleteConversation();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const totalUnread = (conversations ?? []).reduce((sum, conv) => {
    const isA = conv.participant_a_id === user?.id;
    return sum + (isA ? conv.unread_count_a : conv.unread_count_b);
  }, 0);

  const filtered = (conversations ?? []).filter((conv) => {
    if (!searchQuery) return true;
    const other = conv.other_participant;
    return (
      (other?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
      (conv.last_message?.body?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
    );
  });

  const handleDelete = (convId: string) => {
    Alert.alert('Delete Conversation', 'This will permanently delete the conversation.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteConversation.mutate(convId) },
    ]);
    setMenuId(null);
  };

  if (isGuest) {
    return (
      <View style={s.root}>
        {/* header */}
        <LinearGradient
          colors={['#0F172A', '#1E3A8A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[s.header, { paddingTop: insets.top + rh(12) }]}
        >
          <View style={s.headerTop}>
            <View>
              <Text style={s.headerTitle}>Messages</Text>
              <Text style={s.headerSub}>Your conversations</Text>
            </View>
          </View>
        </LinearGradient>
        <GuestBanner />
        <GuestWall
          icon={MessageCircle}
          title="Chat with anyone, instantly"
          description="Message employers, professionals, and customers. All your conversations in one place — never miss an opportunity."
          signInLabel="Sign In to Message"
          features={[
            'Chat with employers and professionals',
            'Receive booking and job notifications',
            'Share files and attachments',
            'See online status in real time',
            'Never miss an opportunity',
          ]}
        />
      </View>
    );
  }

  return (
    <View style={s.root}>
      {/* ── GRADIENT HEADER ── */}
      <LinearGradient
        colors={['#0F172A', '#1E3A8A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[s.header, { paddingTop: insets.top + rh(12) }]}
      >
        <View style={s.headerTop}>
          <View>
            <View style={s.titleRow}>
              <Text style={s.headerTitle}>Messages</Text>
              {totalUnread > 0 ? (
                <View style={s.unreadPill}>
                  <Text style={s.unreadText}>{totalUnread}</Text>
                </View>
              ) : null}
            </View>
            <Text style={s.headerSub}>Your conversations</Text>
          </View>
        </View>

        {/* Frosted search */}
        <View style={s.searchWrap}>
          <Search size={rw(16)} color="rgba(255,255,255,0.5)" strokeWidth={2} />
          <TextInput
            style={s.searchInput}
            placeholder="Search messages…"
            placeholderTextColor="rgba(255,255,255,0.4)"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            accessibilityLabel="Search messages"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityLabel="Clear search">
              <X size={rw(16)} color="rgba(255,255,255,0.5)" strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>

      {/* ── CONTENT ── */}
      {isLoading ? (
        <ScrollView contentContainerStyle={s.skeletonPad}>
          <ListSkeleton count={4} />
        </ScrollView>
      ) : conversations && conversations.length > 0 ? (
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + rh(24) }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#2563EB"
              colors={['#2563EB']}
            />
          }
        >
          {filtered.map((conv) => {
            const other      = conv.other_participant;
            const lastMsg    = conv.last_message;
            const isA        = conv.participant_a_id === user?.id;
            const unread     = isA ? conv.unread_count_a > 0 : conv.unread_count_b > 0;
            const unreadCount = isA ? conv.unread_count_a : conv.unread_count_b;

            return (
              <View key={conv.id} style={s.convWrapper}>
                <Pressable
                  onPress={() => router.push(`/chat/${conv.id}`)}
                  style={s.convCard}
                  accessibilityRole="button"
                  accessibilityLabel={`Open conversation with ${other?.full_name ?? 'User'}`}
                >
                  {/* left accent bar — blue if unread, slate if read */}
                  <View style={[s.accentBar, { backgroundColor: unread ? '#2563EB' : '#E2E8F0' }]} />

                  <View style={s.convInner}>
                    {/* Avatar + online dot */}
                    <View style={s.avatarWrap}>
                      <Avatar name={other?.full_name ?? 'User'} uri={other?.avatar_url} size={rw(48)} />
                      {conv.other_presence?.is_online ? <View style={s.onlineDot} /> : null}
                    </View>

                    {/* Text content */}
                    <View style={s.convContent}>
                      <View style={s.convHeaderRow}>
                        <Text style={[s.convName, unread && s.convNameUnread]} numberOfLines={1}>
                          {other?.full_name ?? 'Unknown'}
                        </Text>
                        <Text style={s.convTime}>
                          {conv.last_message_at
                            ? new Date(conv.last_message_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                            : ''}
                        </Text>
                      </View>
                      <View style={s.convFooterRow}>
                        <Text style={[s.convPreview, unread && s.convPreviewUnread]} numberOfLines={1}>
                          {lastMsg?.body ?? 'No messages yet'}
                        </Text>
                        {unread ? (
                          <View style={s.unreadBadge}>
                            <Text style={s.unreadBadgeText}>{unreadCount}</Text>
                          </View>
                        ) : null}
                      </View>
                      <OnlineStatus presence={conv.other_presence} />
                    </View>

                    {/* Menu button */}
                    <Pressable
                      onPress={() => setMenuId(menuId === conv.id ? null : conv.id)}
                      style={s.menuBtn}
                      hitSlop={8}
                      accessibilityLabel="Conversation options"
                    >
                      <MoreVertical size={rw(17)} color="#94A3B8" strokeWidth={2} />
                    </Pressable>
                  </View>
                </Pressable>

                {/* Dropdown menu */}
                {menuId === conv.id ? (
                  <View style={s.menuDropdown}>
                    <Pressable onPress={() => handleDelete(conv.id)} style={s.menuItem}>
                      <Trash2 size={rw(14)} color="#EF4444" strokeWidth={2} />
                      <Text style={s.menuItemDanger}>Delete</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => { router.push(`/chat/${conv.id}`); setMenuId(null); }}
                      style={[s.menuItem, s.menuItemLast]}
                    >
                      <Flag size={rw(14)} color="#64748B" strokeWidth={2} />
                      <Text style={s.menuItemNeutral}>Open</Text>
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

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },

  // ── Header
  header: {
    paddingHorizontal: rw(20),
    paddingBottom: rh(16),
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: rh(14),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(22),
    fontWeight: '700',
    color: '#fff',
  },
  headerSub: {
    fontSize: rf(13),
    color: 'rgba(255,255,255,0.6)',
    marginTop: rh(2),
  },
  unreadPill: {
    backgroundColor: '#EF4444',
    borderRadius: rw(10),
    paddingHorizontal: rw(7),
    paddingVertical: rh(2),
    marginLeft: rw(8),
    alignSelf: 'center',
  },
  unreadText: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#fff',
  },

  // Frosted search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: rw(12),
    paddingHorizontal: rw(12),
    paddingVertical: rh(9),
  },
  searchInput: {
    flex: 1,
    fontSize: rf(14),
    color: '#fff',
    padding: 0,
    margin: 0,
    marginLeft: rw(8),
  },

  // ── List
  skeletonPad: { paddingHorizontal: rw(20), paddingTop: rh(16) },
  scroll:      { paddingHorizontal: rw(16), paddingTop: rh(12) },

  // ── Conversation card
  convWrapper: {
    position: 'relative',
    marginBottom: rh(10),
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#fff',
    borderRadius: rw(14),
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...Platform.select({
      ios:     { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web:     { boxShadow: '0 2px 8px rgba(15,23,42,0.06)' },
    }),
  },
  accentBar: {
    width: rw(4),
  },
  convInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rw(12),
    paddingVertical: rh(12),
  },
  avatarWrap: { position: 'relative' },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: rw(11),
    height: rw(11),
    borderRadius: rw(6),
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#fff',
  },
  convContent: {
    flex: 1,
    marginLeft: rw(10),
  },
  convHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  convName: {
    fontSize: rf(14),
    fontWeight: '500',
    color: '#334155',
    flex: 1,
    marginRight: rw(8),
  },
  convNameUnread: {
    fontWeight: '700',
    color: '#0F172A',
  },
  convTime: {
    fontSize: rf(11),
    color: '#94A3B8',
  },
  convFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: rh(3),
  },
  convPreview: {
    fontSize: rf(12),
    color: '#94A3B8',
    flex: 1,
    marginRight: rw(6),
  },
  convPreviewUnread: {
    color: '#475569',
    fontWeight: '500',
  },
  unreadBadge: {
    backgroundColor: '#2563EB',
    borderRadius: rw(10),
    minWidth: rw(20),
    paddingHorizontal: rw(6),
    paddingVertical: rh(2),
    alignItems: 'center',
  },
  unreadBadgeText: {
    fontSize: rf(10),
    fontWeight: '700',
    color: '#fff',
  },
  menuBtn: {
    padding: rw(4),
    marginLeft: rw(4),
  },

  // ── Dropdown
  menuDropdown: {
    position: 'absolute',
    top: rh(44),
    right: rw(8),
    backgroundColor: '#fff',
    borderRadius: rw(12),
    padding: rw(8),
    zIndex: 100,
    minWidth: rw(120),
    ...Platform.select({
      ios:     { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 6 },
      web:     { boxShadow: '0 3px 10px rgba(0,0,0,0.12)' },
    }),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rh(8),
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuItemLast:    { borderBottomWidth: 0 },
  menuItemDanger:  { fontSize: rf(13), fontWeight: '600', color: '#EF4444', marginLeft: rw(8) },
  menuItemNeutral: { fontSize: rf(13), fontWeight: '600', color: '#64748B', marginLeft: rw(8) },
});
