import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, memberColor } from '../theme';
import { EmptyState, LoadingScreen } from '../components/ui';
import { sendMessage, subscribeMessages } from '../services/chatService';
import { ChatMessage } from '../types';
import { dayLabel, formatTime } from '../lib/format';

interface Row {
  key: string;
  message?: ChatMessage;
  daySeparator?: string;
}

export default function ChatScreen() {
  const { family, user, members } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!family) return;
    return subscribeMessages(
      family.id,
      setMessages,
      (e) => Alert.alert('Could not load chat', e.message)
    );
  }, [family?.id]);

  const memberIndex = useMemo(() => {
    const map = new Map<string, number>();
    members.forEach((m, i) => map.set(m.id, i));
    return map;
  }, [members]);

  // messages arrive newest-first; build rows with day separators for the
  // inverted list (separator goes AFTER the last message of that day, which
  // in inverted rendering appears above it).
  const rows = useMemo<Row[]>(() => {
    if (!messages) return [];
    const out: Row[] = [];
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      out.push({ key: msg.id, message: msg });
      const next = messages[i + 1]; // older message
      const myDay = msg.timestamp ? dayLabel(msg.timestamp) : '';
      const nextDay = next?.timestamp ? dayLabel(next.timestamp) : '';
      if (myDay && myDay !== nextDay) {
        out.push({ key: `sep-${msg.id}`, daySeparator: myDay });
      }
    }
    return out;
  }, [messages]);

  async function handleSend() {
    if (!family || !draft.trim()) return;
    const text = draft;
    setDraft('');
    setSending(true);
    try {
      await sendMessage(family.id, text);
    } catch (e) {
      setDraft(text);
      Alert.alert('Message not sent', (e as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (!family || messages === null) return <LoadingScreen />;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {rows.length === 0 ? (
        <EmptyState
          icon="💬"
          title="No messages yet"
          subtitle="Say hi to your family!"
        />
      ) : (
        <FlatList
          inverted
          data={rows}
          keyExtractor={(row) => row.key}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            if (item.daySeparator) {
              return (
                <View style={styles.sepWrap}>
                  <Text style={styles.sepText}>{item.daySeparator}</Text>
                </View>
              );
            }
            const msg = item.message!;
            const isMe = msg.senderId === user?.uid;
            const senderColor = memberColor(memberIndex.get(msg.senderId) ?? 0);
            return (
              <View style={[styles.bubbleRow, isMe && styles.bubbleRowMe]}>
                <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
                  {!isMe && (
                    <Text style={[styles.sender, { color: senderColor }]}>
                      {msg.senderName}
                    </Text>
                  )}
                  <Text style={[styles.messageText, isMe && styles.messageTextMe]}>
                    {msg.message}
                  </Text>
                  <Text style={[styles.time, isMe && styles.timeMe]}>
                    {formatTime(msg.timestamp)}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={draft}
          onChangeText={setDraft}
          placeholder="Type a message…"
          placeholderTextColor={colors.textSecondary}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!draft.trim() || sending) && { opacity: 0.5 }]}
          onPress={handleSend}
          disabled={!draft.trim() || sending}
        >
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 12 },
  sepWrap: { alignItems: 'center', marginVertical: 10 },
  sepText: {
    fontSize: 12,
    color: colors.textSecondary,
    backgroundColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  bubbleRow: { flexDirection: 'row', marginVertical: 3 },
  bubbleRowMe: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMe: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  sender: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
  messageText: { fontSize: 15, color: colors.text },
  messageTextMe: { color: '#fff' },
  time: { fontSize: 10, color: colors.textSecondary, alignSelf: 'flex-end', marginTop: 3 },
  timeMe: { color: 'rgba(255,255,255,0.75)' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  input: {
    flex: 1,
    maxHeight: 110,
    backgroundColor: colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 15,
    color: colors.text,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: { color: '#fff', fontSize: 17, marginLeft: 2 },
});
