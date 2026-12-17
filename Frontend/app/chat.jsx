import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Send } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { io } from 'socket.io-client';
import { apiRequest, getApiBaseUrl, readToken } from '../src/api';
import { useSession } from '../src/context/SessionContext';
import { useAppTheme } from '../src/context/ThemeContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, createThemedStyles } from '../src/theme';

export default function ChatScreen() {
  useAppTheme();
  const { t } = useLanguage();
  const { personId, personName } = useLocalSearchParams();
  const { user } = useSession();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const scrollRef = useRef(null);
  const targetId = String(personId || '');

  useEffect(() => {
    let active = true;
    async function connectSocket() {
      const token = await readToken();
      if (!targetId) {
        setError(t('Choose a connected person to start chatting.'));
        setLoading(false);
        return;
      }
      if (!token || !active) return;
      const socket = io(getApiBaseUrl(), {
        auth: { token },
        transports: ['polling', 'websocket'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
      });
      socketRef.current = socket;
      socket.on('connect_error', (connectError) => {
        setConnected(false);
        setLoading(false);
        apiRequest(`/chat/${encodeURIComponent(targetId)}/messages`)
          .then((result) => setMessages(result.messages || []))
          .catch((requestError) => setError(t(requestError.message)));
      });
      socket.on('disconnect', () => setConnected(false));
      socket.on('chat:message', (message) => {
        const matches = String(message.from) === targetId || String(message.to) === targetId;
        if (!matches) return;
        setMessages((current) => current.some((item) => String(item.id) === String(message.id))
          ? current
          : [...current, message].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));
      });
      socket.on('connect', () => {
        setConnected(true);
        setError('');
        socket.emit('chat:history', { to: targetId }, (result) => {
          if (!active) return;
          if (result?.ok) setMessages(result.messages || []);
          else setError(t(result?.message || 'Unable to load chat history.'));
          setLoading(false);
        });
      });
    }
    connectSocket();
    return () => {
      active = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [targetId, t]);

  useEffect(() => {
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    return () => clearTimeout(timer);
  }, [messages]);

  async function sendMessage() {
    const value = text.trim();
    if (!value || !targetId) return;
    setText('');
    setError('');
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit('chat:send', { to: targetId, text: value }, (result) => {
        if (!result?.ok) setError(t(result?.message || 'Could not send message.'));
      });
      return;
    }
    try {
      const result = await apiRequest(`/chat/${encodeURIComponent(targetId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: value }),
      });
      setMessages((current) => [...current, result.message]);
      setError('');
    } catch (requestError) {
      setError(t(requestError.message));
      setText(value);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityLabel={t('Back')}><ArrowLeft size={19} color={colors.ink} /></Pressable>
        <View style={styles.heading}>
          <Text style={styles.title} numberOfLines={1}>{String(personName || 'Chat')}</Text>
          <Text style={[styles.status, !connected && styles.connecting]}>{t(connected ? 'Connected' : 'Connecting...')}</Text>
        </View>
      </View>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView ref={scrollRef} style={styles.messages} contentContainerStyle={styles.messagesContent} keyboardDismissMode="on-drag">
          {loading ? <Text style={styles.info}>{t('Loading messages…')}</Text> : null}
          {!loading && messages.length === 0 ? <Text style={styles.info}>{t('Start the conversation.')}</Text> : null}
          {messages.map((message) => {
            const mine = String(message.from) === String(user.id);
            return <View key={String(message.id)} style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
              <Text style={[styles.messageText, mine && styles.mineText]}>{message.text}</Text>
              <Text style={[styles.time, mine && styles.mineTime]}>{new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
            </View>;
          })}
          {error ? <Text style={styles.error}>{t(error)}</Text> : null}
        </ScrollView>
        <View style={styles.composer}>
          <TextInput value={text} onChangeText={setText} placeholder={t('Type a message')} placeholderTextColor={colors.muted} style={styles.input} multiline maxLength={2000} />
          <Pressable style={[styles.send, !text.trim() && styles.sendDisabled]} onPress={sendMessage} disabled={!text.trim()} accessibilityLabel={t('Send message')}><Send size={18} color={colors.paper} /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = createThemedStyles(() => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 },
  header: { height: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: colors.paper, borderBottomWidth: 1, borderBottomColor: colors.line },
  back: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1 }, title: { color: colors.ink, fontSize: 16, fontWeight: '800' }, status: { color: colors.forest, fontSize: 10, marginTop: 2 }, connecting: { color: colors.muted },
  messages: { flex: 1 }, messagesContent: { padding: 16, paddingBottom: 24 },
  bubble: { maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, marginBottom: 8 }, mine: { alignSelf: 'flex-end', backgroundColor: colors.forest, borderBottomRightRadius: 4 }, theirs: { alignSelf: 'flex-start', backgroundColor: colors.paper, borderBottomLeftRadius: 4 },
  messageText: { color: colors.ink, fontSize: 13, lineHeight: 18 }, mineText: { color: colors.paper }, time: { color: colors.muted, fontSize: 8, marginTop: 4, textAlign: 'right' }, mineTime: { color: colors.onPrimaryMuted },
  info: { color: colors.muted, textAlign: 'center', marginTop: 35, fontSize: 12 }, error: { color: colors.error, textAlign: 'center', marginTop: 10, fontSize: 11 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line },
  input: { flex: 1, minHeight: 44, maxHeight: 110, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.canvas, paddingHorizontal: 12, paddingVertical: 10, color: colors.ink, fontSize: 13 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center' }, sendDisabled: { opacity: 0.45 },
}));
