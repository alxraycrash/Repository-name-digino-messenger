import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useState } from 'react';
import {
  I18nManager,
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

I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

type ThemeMode = 'dark' | 'light';
type AuthMode = 'login' | 'register';
type Tab = 'chats' | 'contacts' | 'services' | 'profile';

type Palette = {
  background: string;
  surface: string;
  surfaceSoft: string;
  border: string;
  primary: string;
  primarySoft: string;
  text: string;
  textMuted: string;
  white: string;
  online: string;
  danger: string;
};

const palettes: Record<ThemeMode, Palette> = {
  dark: {
    background: '#101217',
    surface: '#1B1E25',
    surfaceSoft: '#252933',
    border: '#2D323D',
    primary: '#2578E8',
    primarySoft: '#183D73',
    text: '#F7F8FA',
    textMuted: '#99A0AF',
    white: '#FFFFFF',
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
    white: '#FFFFFF',
    online: '#20AE70',
    danger: '#E2414D',
  },
};

const chats = [
  {
    id: 'news',
    title: 'خبر فوری',
    preview: 'رسانه‌ای برای باخبر بودن؛ هر لحظه کنار شما',
    time: '۱۲:۴۸',
    unread: 12,
    verified: true,
    color: '#2CCB45',
    icon: 'flash',
  },
  {
    id: 'family',
    title: 'خانواده',
    preview: 'مامان: شام ساعت ۹ آماده است 😊',
    time: '۱۲:۲۶',
    unread: 3,
    color: '#F0A45B',
    icon: 'people',
  },
  {
    id: 'design',
    title: 'تیم طراحی دیجینو',
    preview: 'سارا: نسخه جدید رابط کاربری آماده شد',
    time: '۱۱:۴۰',
    unread: 0,
    color: '#9D78E6',
    icon: 'brush',
  },
  {
    id: 'armin',
    title: 'آرمین رضایی',
    preview: 'پیام صوتی',
    time: '۱۰:۱۸',
    unread: 0,
    color: '#3D9ACB',
    icon: 'person',
    muted: true,
  },
  {
    id: 'saved',
    title: 'پیام‌های ذخیره‌شده',
    preview: 'یادداشت‌ها و فایل‌های شخصی شما',
    time: 'دوشنبه',
    unread: 0,
    color: '#236ED0',
    icon: 'bookmark',
  },
];

const contacts = [
  { name: 'سارا احمدی', handle: '@sara_design', color: '#E16F9A', status: 'آنلاین' },
  { name: 'آرمین رضایی', handle: '@armin_r', color: '#3D9ACB', status: 'آخرین بازدید امروز' },
  { name: 'نگار محمدی', handle: '@negar_m', color: '#D8955D', status: 'آخرین بازدید دیروز' },
];

function Avatar({
  color,
  icon,
  size = 54,
}: {
  color: string;
  icon?: string;
  size?: number;
}) {
  return (
    <View style={[styles.avatar, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]}>
      {icon ? (
        <MaterialCommunityIcons name={icon as never} size={size * 0.48} color="#FFFFFF" />
      ) : (
        <Text style={[styles.avatarLetter, { fontSize: size * 0.35 }]}>د</Text>
      )}
    </View>
  );
}

function AuthScreen({
  palette,
  mode,
  setMode,
  onSuccess,
}: {
  palette: Palette;
  mode: AuthMode;
  setMode: (mode: AuthMode) => void;
  onSuccess: () => void;
}) {
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={palette === palettes.dark ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.logoWrap}>
          <View style={[styles.logo, { backgroundColor: palette.primary }]}>
            <MaterialCommunityIcons name="message-text-outline" size={40} color="#FFFFFF" />
          </View>
          <Text style={[styles.brand, { color: palette.text }]}>دیجینو</Text>
          <Text style={[styles.tagline, { color: palette.textMuted }]}>پیام‌رسانی ساده، امن و دوست‌داشتنی</Text>
        </View>

        <View style={[styles.authCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.authTitle, { color: palette.text }]}>
            {mode === 'login' ? 'خوش برگشتی!' : 'حساب دیجینو بساز'}
          </Text>
          <Text style={[styles.authSubtitle, { color: palette.textMuted }]}>
            {mode === 'login' ? 'برای ادامه وارد حساب خودت شو' : 'با ایمیل خودت، سریع و امن شروع کن'}
          </Text>

          {mode === 'register' && (
            <Field palette={palette} label="نام نمایشی" icon="account-outline" placeholder="مثلاً علی رضایی" />
          )}
          <Field palette={palette} label="ایمیل" icon="email-outline" placeholder="name@example.com" keyboardType="email-address" />
          <View>
            <Field
              palette={palette}
              label="رمز عبور"
              icon="lock-outline"
              placeholder="حداقل ۸ کاراکتر"
              secureTextEntry={!showPassword}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.passwordToggle}>
              <MaterialCommunityIcons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={21}
                color={palette.textMuted}
              />
            </Pressable>
          </View>

          {mode === 'login' ? (
            <View style={styles.rememberRow}>
              <Pressable onPress={() => setRemember(!remember)} style={styles.rememberTap}>
                <Switch value={remember} onValueChange={setRemember} trackColor={{ false: palette.border, true: palette.primary }} thumbColor="#FFFFFF" />
                <Text style={[styles.rememberText, { color: palette.textMuted }]}>مرا به خاطر بسپار</Text>
              </Pressable>
              <Pressable>
                <Text style={[styles.linkText, { color: palette.primary }]}>فراموشی رمز؟</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={[styles.termsText, { color: palette.textMuted }]}>
              با ساخت حساب، با قوانین و حریم خصوصی دیجینو موافقی.
            </Text>
          )}

          <Pressable onPress={onSuccess} style={[styles.primaryButton, { backgroundColor: palette.primary }]}>
            <Text style={styles.primaryButtonText}>{mode === 'login' ? 'ورود به دیجینو' : 'ساخت حساب'}</Text>
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>

          <View style={styles.authSwitchRow}>
            <Text style={[styles.rememberText, { color: palette.textMuted }]}>
              {mode === 'login' ? 'حساب نداری؟' : 'قبلاً ثبت‌نام کردی؟'}
            </Text>
            <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
              <Text style={[styles.linkText, { color: palette.primary }]}>
                {mode === 'login' ? 'ثبت‌نام کن' : 'وارد شو'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({
  palette,
  label,
  icon,
  placeholder,
  secureTextEntry,
  keyboardType,
}: {
  palette: Palette;
  label: string;
  icon: string;
  placeholder: string;
  secureTextEntry?: boolean;
  keyboardType?: 'email-address' | 'default';
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: palette.text }]}>{label}</Text>
      <View style={[styles.inputWrap, { borderColor: palette.border, backgroundColor: palette.surfaceSoft }]}>
        <MaterialCommunityIcons name={icon as never} size={21} color={palette.textMuted} />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={palette.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          style={[styles.input, { color: palette.text }]}
        />
      </View>
    </View>
  );
}

