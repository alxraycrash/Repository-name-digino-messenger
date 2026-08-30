import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  I18nManager,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { io, Socket } from 'socket.io-client';
import { api, clearToken, Dialog, getToken, Message, TOKEN_KEY, User } from './src/api';

I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

type ThemeMode = 'dark' | 'light';
type Tab = 'chats' | 'contacts' | 'profile';
type AuthStep = 'email' | 'code';
type Palette = (typeof palettes)['dark'];

const palettes = {
  dark: {
    background: '#101217',
    surface: '#1B1E25',
    surfaceSoft: '#252933',
    border: '#2D323D',
    primary: '#2578E8',
    primarySoft: '#183D73',
    text: '#F7F8FA',
    textMuted: '#99A0AF',
    online: '#41C883',
    danger: '#FF5D67',
  },
  light: {
    background: '#F4F6FA',
    surface: '#FFFFFF',
    surfaceSoft: '#EEF2F8',
    border: '#E2E6EE',
    primary: '#1769E0',
    primarySoft: '#DCEAFF',
    text: '#172033',
    textMuted: '#768095',
    online: '#20AE70',
    danger: '#E2414D',
  },
};

function Avatar({ color, size = 52, label = 'د' }: { color: string; size?: number; label?: string }) {
  return (
    <View style={[styles.avatar, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[styles.avatarText, { fontSize: Math.max(14, size * 0.34) }]}>{label.slice(0, 1)}</Text>
    </View>
  );
}

function InputField({
  palette,
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  keyboardType = 'default',
}: {
  palette: Palette;
  label: string;
  icon: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'email-address' | 'default';
}) {
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
      <View style={[styles.inputBox, { backgroundColor: palette.surfaceSoft, borderColor: palette.border }]}>
        <MaterialCommunityIcons name={icon as never} size={21} color={palette.textMuted} />
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          keyboardType={keyboardType}
          autoCapitalize="none"
          style={[styles.input, { color: palette.text }]}
        />
      </View>
    </View>
  );
}

