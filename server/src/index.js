import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { Server } from 'socket.io';
import http from 'node:http';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'data');
const uploadsDir = path.join(root, 'uploads');
const dbFile = path.join(dataDir, 'db.json');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

const emptyDb = {
  users: [],
  dialogs: [],
  dialogMembers: [],
  messages: [],
  otpCodes: []
};

function loadDb() {
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(emptyDb, null, 2));
    return structuredClone(emptyDb);
  }
  try {
    return { ...structuredClone(emptyDb), ...JSON.parse(fs.readFileSync(dbFile, 'utf8')) };
  } catch {
    return structuredClone(emptyDb);
  }
}

let db = loadDb();
let writeQueue = Promise.resolve();

function saveDb() {
  const snapshot = JSON.stringify(db, null, 2);
  writeQueue = writeQueue.then(() => fs.promises.writeFile(dbFile, snapshot));
  return writeQueue;
}

function id(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function now() {
  return new Date().toISOString();
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeUsername(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 32);
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl || null,
    createdAt: user.createdAt
  };
}

function publicDialog(dialog, viewerId) {
  const members = db.dialogMembers
    .filter((member) => member.dialogId === dialog.id)
    .map((member) => publicUser(db.users.find((user) => user.id === member.userId)))
    .filter(Boolean);
  const lastMessage = db.messages
    .filter((message) => message.dialogId === dialog.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const peer = dialog.type === 'private' ? members.find((member) => member.id !== viewerId) : null;
  return {
    id: dialog.id,
    type: dialog.type,
    title: dialog.type === 'private' ? peer?.displayName || peer?.username || 'کاربر' : dialog.title,
    username: dialog.username || null,
    description: dialog.description || null,
    avatarUrl: dialog.avatarUrl || peer?.avatarUrl || null,
    members,
    lastMessage: lastMessage ? publicMessage(lastMessage) : null,
    createdAt: dialog.createdAt
  };
}

function publicMessage(message) {
  const sender = db.users.find((user) => user.id === message.senderId);
  return {
    id: message.id,
    dialogId: message.dialogId,
    senderId: message.senderId,
    sender: publicUser(sender),
    body: message.body,
    type: message.type,
    attachmentUrl: message.attachmentUrl || null,
    createdAt: message.createdAt,
    editedAt: message.editedAt || null
  };
}

function tokenFor(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET || 'digino-local-development-secret', {
    expiresIn: '30d'
  });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'digino-local-development-secret');
    const user = db.users.find((item) => item.id === payload.sub);
    if (!user) throw new Error('user not found');
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'نشست معتبر نیست؛ دوباره وارد شو.' });
  }
}

function uniqueUsername(base) {
  const seed = normalizeUsername(base) || `user${Math.floor(Math.random() * 9000 + 1000)}`;
  let candidate = seed;
  let index = 1;
  while (db.users.some((user) => user.username === candidate)) {
    candidate = `${seed}${index++}`;
  }
  return candidate.slice(0, 32);
}

async function sendOtpEmail(email, code) {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM, APP_NAME = 'دیجینو' } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log(`[DIGINO DEV] کد ورود ${email}: ${code}`);
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: String(SMTP_SECURE).toLowerCase() === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  await transporter.sendMail({
    from: MAIL_FROM || SMTP_USER,
    to: email,
    subject: `کد ورود ${APP_NAME}`,
    text: `کد ورود شما به ${APP_NAME}: ${code}\nاین کد ۱۰ دقیقه اعتبار دارد.`,
    html: `<div dir="rtl"><h2>کد ورود ${APP_NAME}</h2><p style="font-size:32px;letter-spacing:8px"><b>${code}</b></p><p>این کد ۱۰ دقیقه اعتبار دارد.</p></div>`
  });
  return true;
}