function ChatsScreen({ palette, onOpenChat }: { palette: Palette; onOpenChat: (title: string) => void }) {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.chatList}>
      <View style={[styles.welcomeCard, { backgroundColor: palette.primary }]}>
        <View style={styles.welcomeText}>
          <Text style={styles.welcomeEyebrow}>سلام، خوش آمدی 👋</Text>
          <Text style={styles.welcomeTitle}>با خیال راحت گفتگو کن</Text>
          <Text style={styles.welcomeDescription}>پیام‌هایت همیشه امن و هماهنگ روی دستگاه‌هایت.</Text>
        </View>
        <MaterialCommunityIcons name="shield-check-outline" size={48} color="rgba(255,255,255,0.84)" />
      </View>

      <View style={[styles.sectionHeader, { borderBottomColor: palette.border }]}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>گفتگوها</Text>
        <Text style={[styles.sectionCount, { color: palette.textMuted }]}>{chats.length} گفتگو</Text>
      </View>

      {chats.map((chat) => (
        <Pressable key={chat.id} onPress={() => onOpenChat(chat.title)} style={[styles.chatRow, { borderBottomColor: palette.border }]}>
          <Avatar color={chat.color} icon={chat.icon} />
          <View style={styles.chatMain}>
            <View style={styles.chatTopLine}>
              <View style={styles.titleLine}>
                <Text numberOfLines={1} style={[styles.chatTitle, { color: palette.text }]}>
                  {chat.title}
                </Text>
                {chat.verified && <MaterialCommunityIcons name="check-decagram" size={16} color={palette.primary} />}
              </View>
              <Text style={[styles.chatTime, { color: palette.textMuted }]}>{chat.time}</Text>
            </View>
            <View style={styles.chatBottomLine}>
              <Text numberOfLines={1} style={[styles.chatPreview, { color: palette.textMuted }]}>{chat.preview}</Text>
              {chat.unread > 0 ? (
                <View style={[styles.unread, { backgroundColor: palette.primary }]}>
                  <Text style={styles.unreadText}>{chat.unread > 9 ? '۹+' : chat.unread}</Text>
                </View>
              ) : chat.muted ? (
                <Ionicons name="volume-mute-outline" size={17} color={palette.textMuted} />
              ) : null}
            </View>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function ContactsScreen({ palette }: { palette: Palette }) {
  return (
    <ScrollView contentContainerStyle={styles.pageContent}>
      <Text style={[styles.pageTitle, { color: palette.text }]}>مخاطبین</Text>
      <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Ionicons name="search" size={21} color={palette.textMuted} />
        <TextInput placeholder="جست‌وجوی مخاطب" placeholderTextColor={palette.textMuted} style={[styles.input, { color: palette.text }]} />
      </View>
      <Pressable style={[styles.inviteCard, { backgroundColor: palette.primarySoft }]}>
        <View style={[styles.inviteIcon, { backgroundColor: palette.primary }]}>
          <Ionicons name="person-add-outline" size={22} color="#FFFFFF" />
        </View>
        <View style={styles.inviteText}>
          <Text style={[styles.contactName, { color: palette.text }]}>دعوت از دوستان</Text>
          <Text style={[styles.contactHandle, { color: palette.textMuted }]}>دیجینو را به دوستانت معرفی کن</Text>
        </View>
        <Ionicons name="chevron-back" size={20} color={palette.primary} />
      </Pressable>
      {contacts.map((contact) => (
        <Pressable key={contact.handle} style={[styles.contactRow, { borderBottomColor: palette.border }]}>
          <Avatar color={contact.color} size={50} />
          <View style={styles.contactText}>
            <Text style={[styles.contactName, { color: palette.text }]}>{contact.name}</Text>
            <Text style={[styles.contactHandle, { color: contact.status === 'آنلاین' ? palette.online : palette.textMuted }]}>
              {contact.status} · {contact.handle}
            </Text>
          </View>
          <Ionicons name="chatbubble-ellipses-outline" size={21} color={palette.primary} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

function ProfileScreen({
  palette,
  theme,
  setTheme,
}: {
  palette: Palette;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}) {
  const settings = [
    { icon: 'bell-outline', title: 'اعلان‌ها و صداها', color: '#E1A22D' },
    { icon: 'lock-outline', title: 'حریم خصوصی و امنیت', color: '#5C9BE7' },
    { icon: 'cloud-outline', title: 'داده و ذخیره‌سازی', color: '#7C6CDE' },
    { icon: 'translate', title: 'زبان برنامه', color: '#41B982' },
  ];
  return (
    <ScrollView contentContainerStyle={styles.pageContent}>
      <Text style={[styles.pageTitle, { color: palette.text }]}>حساب من</Text>
      <View style={[styles.profileCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Avatar color={palette.primary} size={72} />
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: palette.text }]}>کاربر دیجینو</Text>
          <Text style={[styles.profileEmail, { color: palette.textMuted }]}>user@digino.ir</Text>
          <Text style={[styles.profileStatus, { color: palette.online }]}>● آنلاین</Text>
        </View>
        <Ionicons name="create-outline" size={22} color={palette.primary} />
      </View>
      <Text style={[styles.settingsLabel, { color: palette.textMuted }]}>تنظیمات برنامه</Text>
      <View style={[styles.settingsBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {settings.map((item) => (
          <Pressable key={item.title} style={[styles.settingRow, { borderBottomColor: palette.border }]}>
            <View style={[styles.settingIcon, { backgroundColor: item.color }]}>
              <MaterialCommunityIcons name={item.icon as never} size={19} color="#FFFFFF" />
            </View>
            <Text style={[styles.settingTitle, { color: palette.text }]}>{item.title}</Text>
            <Ionicons name="chevron-back" size={19} color={palette.textMuted} />
          </Pressable>
        ))}
        <View style={styles.settingRow}>
          <View style={[styles.settingIcon, { backgroundColor: '#637083' }]}>
            <Ionicons name="moon-outline" size={19} color="#FFFFFF" />
          </View>
          <Text style={[styles.settingTitle, { color: palette.text }]}>حالت تاریک</Text>
          <Switch
            value={theme === 'dark'}
            onValueChange={(value) => setTheme(value ? 'dark' : 'light')}
            trackColor={{ false: palette.border, true: palette.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
      <View style={styles.versionText}>
        <Text style={[styles.contactHandle, { color: palette.textMuted }]}>دیجینو · نسخه آزمایشی ۰.۱.۰</Text>
      </View>
    </ScrollView>
  );
}

function ChatDetail({ palette, title, onBack }: { palette: Palette; title: string; onBack: () => void }) {
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={palette === palettes.dark ? 'light' : 'dark'} />
      <View style={[styles.detailHeader, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <Pressable onPress={onBack} style={styles.iconButton}>
          <Ionicons name="arrow-forward" size={24} color={palette.text} />
        </Pressable>
        <Avatar color={palette.primary} size={42} />
        <View style={styles.detailTitleWrap}>
          <Text style={[styles.detailTitle, { color: palette.text }]}>{title}</Text>
          <Text style={[styles.chatPreview, { color: palette.online }]}>آنلاین</Text>
        </View>
        <Pressable style={styles.iconButton}><Ionicons name="call-outline" size={22} color={palette.text} /></Pressable>
        <Pressable style={styles.iconButton}><Ionicons name="ellipsis-vertical" size={22} color={palette.text} /></Pressable>
      </View>
      <View style={styles.emptyChat}>
        <View style={[styles.emptyChatIcon, { backgroundColor: palette.primarySoft }]}>
          <MaterialCommunityIcons name="message-text-outline" size={37} color={palette.primary} />
        </View>
        <Text style={[styles.emptyChatTitle, { color: palette.text }]}>گفتگوی امن دیجینو</Text>
        <Text style={[styles.emptyChatText, { color: palette.textMuted }]}>پیام‌هایت را اینجا بنویس و گفتگو را شروع کن.</Text>
      </View>
      <View style={[styles.composer, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        <Pressable style={styles.iconButton}><Ionicons name="add-circle-outline" size={27} color={palette.primary} /></Pressable>
        <TextInput placeholder="پیام بنویس..." placeholderTextColor={palette.textMuted} style={[styles.composerInput, { color: palette.text, backgroundColor: palette.surfaceSoft }]} />
        <Pressable style={[styles.sendButton, { backgroundColor: palette.primary }]}><Ionicons name="arrow-up" size={22} color="#FFFFFF" /></Pressable>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<ThemeMode>(systemScheme === 'light' ? 'light' : 'dark');
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [tab, setTab] = useState<Tab>('chats');
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const palette = palettes[theme];

  const tabItems = useMemo(
    () => [
      { id: 'chats' as Tab, label: 'گفتگوها', icon: 'chatbubble-ellipses-outline' },
      { id: 'contacts' as Tab, label: 'مخاطبین', icon: 'people-outline' },
      { id: 'services' as Tab, label: 'خدمات', icon: 'grid-outline' },
      { id: 'profile' as Tab, label: 'حساب من', icon: 'person-circle-outline' },
    ],
    [],
  );

  if (!authenticated) {
    return <AuthScreen palette={palette} mode={authMode} setMode={setAuthMode} onSuccess={() => setAuthenticated(true)} />;
  }

  if (selectedChat) {
    return <ChatDetail palette={palette} title={selectedChat} onBack={() => setSelectedChat(null)} />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.appHeader}>
        <View style={styles.headerIdentity}>
          <Avatar color={palette.primary} size={43} />
          <View>
            <Text style={[styles.headerGreeting, { color: palette.textMuted }]}>پیام‌رسان</Text>
            <Text style={[styles.headerTitle, { color: palette.text }]}>دیجینو</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.iconButton}><Ionicons name="search-outline" size={23} color={palette.text} /></Pressable>
          <Pressable style={styles.iconButton}><Ionicons name="ellipsis-vertical" size={23} color={palette.text} /></Pressable>
        </View>
      </View>

      <View style={styles.content}>
        {tab === 'chats' && <ChatsScreen palette={palette} onOpenChat={setSelectedChat} />}
        {tab === 'contacts' && <ContactsScreen palette={palette} />}
        {tab === 'services' && (
          <View style={styles.placeholderPage}>
            <MaterialCommunityIcons name="widgets-outline" size={50} color={palette.primary} />
            <Text style={[styles.pageTitle, { color: palette.text }]}>خدمات دیجینو</Text>
            <Text style={[styles.emptyChatText, { color: palette.textMuted }]}>ربات‌ها، کانال‌ها و امکانات بیشتر به‌زودی</Text>
          </View>
        )}
        {tab === 'profile' && <ProfileScreen palette={palette} theme={theme} setTheme={setTheme} />}
      </View>

      {tab === 'chats' && (
        <Pressable style={[styles.fab, { backgroundColor: palette.primary }]} onPress={() => setTab('contacts')}>
          <Ionicons name="create-outline" size={27} color="#FFFFFF" />
        </Pressable>
      )}

      <View style={[styles.bottomNav, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        {tabItems.map((item) => {
          const active = item.id === tab;
          return (
            <Pressable key={item.id} onPress={() => setTab(item.id)} style={styles.navItem}>
              <View style={[styles.navIconWrap, active && { backgroundColor: palette.primarySoft }]}>
                <Ionicons name={item.icon as never} size={22} color={active ? palette.primary : palette.textMuted} />
              </View>
              <Text style={[styles.navLabel, { color: active ? palette.primary : palette.textMuted }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  authScroll: { flexGrow: 1, justifyContent: 'center', padding: 22 },
  logoWrap: { alignItems: 'center', marginBottom: 28 },
  logo: { width: 82, height: 82, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  brand: { fontSize: 31, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { fontSize: 14, marginTop: 7 },
  authCard: { borderWidth: 1, borderRadius: 26, padding: 21 },
  authTitle: { textAlign: 'right', fontSize: 23, fontWeight: '800' },
  authSubtitle: { textAlign: 'right', fontSize: 14, marginTop: 7, marginBottom: 18 },
  fieldWrap: { marginTop: 12 },
  fieldLabel: { textAlign: 'right', fontSize: 13, fontWeight: '700', marginBottom: 7 },
  inputWrap: { minHeight: 52, borderWidth: 1, borderRadius: 15, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, textAlign: 'right', fontSize: 15, paddingVertical: 0 },
  passwordToggle: { position: 'absolute', left: 14, bottom: 15 },
  rememberRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  rememberTap: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  rememberText: { fontSize: 13 },
  linkText: { fontSize: 13, fontWeight: '700' },
  termsText: { textAlign: 'right', fontSize: 12, lineHeight: 19, marginTop: 17 },
  primaryButton: { height: 53, borderRadius: 16, marginTop: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  authSwitchRow: { flexDirection: 'row-reverse', justifyContent: 'center', gap: 6, marginTop: 20 },
  appHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10 },
  headerIdentity: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  headerGreeting: { textAlign: 'right', fontSize: 11 },
  headerTitle: { textAlign: 'right', fontSize: 19, fontWeight: '800', marginTop: 1 },
  headerActions: { flexDirection: 'row-reverse', alignItems: 'center' },
  iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  chatList: { paddingHorizontal: 15, paddingBottom: 95 },
  welcomeCard: { minHeight: 116, borderRadius: 22, padding: 18, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  welcomeText: { flex: 1, alignItems: 'flex-end', marginLeft: 16 },
  welcomeEyebrow: { color: 'rgba(255,255,255,0.78)', fontSize: 12, fontWeight: '600' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 5 },
  welcomeDescription: { color: 'rgba(255,255,255,0.8)', fontSize: 12, lineHeight: 18, textAlign: 'right', marginTop: 6 },
  sectionHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 9, borderBottomWidth: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionCount: { fontSize: 12 },
  chatRow: { minHeight: 82, flexDirection: 'row-reverse', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, gap: 12 },
  avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarLetter: { color: '#FFFFFF', fontWeight: '800' },
  chatMain: { flex: 1, minWidth: 0 },
  chatTopLine: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  titleLine: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  chatTitle: { fontSize: 15, fontWeight: '800', textAlign: 'right', flexShrink: 1 },
  chatTime: { fontSize: 11, marginRight: 8 },
  chatBottomLine: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginTop: 7 },
  chatPreview: { fontSize: 12.5, textAlign: 'right', flex: 1 },
  unread: { minWidth: 23, height: 23, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  fab: { position: 'absolute', left: 18, bottom: 86, width: 57, height: 57, borderRadius: 29, alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8 },
  bottomNav: { height: 76, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 6 },
  navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 70 },
  navIconWrap: { width: 42, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 10.5, marginTop: 3, fontWeight: '600' },
  pageContent: { padding: 18, paddingBottom: 100 },
  pageTitle: { fontSize: 24, fontWeight: '800', textAlign: 'right', marginBottom: 18 },
  searchBox: { height: 50, borderWidth: 1, borderRadius: 15, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 14, gap: 9, marginBottom: 14 },
  inviteCard: { borderRadius: 18, padding: 13, flexDirection: 'row-reverse', alignItems: 'center', marginBottom: 10 },
  inviteIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 11 },
  inviteText: { flex: 1, alignItems: 'flex-end' },
  contactRow: { minHeight: 72, borderBottomWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', gap: 11 },
  contactText: { flex: 1, alignItems: 'flex-end' },
  contactName: { fontSize: 15, fontWeight: '700', textAlign: 'right' },
  contactHandle: { fontSize: 12, marginTop: 5, textAlign: 'right' },
  placeholderPage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  profileCard: { borderRadius: 20, borderWidth: 1, padding: 16, flexDirection: 'row-reverse', alignItems: 'center' },
  profileInfo: { flex: 1, alignItems: 'flex-end', marginRight: 12 },
  profileName: { fontSize: 18, fontWeight: '800' },
  profileEmail: { fontSize: 12, marginTop: 4 },
  profileStatus: { fontSize: 12, marginTop: 5 },
  settingsLabel: { textAlign: 'right', fontSize: 13, fontWeight: '700', marginTop: 24, marginBottom: 9 },
  settingsBox: { borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
  settingRow: { minHeight: 62, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 13, borderBottomWidth: 1, gap: 11 },
  settingIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  settingTitle: { flex: 1, textAlign: 'right', fontSize: 14, fontWeight: '600' },
  versionText: { alignItems: 'center', marginTop: 20 },
  detailHeader: { minHeight: 68, borderBottomWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 7 },
  detailTitleWrap: { flex: 1, alignItems: 'flex-end', marginRight: 8 },
  detailTitle: { fontSize: 16, fontWeight: '800' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 35 },
  emptyChatIcon: { width: 76, height: 76, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  emptyChatTitle: { fontSize: 18, fontWeight: '800' },
  emptyChatText: { textAlign: 'center', fontSize: 13, lineHeight: 20, marginTop: 8 },
  composer: { minHeight: 70, borderTopWidth: 1, flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 8, gap: 5 },
  composerInput: { flex: 1, height: 46, borderRadius: 22, paddingHorizontal: 17, fontSize: 14, textAlign: 'right' },
  sendButton: { width: 43, height: 43, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