function AuthScreen({ palette, onLogin }: { palette: Palette; onLogin: (token: string, user: User) => void }) {
  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function sendCode() {
    if (!email.trim()) return setNotice('ایمیل را وارد کن.');
    setBusy(true);
    setNotice('');
    try {
      const result = await api.requestCode(email);
      setNotice(result.devCode ? `${result.message} کد تست: ${result.devCode}` : result.message);
      setStep('code');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ارسال کد ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code.trim())) return setNotice('کد ۶ رقمی را وارد کن.');
    setBusy(true);
    setNotice('');
    try {
      const result = await api.verifyCode({ email, code, displayName, username });
      await AsyncStorage.setItem(TOKEN_KEY, result.token);
      onLogin(result.token, result.user);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'کد واردشده صحیح نیست.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={palette === palettes.dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.brandBlock}>
          <View style={[styles.logo, { backgroundColor: palette.primary }]}>
            <MaterialCommunityIcons name="message-text-outline" size={42} color="#FFFFFF" />
          </View>
          <Text style={[styles.brand, { color: palette.text }]}>دیجینو</Text>
          <Text style={[styles.tagline, { color: palette.textMuted }]}>پیام‌رسانی ساده، امن و واقعی</Text>
        </View>
        <View style={[styles.authCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {step === 'email' ? (
            <>
              <Text style={[styles.heading, { color: palette.text }]}>ورود به دیجینو</Text>
              <Text style={[styles.subheading, { color: palette.textMuted }]}>کد تأیید را به ایمیلت می‌فرستیم</Text>
              <InputField palette={palette} label="ایمیل" icon="email-outline" placeholder="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" />
              <InputField palette={palette} label="نام نمایشی برای حساب جدید" icon="account-outline" placeholder="مثلاً علی رضایی" value={displayName} onChangeText={setDisplayName} />
              <InputField palette={palette} label="آیدی عمومی اختیاری" icon="at" placeholder="مثلاً ali_75" value={username} onChangeText={setUsername} />
              <PrimaryButton palette={palette} busy={busy} title="دریافت کد ورود" onPress={sendCode} icon="arrow-back" />
            </>
          ) : (
            <>
              <Text style={[styles.heading, { color: palette.text }]}>کد تأیید</Text>
              <Text style={[styles.subheading, { color: palette.textMuted }]}>کد ارسال‌شده برای {email} را وارد کن</Text>
              <InputField palette={palette} label="کد ۶ رقمی" icon="shield-key-outline" placeholder="۱۲۳۴۵۶" value={code} onChangeText={setCode} />
              <PrimaryButton palette={palette} busy={busy} title="تأیید و ورود" onPress={verify} icon="checkmark" />
              <Pressable onPress={() => setStep('email')} style={styles.centerLink}>
                <Text style={[styles.link, { color: palette.primary }]}>تغییر ایمیل</Text>
              </Pressable>
            </>
          )}
          {!!notice && <Text style={[styles.notice, { color: notice.includes('کد تست') ? palette.online : palette.danger }]}>{notice}</Text>}
          <Text style={[styles.terms, { color: palette.textMuted }]}>ورود با کد یک‌بارمصرف انجام می‌شود و نشست حساب روی دستگاه ذخیره خواهد شد.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function PrimaryButton({ palette, busy, title, onPress, icon }: { palette: Palette; busy: boolean; title: string; onPress: () => void; icon: string }) {
  return (
    <Pressable disabled={busy} onPress={onPress} style={[styles.primaryButton, { backgroundColor: palette.primary, opacity: busy ? 0.7 : 1 }]}>
      {busy ? <ActivityIndicator color="#FFFFFF" /> : <><Text style={styles.primaryText}>{title}</Text><Ionicons name={icon as never} size={20} color="#FFFFFF" /></>}
    </Pressable>
  );
}

function ChatList({ palette, dialogs, onOpen, onCreate }: { palette: Palette; dialogs: Dialog[]; onOpen: (dialog: Dialog) => void; onCreate: () => void }) {
  return (
    <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
      <View style={[styles.hero, { backgroundColor: palette.primary }]}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroSmall}>خوش آمدی 👋</Text>
          <Text style={styles.heroTitle}>گفتگوهای واقعی دیجینو</Text>
          <Text style={styles.heroDescription}>پیام‌ها روی سرور محلی تو ذخیره و لحظه‌ای همگام می‌شوند.</Text>
        </View>
        <MaterialCommunityIcons name="cloud-check-outline" size={48} color="#DCEAFF" />
      </View>
      <View style={[styles.sectionHeader, { borderBottomColor: palette.border }]}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>گفتگوها</Text>
        <Text style={[styles.muted, { color: palette.textMuted }]}>{dialogs.length} گفتگو</Text>
      </View>
      {dialogs.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="chat-plus-outline" size={54} color={palette.primary} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>هنوز گفتگویی نداری</Text>
          <Text style={[styles.muted, { color: palette.textMuted }]}>از مخاطبین کاربر پیدا کن یا گروه و کانال بساز.</Text>
        </View>
      ) : dialogs.map((dialog) => (
        <Pressable key={dialog.id} onPress={() => onOpen(dialog)} style={[styles.dialogRow, { borderBottomColor: palette.border }]}>
          <Avatar label={dialog.title || 'د'} color={dialog.type === 'channel' ? '#41B982' : dialog.type === 'group' ? '#9D78E6' : '#3D9ACB'} />
          <View style={styles.dialogCopy}>
            <View style={styles.dialogTop}>
              <Text numberOfLines={1} style={[styles.dialogTitle, { color: palette.text }]}>{dialog.title}</Text>
              <Text style={[styles.time, { color: palette.textMuted }]}>{dialog.lastMessage ? new Date(dialog.lastMessage.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : ''}</Text>
            </View>
            <View style={styles.dialogBottom}>
              <Text numberOfLines={1} style={[styles.preview, { color: palette.textMuted }]}>{dialog.lastMessage?.body || (dialog.type === 'channel' ? 'کانال جدید' : 'گفتگو را شروع کن')}</Text>
              <Text style={[styles.typeLabel, { color: palette.primary }]}>{dialog.type === 'private' ? 'خصوصی' : dialog.type === 'group' ? 'گروه' : 'کانال'}</Text>
            </View>
          </View>
        </Pressable>
      ))}
      <Pressable onPress={onCreate} style={[styles.createButton, { backgroundColor: palette.primary }]}>
        <Ionicons name="add" size={25} color="#FFFFFF" />
        <Text style={styles.primaryText}>ساخت گروه یا کانال</Text>
      </Pressable>
    </ScrollView>
  );
}

function ContactsScreen({ palette, token, onOpen }: { palette: Palette; token: string; onOpen: (dialog: Dialog) => void }) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [busy, setBusy] = useState(false);

  async function search() {
    if (query.trim().length < 2) return setUsers([]);
    setBusy(true);
    try {
      setUsers((await api.searchUsers(token, query)).users);
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'جست‌وجو ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  async function startChat(user: User) {
    try {
      onOpen((await api.openPrivate(token, user.id)).dialog);
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'ساخت گفتگو ناموفق بود.');
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={[styles.pageTitle, { color: palette.text }]}>مخاطبین</Text>
      <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Ionicons name="search" size={20} color={palette.textMuted} />
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} placeholder="آیدی یا نام کاربر" placeholderTextColor={palette.textMuted} style={[styles.input, { color: palette.text }]} />
        <Pressable onPress={search}>{busy ? <ActivityIndicator color={palette.primary} /> : <Text style={[styles.searchAction, { color: palette.primary }]}>جست‌وجو</Text>}</Pressable>
      </View>
      {users.map((person) => (
        <Pressable key={person.id} onPress={() => startChat(person)} style={[styles.contactRow, { borderBottomColor: palette.border }]}>
          <Avatar color="#3D9ACB" label={person.displayName} size={50} />
          <View style={styles.contactCopy}>
            <Text style={[styles.contactName, { color: palette.text }]}>{person.displayName}</Text>
            <Text style={[styles.muted, { color: palette.textMuted }]}>@{person.username} · {person.email}</Text>
          </View>
          <Ionicons name="chatbubble-ellipses-outline" size={21} color={palette.primary} />
        </Pressable>
      ))}
      {query.length > 1 && !busy && users.length === 0 && <Text style={[styles.muted, { color: palette.textMuted, textAlign: 'center', marginTop: 40 }]}>کاربری پیدا نشد.</Text>}
    </ScrollView>
  );
}

function ProfileScreen({ palette, user, token, theme, setTheme, onUser, onLogout }: { palette: Palette; user: User; token: string; theme: ThemeMode; setTheme: (value: ThemeMode) => void; onUser: (user: User) => void; onLogout: () => void }) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const result = await api.updateMe(token, { displayName, username });
      onUser(result.user);
      Alert.alert('ذخیره شد', 'پروفایل به‌روزرسانی شد.');
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'ذخیره ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={[styles.pageTitle, { color: palette.text }]}>حساب من</Text>
      <View style={[styles.profileCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Avatar color={palette.primary} size={72} label={user.displayName} />
        <View style={styles.profileCopy}>
          <Text style={[styles.profileName, { color: palette.text }]}>{user.displayName}</Text>
          <Text style={[styles.muted, { color: palette.textMuted }]}>{user.email}</Text>
          <Text style={[styles.status, { color: palette.online }]}>● آنلاین · @{user.username}</Text>
        </View>
      </View>
      <InputField palette={palette} label="نام نمایشی" icon="account-outline" placeholder="نام" value={displayName} onChangeText={setDisplayName} />
      <InputField palette={palette} label="آیدی عمومی" icon="at" placeholder="username" value={username} onChangeText={setUsername} />
      <PrimaryButton palette={palette} busy={busy} title="ذخیره تغییرات" onPress={save} icon="checkmark" />
      <View style={[styles.settingRow, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={[styles.settingIcon, { backgroundColor: '#637083' }]}><Ionicons name="moon-outline" size={19} color="#FFFFFF" /></View>
        <Text style={[styles.settingTitle, { color: palette.text }]}>حالت تاریک</Text>
        <Switch value={theme === 'dark'} onValueChange={(value) => setTheme(value ? 'dark' : 'light')} trackColor={{ false: palette.border, true: palette.primary }} thumbColor="#FFFFFF" />
      </View>
      <Pressable onPress={onLogout} style={[styles.logout, { borderColor: palette.danger }]}>
        <Ionicons name="log-out-outline" size={20} color={palette.danger} />
        <Text style={[styles.logoutText, { color: palette.danger }]}>خروج از حساب</Text>
      </Pressable>
    </ScrollView>
  );
}

function CreateDialog({ visible, palette, token, onClose, onCreated }: { visible: boolean; palette: Palette; token: string; onClose: () => void; onCreated: (dialog: Dialog) => void }) {
  const [type, setType] = useState<'group' | 'channel'>('group');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!title.trim()) return Alert.alert('نام لازم است', 'نام گروه یا کانال را وارد کن.');
    setBusy(true);
    try {
      const result = await api.createDialog(token, { type, title, description });
      setTitle('');
      setDescription('');
      onCreated(result.dialog);
      onClose();
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'ساخت گفتگو ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.modal, { backgroundColor: palette.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.heading, { color: palette.text }]}>ساخت گفتگوی جدید</Text>
            <Pressable onPress={onClose}><Ionicons name="close" size={24} color={palette.textMuted} /></Pressable>
          </View>
          <View style={styles.segment}>
            {(['group', 'channel'] as const).map((item) => (
              <Pressable key={item} onPress={() => setType(item)} style={[styles.segmentItem, type === item && { backgroundColor: palette.primary }]}>
                <Text style={{ color: type === item ? '#FFFFFF' : palette.textMuted, fontWeight: '700' }}>{item === 'group' ? 'گروه' : 'کانال'}</Text>
              </Pressable>
            ))}
          </View>
          <InputField palette={palette} label="نام" icon="forum-outline" placeholder="مثلاً دوستان دیجینو" value={title} onChangeText={setTitle} />
          <InputField palette={palette} label="توضیح" icon="text-box-outline" placeholder="توضیح کوتاه" value={description} onChangeText={setDescription} />
          <PrimaryButton palette={palette} busy={busy} title="ساختن" onPress={create} icon="checkmark" />
        </View>
      </View>
    </Modal>
  );
}

function ChatDetail({ palette, token, user, dialog, socket, onBack }: { palette: Palette; token: string; user: User; dialog: Dialog; socket: Socket | null; onBack: () => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    api.messages(token, dialog.id).then((result) => setMessages(result.messages)).catch((error) => Alert.alert('خطا', error.message));
    const listener = (message: Message) => {
      if (message.dialogId === dialog.id) setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    };
    socket?.on('message:new', listener);
    return () => { socket?.off('message:new', listener); };
  }, [dialog.id, socket, token]);

  async function sendMessage() {
    const text = body.trim();
    if (!text) return;
    setBody('');
    setBusy(true);
    try {
      const result = await api.sendMessage(token, dialog.id, { body: text });
      setMessages((current) => current.some((item) => item.id === result.message.id) ? current : [...current, result.message]);
    } catch (error) {
      setBody(text);
      Alert.alert('خطا', error instanceof Error ? error.message : 'ارسال ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  async function sendFile() {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (result.canceled || !result.assets?.[0]) return;
    setBusy(true);
    try {
      const file = result.assets[0];
      const upload = await api.upload(token, { uri: file.uri, name: file.name, type: file.mimeType || 'application/octet-stream' });
      const sent = await api.sendMessage(token, dialog.id, { body: file.name, type: file.mimeType?.startsWith('image/') ? 'image' : 'file', attachmentUrl: upload.url });
      setMessages((current) => current.some((item) => item.id === sent.message.id) ? current : [...current, sent.message]);
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'ارسال فایل ناموفق بود.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={palette === palettes.dark ? 'light' : 'dark'} />
      <View style={[styles.chatHeader, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <Pressable onPress={onBack} style={styles.iconButton}><Ionicons name="arrow-forward" size={24} color={palette.text} /></Pressable>
        <Avatar color={dialog.type === 'private' ? '#3D9ACB' : '#9D78E6'} size={42} label={dialog.title} />
        <View style={styles.chatHeaderCopy}><Text style={[styles.chatHeaderTitle, { color: palette.text }]}>{dialog.title}</Text><Text style={[styles.muted, { color: palette.online }]}>{dialog.members.length} عضو</Text></View>
        <Pressable onPress={onBack} style={styles.iconButton}><Ionicons name="information-circle-outline" size={23} color={palette.text} /></Pressable>
      </View>
      <KeyboardAvoidingView style={styles.chatBody} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.messages} onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {messages.length === 0 && <View style={styles.empty}><View style={[styles.emptyIcon, { backgroundColor: palette.primarySoft }]}><MaterialCommunityIcons name="shield-check-outline" size={36} color={palette.primary} /></View><Text style={[styles.emptyTitle, { color: palette.text }]}>گفتگوی امن دیجینو</Text><Text style={[styles.muted, { color: palette.textMuted }]}>اولین پیام را بفرست.</Text></View>}
          {messages.map((message) => {
            const mine = message.senderId === user.id;
            return (
              <View key={message.id} style={[styles.bubble, mine ? styles.mine : styles.theirs, { backgroundColor: mine ? palette.primary : palette.surface, borderColor: palette.border }]}>
                <Text style={{ color: mine ? '#FFFFFF' : palette.text, fontSize: 14 }}>{message.body || 'فایل پیوست'}</Text>
                {message.attachmentUrl && <Text style={{ color: mine ? '#D8E8FF' : palette.primary, fontSize: 11, marginTop: 5 }}>📎 فایل پیوست شد</Text>}
                <Text style={{ color: mine ? '#D8E8FF' : palette.textMuted, fontSize: 10, marginTop: 4 }}>{new Date(message.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</Text>
              </View>
            );
          })}
        </ScrollView>
        <View style={[styles.composer, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
          <Pressable disabled={busy} onPress={sendFile} style={styles.iconButton}><Ionicons name="attach-outline" size={27} color={palette.primary} /></Pressable>
          <TextInput value={body} onChangeText={setBody} onSubmitEditing={sendMessage} placeholder="پیام بنویس..." placeholderTextColor={palette.textMuted} style={[styles.composerInput, { color: palette.text, backgroundColor: palette.surfaceSoft }]} />
          <Pressable disabled={busy} onPress={sendMessage} style={[styles.sendButton, { backgroundColor: palette.primary, opacity: busy ? 0.6 : 1 }]}><Ionicons name="arrow-up" size={22} color="#FFFFFF" /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function App() {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>(systemScheme === 'light' ? 'light' : 'dark');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [tab, setTab] = useState<Tab>('chats');
  const [selected, setSelected] = useState<Dialog | null>(null);
  const [createVisible, setCreateVisible] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const palette = palettes[theme];

  useEffect(() => {
    getToken().then(async (saved) => {
      if (!saved) return setLoading(false);
      try {
        const result = await api.me(saved);
        setToken(saved);
        setUser(result.user);
      } catch {
        await clearToken();
      } finally {
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!token || !user) return;
    socketRef.current?.disconnect();
    socketRef.current = io('http://10.74.186.47:3000', { auth: { token }, transports: ['websocket'] });
    return () => { socketRef.current?.disconnect(); socketRef.current = null; };
  }, [token, user]);

  async function refreshDialogs() {
    if (!token) return;
    try {
      setDialogs((await api.dialogs(token)).dialogs);
    } catch (error) {
      Alert.alert('خطا', error instanceof Error ? error.message : 'دریافت گفتگوها ناموفق بود.');
    }
  }

  useEffect(() => { if (token) refreshDialogs(); }, [token]);

  async function logout() {
    socketRef.current?.disconnect();
    await clearToken();
    setToken(null);
    setUser(null);
    setDialogs([]);
    setSelected(null);
  }

  const tabs = useMemo(() => [
    { id: 'chats' as Tab, label: 'گفتگوها', icon: 'chatbubble-ellipses-outline' },
    { id: 'contacts' as Tab, label: 'مخاطبین', icon: 'people-outline' },
    { id: 'profile' as Tab, label: 'حساب من', icon: 'person-circle-outline' },
  ], []);

  if (loading) return <SafeAreaView style={[styles.safe, styles.loading, { backgroundColor: palette.background }]}><ActivityIndicator size="large" color={palette.primary} /><Text style={[styles.muted, { color: palette.textMuted }]}>در حال بررسی نشست...</Text></SafeAreaView>;
  if (!token || !user) return <AuthScreen palette={palette} onLogin={(nextToken, nextUser) => { setToken(nextToken); setUser(nextUser); }} />;
  if (selected) return <ChatDetail palette={palette} token={token} user={user} dialog={selected} socket={socketRef.current} onBack={() => { setSelected(null); refreshDialogs(); }} />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.appHeader}>
        <View style={styles.headerIdentity}><Avatar color={palette.primary} size={43} label={user.displayName} /><View><Text style={[styles.headerSmall, { color: palette.textMuted }]}>پیام‌رسان</Text><Text style={[styles.headerTitle, { color: palette.text }]}>دیجینو</Text></View></View>
        <Pressable onPress={() => setTab('profile')}><Text style={[styles.headerUsername, { color: palette.textMuted }]}>@{user.username}</Text></Pressable>
      </View>
      <View style={styles.content}>
        {tab === 'chats' && <ChatList palette={palette} dialogs={dialogs} onOpen={setSelected} onCreate={() => setCreateVisible(true)} />}
        {tab === 'contacts' && <ContactsScreen palette={palette} token={token} onOpen={(dialog) => { setSelected(dialog); setTab('chats'); }} />}
        {tab === 'profile' && <ProfileScreen palette={palette} user={user} token={token} theme={theme} setTheme={setTheme} onUser={setUser} onLogout={logout} />}
      </View>
      <View style={[styles.bottomNav, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        {tabs.map((item) => {
          const active = item.id === tab;
          return <Pressable key={item.id} onPress={() => setTab(item.id)} style={styles.navItem}><View style={[styles.navIcon, active && { backgroundColor: palette.primarySoft }]}><Ionicons name={item.icon as never} size={22} color={active ? palette.primary : palette.textMuted} /></View><Text style={[styles.navText, { color: active ? palette.primary : palette.textMuted }]}>{item.label}</Text></Pressable>;
        })}
      </View>
      <CreateDialog visible={createVisible} palette={palette} token={token} onClose={() => setCreateVisible(false)} onCreated={(dialog) => { setDialogs((current) => [dialog, ...current]); setSelected(dialog); }} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 14 },
  authScroll: { flexGrow: 1, justifyContent: 'center', padding: 22 },
  brandBlock: { alignItems: 'center', marginBottom: 28 },
  logo: { width: 82, height: 82, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  brand: { fontSize: 31, fontWeight: '800' },
  tagline: { fontSize: 14, marginTop: 7 },
  authCard: { borderWidth: 1, borderRadius: 26, padding: 21 },
  heading: { textAlign: 'right', fontSize: 22, fontWeight: '800' },
  subheading: { textAlign: 'right', fontSize: 14, marginTop: 7, marginBottom: 15 },
  field: { marginTop: 12 },
  fieldLabel: { textAlign: 'right', fontSize: 13, fontWeight: '700', marginBottom: 7 },
  inputBox: { minHeight: 52, borderWidth: 1, borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, textAlign: 'right', fontSize: 15, paddingVertical: 0 },
  primaryButton: { minHeight: 53, borderRadius: 16, marginTop: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 15 },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  centerLink: { alignItems: 'center', marginTop: 17 },
  link: { fontSize: 13, fontWeight: '700' },
  notice: { textAlign: 'right', fontSize: 12, lineHeight: 19, marginTop: 14 },
  terms: { textAlign: 'right', fontSize: 11.5, lineHeight: 18, marginTop: 17 },
  appHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10 },
  headerIdentity: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  headerSmall: { textAlign: 'right', fontSize: 11 },
  headerTitle: { textAlign: 'right', fontSize: 19, fontWeight: '800', marginTop: 1 },
  headerUsername: { fontSize: 12, maxWidth: 130 },
  content: { flex: 1 },
  list: { paddingHorizontal: 15, paddingBottom: 22 },
  hero: { minHeight: 116, borderRadius: 22, padding: 18, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  heroCopy: { flex: 1, alignItems: 'flex-end', marginLeft: 16 },
  heroSmall: { color: '#DCEAFF', fontSize: 12 },
  heroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800', marginTop: 5 },
  heroDescription: { color: '#DCEAFF', fontSize: 12, lineHeight: 18, textAlign: 'right', marginTop: 6 },
  sectionHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 9, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  muted: { fontSize: 12 },
  dialogRow: { minHeight: 82, flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, gap: 12 },
  avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { color: '#FFFFFF', fontWeight: '800' },
  dialogCopy: { flex: 1, minWidth: 0 },
  dialogTop: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  dialogTitle: { fontSize: 15, fontWeight: '800', textAlign: 'right', flexShrink: 1 },
  time: { fontSize: 11, marginRight: 8 },
  dialogBottom: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: 7 },
  preview: { fontSize: 12.5, textAlign: 'right', flex: 1 },
  typeLabel: { fontSize: 10, marginRight: 9 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 75, paddingHorizontal: 30, gap: 9 },
  emptyIcon: { width: 76, height: 76, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  createButton: { minHeight: 52, borderRadius: 17, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 18 },
  bottomNav: { height: 76, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 6 },
  navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 80 },
  navIcon: { width: 42, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 10.5, marginTop: 3, fontWeight: '600' },
  page: { padding: 18, paddingBottom: 100 },
  pageTitle: { fontSize: 24, fontWeight: '800', textAlign: 'right', marginBottom: 18 },
  searchBox: { height: 50, borderWidth: 1, borderRadius: 15, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 14, gap: 9, marginBottom: 14 },
  searchAction: { fontSize: 12, fontWeight: '800' },
  contactRow: { minHeight: 72, borderBottomWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 11 },
  contactCopy: { flex: 1, alignItems: 'flex-end' },
  contactName: { fontSize: 15, fontWeight: '700', textAlign: 'right' },
  profileCard: { borderRadius: 20, borderWidth: 1, padding: 16, flexDirection: 'row-reverse', alignItems: 'center' },
  profileCopy: { flex: 1, alignItems: 'flex-end', marginRight: 12 },
  profileName: { fontSize: 18, fontWeight: '800' },
  status: { fontSize: 12, marginTop: 5 },
  settingRow: { minHeight: 62, borderWidth: 1, borderRadius: 18, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 13, gap: 11, marginTop: 22 },
  settingIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  settingTitle: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '600' },
  logout: { height: 50, borderWidth: 1, borderRadius: 15, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 22 },
  logoutText: { fontSize: 14, fontWeight: '800' },
  chatHeader: { minHeight: 68, borderBottomWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 7 },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  chatHeaderCopy: { flex: 1, alignItems: 'flex-end', marginRight: 8 },
  chatHeaderTitle: { fontSize: 16, fontWeight: '800' },
  chatBody: { flex: 1 },
  messages: { padding: 15, paddingBottom: 25, flexGrow: 1 },
  bubble: { maxWidth: '82%', borderRadius: 17, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 9, marginVertical: 4 },
  mine: { alignSelf: 'flex-start', borderBottomLeftRadius: 5 },
  theirs: { alignSelf: 'flex-end', borderBottomRightRadius: 5 },
  composer: { minHeight: 70, borderTopWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 8, gap: 5 },
  composerInput: { flex: 1, height: 46, borderRadius: 22, paddingHorizontal: 17, fontSize: 14, textAlign: 'right' },
  sendButton: { width: 43, height: 43, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, paddingBottom: 30 },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  segment: { flexDirection: 'row-reverse', backgroundColor: '#00000018', borderRadius: 14, padding: 3, marginTop: 17 },
  segmentItem: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