function findDialogForUser(dialogId, userId) {
  const dialog = db.dialogs.find((item) => item.id === dialogId);
  const member = db.dialogMembers.some((item) => item.dialogId === dialogId && item.userId === userId);
  return dialog && member ? dialog : null;
}

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PATCH', 'DELETE'] }
});

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(uploadsDir));
app.use('/auth/request-code', rateLimit({ windowMs: 10 * 60 * 1000, limit: 5 }));

app.get('/health', (_req, res) => res.json({ ok: true, name: 'digino-local-server', time: now() }));

app.post('/auth/request-code', async (req, res) => {
  const email = normalizeEmail(req.body.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'ایمیل معتبر وارد کن.' });
  }
  const code = String(crypto.randomInt(100000, 1000000));
  const record = {
    id: id('otp'),
    email,
    codeHash: crypto.createHash('sha256').update(code).digest('hex'),
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
    createdAt: now()
  };
  db.otpCodes = db.otpCodes.filter((item) => item.email !== email);
  db.otpCodes.push(record);
  await saveDb();
  try {
    const sent = await sendOtpEmail(email, code);
    const response = { ok: true, sent, message: sent ? 'کد به ایمیلت ارسال شد.' : 'حالت توسعه فعال است؛ کد در ترمینال سرور چاپ شد.' };
    if (process.env.DEV_RETURN_CODE === 'true') response.devCode = code;
    res.json(response);
  } catch (error) {
    console.error(error);
    res.status(502).json({ error: 'ارسال ایمیل انجام نشد. تنظیمات SMTP را بررسی کن.' });
  }
});

app.post('/auth/verify-code', async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const code = String(req.body.code || '').trim();
  const record = db.otpCodes.find((item) => item.email === email);
  if (!record || Date.now() > record.expiresAt || record.attempts >= 5) {
    return res.status(400).json({ error: 'کد منقضی شده؛ دوباره درخواست کد بده.' });
  }
  record.attempts += 1;
  const hash = crypto.createHash('sha256').update(code).digest('hex');
  if (hash !== record.codeHash) {
    await saveDb();
    return res.status(400).json({ error: 'کد واردشده اشتباه است.' });
  }
  let user = db.users.find((item) => item.email === email);
  if (!user) {
    const displayName = String(req.body.displayName || '').trim().slice(0, 80) || email.split('@')[0];
    user = {
      id: id('usr'),
      email,
      username: uniqueUsername(req.body.username || displayName),
      displayName,
      avatarUrl: null,
      createdAt: now()
    };
    db.users.push(user);
  }
  db.otpCodes = db.otpCodes.filter((item) => item.id !== record.id);
  await saveDb();
  res.json({ token: tokenFor(user), user: publicUser(user) });
});

app.get('/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

app.patch('/me', auth, async (req, res) => {
  const displayName = String(req.body.displayName ?? req.user.displayName).trim().slice(0, 80);
  const username = normalizeUsername(req.body.username ?? req.user.username);
  if (!username || username.length < 3) return res.status(400).json({ error: 'آیدی باید حداقل ۳ حرف باشد.' });
  if (db.users.some((user) => user.id !== req.user.id && user.username === username)) {
    return res.status(409).json({ error: 'این آیدی قبلاً استفاده شده است.' });
  }
  req.user.displayName = displayName || req.user.displayName;
  req.user.username = username;
  await saveDb();
  res.json({ user: publicUser(req.user) });
});

app.get('/users/search', auth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase().replace(/^@/, '');
  if (q.length < 2) return res.json({ users: [] });
  const users = db.users
    .filter((user) => user.id !== req.user.id && (user.username.includes(q) || user.displayName.toLowerCase().includes(q) || user.email.includes(q)))
    .slice(0, 30)
    .map(publicUser);
  res.json({ users });
});

