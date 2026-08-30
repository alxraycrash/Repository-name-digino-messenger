import AsyncStorage from '@react-native-async-storage/async-storage';

// این IP مربوط به Wi‑Fi فعلی لپ‌تاپ برای تست داخل شبکه است.
// اگر شبکه عوض شد، با ipconfig آدرس IPv4 لپ‌تاپ را پیدا و این مقدار را تغییر بده.
export const API_URL = 'http://10.74.186.47:3000';
export const TOKEN_KEY = '@digino/auth-token';

export type User = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
};

export type Message = {
  id: string;
  dialogId: string;
  senderId: string;
  sender: User | null;
  body: string;
  type: string;
  attachmentUrl: string | null;
  createdAt: string;
  editedAt: string | null;
};

export type Dialog = {
  id: string;
  type: 'private' | 'group' | 'channel';
  title: string;
  username: string | null;
  description: string | null;
  avatarUrl: string | null;
  members: User[];
  lastMessage: Message | null;
  createdAt: string;
};

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function clearToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const raw = await response.text();
  let payload: any = {};
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    payload = {};
  }
  if (!response.ok) {
    throw new Error(payload.error || `خطای سرور (${response.status})`);
  }
  return payload as T;
}

export const api = {
  requestCode: (email: string) =>
    request<{ ok: boolean; sent: boolean; message: string; devCode?: string }>('/auth/request-code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  verifyCode: (data: { email: string; code: string; displayName?: string; username?: string }) =>
    request<{ token: string; user: User }>('/auth/verify-code', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  me: (token: string) => request<{ user: User }>('/me', {}, token),
  updateMe: (token: string, data: { displayName: string; username: string }) =>
    request<{ user: User }>('/me', { method: 'PATCH', body: JSON.stringify(data) }, token),
  dialogs: (token: string) => request<{ dialogs: Dialog[] }>('/dialogs', {}, token),
  messages: (token: string, dialogId: string) =>
    request<{ messages: Message[] }>(`/dialogs/${dialogId}/messages`, {}, token),
  sendMessage: (token: string, dialogId: string, data: { body?: string; type?: string; attachmentUrl?: string }) =>
    request<{ message: Message }>(`/dialogs/${dialogId}/messages`, {
      method: 'POST',
      body: JSON.stringify(data),
    }, token),
  searchUsers: (token: string, query: string) =>
    request<{ users: User[] }>(`/users/search?q=${encodeURIComponent(query)}`, {}, token),
  openPrivate: (token: string, userId: string) =>
    request<{ dialog: Dialog }>('/dialogs/private', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }, token),
  createDialog: (token: string, data: { type: 'group' | 'channel'; title: string; description?: string; username?: string }) =>
    request<{ dialog: Dialog }>('/dialogs', {
      method: 'POST',
      body: JSON.stringify(data),
    }, token),
  upload: async (token: string, file: { uri: string; name: string; type: string }) => {
    const form = new FormData();
    form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
    return request<{ url: string; name: string; size: number; mime: string }>('/uploads', {
      method: 'POST',
      body: form,
    }, token);
  },
};