app.get('/dialogs', auth, (req, res) => {
  const dialogIds = db.dialogMembers.filter((item) => item.userId === req.user.id).map((item) => item.dialogId);
  const dialogs = db.dialogs
    .filter((dialog) => dialogIds.includes(dialog.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((dialog) => publicDialog(dialog, req.user.id));
  res.json({ dialogs });
});

app.post('/dialogs/private', auth, async (req, res) => {
  const other = db.users.find((user) => user.id === req.body.userId);
  if (!other || other.id === req.user.id) return res.status(404).json({ error: 'کاربر پیدا نشد.' });
  const existing = db.dialogs.find((dialog) => {
    if (dialog.type !== 'private') return false;
    const members = db.dialogMembers.filter((member) => member.dialogId === dialog.id).map((member) => member.userId);
    return members.includes(req.user.id) && members.includes(other.id) && members.length === 2;
  });
  if (existing) return res.json({ dialog: publicDialog(existing, req.user.id) });
  const dialog = { id: id('dlg'), type: 'private', title: null, createdAt: now() };
  db.dialogs.push(dialog);
  db.dialogMembers.push({ dialogId: dialog.id, userId: req.user.id }, { dialogId: dialog.id, userId: other.id });
  await saveDb();
  res.json({ dialog: publicDialog(dialog, req.user.id) });
});

app.post('/dialogs', auth, async (req, res) => {
  const type = req.body.type === 'channel' ? 'channel' : 'group';
  const title = String(req.body.title || '').trim().slice(0, 80);
  if (!title) return res.status(400).json({ error: 'نام گفتگو را وارد کن.' });
  const dialog = {
    id: id('dlg'),
    type,
    title,
    username: uniqueUsername(req.body.username || title),
    description: String(req.body.description || '').trim().slice(0, 240),
    createdAt: now()
  };
  db.dialogs.push(dialog);
  db.dialogMembers.push({ dialogId: dialog.id, userId: req.user.id, role: 'owner' });
  for (const memberId of Array.isArray(req.body.memberIds) ? req.body.memberIds : []) {
    if (memberId !== req.user.id && db.users.some((user) => user.id === memberId)) {
      db.dialogMembers.push({ dialogId: dialog.id, userId: memberId, role: 'member' });
    }
  }
  await saveDb();
  res.json({ dialog: publicDialog(dialog, req.user.id) });
});

app.get('/dialogs/:dialogId/messages', auth, (req, res) => {
  const dialog = findDialogForUser(req.params.dialogId, req.user.id);
  if (!dialog) return res.status(404).json({ error: 'گفتگو پیدا نشد.' });
  const messages = db.messages
    .filter((message) => message.dialogId === dialog.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-100)
    .map(publicMessage);
  res.json({ messages });
});

app.post('/dialogs/:dialogId/messages', auth, async (req, res) => {
  const dialog = findDialogForUser(req.params.dialogId, req.user.id);
  if (!dialog) return res.status(404).json({ error: 'گفتگو پیدا نشد.' });
  const body = String(req.body.body || '').trim();
  if (!body) return res.status(400).json({ error: 'پیام خالی است.' });
  const message = { id: id('msg'), dialogId: dialog.id, senderId: req.user.id, body: body.slice(0, 4000), type: 'text', createdAt: now() };
  db.messages.push(message);
  await saveDb();
  const payload = publicMessage(message);
  io.to(`dialog:${dialog.id}`).emit('message:new', payload);
  res.status(201).json({ message: payload });
});

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 15 * 1024 * 1024 }
});

app.post('/uploads', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'فایلی ارسال نشده است.' });
  res.json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size, mime: req.file.mimetype });
});

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'digino-local-development-secret');
    const user = db.users.find((item) => item.id === payload.sub);
    if (!user) throw new Error('user not found');
    socket.user = user;
    next();
  } catch {
    next(new Error('نشست معتبر نیست'));
  }
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.user.id}`);
  for (const membership of db.dialogMembers.filter((item) => item.userId === socket.user.id)) {
    socket.join(`dialog:${membership.dialogId}`);
  }
});

const port = Number(process.env.PORT || 3000);
httpServer.listen(port, '0.0.0.0', () => {
  console.log(`دیجینو سرور روی http://0.0.0.0:${port} اجرا شد`);
  console.log(`دیتابیس محلی: ${dbFile}`);
});
