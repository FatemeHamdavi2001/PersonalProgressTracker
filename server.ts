import express from 'express';
import path from 'path';
import { timingSafeEqual } from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { cert, getApps as getAdminApps, initializeApp as initializeAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app);

const adminCredential = process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
  ? cert({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    })
  : undefined;

const adminApp = getAdminApps().length
  ? getAdminApps()[0]
  : initializeAdminApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      ...(adminCredential ? { credential: adminCredential } : {})
    });
const adminAuth = getAdminAuth(adminApp);

async function getGeminiApiKey(): Promise<string | null> {
  if (process.env.GEMINI_API_KEY?.trim()) return process.env.GEMINI_API_KEY.trim();
  try {
    const docSnap = await getDoc(doc(db, 'config', 'adminSettings'));
    return docSnap.exists() ? docSnap.data().geminiApiKey || null : null;
  } catch { return null; }
}

async function setGeminiApiKey(apiKey: string): Promise<boolean> {
  try {
    await setDoc(doc(db, 'config', 'adminSettings'), { geminiApiKey: apiKey }, { merge: true });
    return true;
  } catch { return false; }
}

const expressApp = express();
expressApp.use(express.json({ limit: '32kb' }));

function hasValidAdminSetupToken(req: express.Request): boolean {
  const configuredToken = process.env.ADMIN_SETUP_TOKEN;
  const suppliedToken = req.header('x-admin-setup-token');
  if (!configuredToken || !suppliedToken) return false;
  const expected = Buffer.from(configuredToken);
  const actual = Buffer.from(suppliedToken);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const ALLOWED_AI_MODELS = new Set([
  'gemini-3.6-flash',
  'gemini-2.5-flash',
  'gemini-2.5-pro'
]);

const chatRateLimit = new Map<string, { windowStartedAt: number; count: number }>();
const CHAT_RATE_LIMIT = 20;
const CHAT_RATE_WINDOW_MS = 60_000;

async function requireFirebaseUser(req: express.Request, res: express.Response): Promise<string | null> {
  const authorization = req.header('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'برای استفاده از این قابلیت باید وارد حساب کاربری شوید.' });
    return null;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(match[1]);
    return decoded.uid;
  } catch {
    res.status(401).json({ error: 'نشست کاربری معتبر نیست؛ لطفاً دوباره وارد شوید.' });
    return null;
  }
}

function isWithinChatRateLimit(uid: string): boolean {
  const now = Date.now();
  const current = chatRateLimit.get(uid);
  if (!current || now - current.windowStartedAt >= CHAT_RATE_WINDOW_MS) {
    chatRateLimit.set(uid, { windowStartedAt: now, count: 1 });
    return true;
  }
  if (current.count >= CHAT_RATE_LIMIT) return false;
  current.count += 1;
  return true;
}

function isValidChatMessage(value: unknown): value is { role: 'user' | 'assistant' | 'model'; text: string } {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'assistant' || message.role === 'model') &&
    typeof message.text === 'string' &&
    message.text.trim().length > 0 &&
    message.text.length <= 4000
  );
}

expressApp.get('/api/admin/config', async (req, res) => {
  const key = await getGeminiApiKey();
  res.json({ hasCustomKey: !!key, source: process.env.GEMINI_API_KEY ? 'environment' : 'firestore' });
});

expressApp.post('/api/admin/config', async (req, res) => {
  if (!hasValidAdminSetupToken(req)) {
    return res.status(403).json({ error: 'تنظیم کلید از این endpoint مجاز نیست. از GEMINI_API_KEY یا setup token معتبر استفاده کنید.' });
  }
  const { apiKey } = req.body;
  if (typeof apiKey !== 'string' || apiKey.trim().length < 20 || apiKey.trim().length > 300) {
    return res.status(400).json({ error: 'کلید نامعتبر' });
  }
  const ok = await setGeminiApiKey(apiKey.trim());
  ok ? res.json({ success: true, message: 'کلید ذخیره شد' }) : res.status(500).json({ error: 'خطا در ذخیره' });
});

expressApp.post('/api/chat', async (req, res) => {
  try {
    const uid = await requireFirebaseUser(req, res);
    if (!uid) return;
    if (!isWithinChatRateLimit(uid)) {
      return res.status(429).json({ error: 'تعداد درخواست‌ها زیاد است؛ لطفاً کمی بعد دوباره تلاش کنید.' });
    }
    const apiKey = await getGeminiApiKey();
    if (!apiKey) return res.status(500).json({ error: 'کلید API تنظیم نشده' });

    const { messages, model, systemRole, userDataContext } = req.body;
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 30) {
      return res.status(400).json({ error: 'تعداد پیام‌ها باید بین ۱ تا ۳۰ باشد' });
    }
    if (!messages.every(isValidChatMessage)) {
      return res.status(400).json({ error: 'ساختار پیام چت نامعتبر است' });
    }
    if (model !== undefined && (typeof model !== 'string' || !ALLOWED_AI_MODELS.has(model))) {
      return res.status(400).json({ error: 'مدل هوش مصنوعی مجاز نیست' });
    }
    if (systemRole !== undefined && (typeof systemRole !== 'string' || systemRole.length > 1000)) {
      return res.status(400).json({ error: 'نقش سیستمی نامعتبر است' });
    }
    if (userDataContext !== undefined && (typeof userDataContext !== 'string' || userDataContext.length > 2000)) {
      return res.status(400).json({ error: 'زمینه داده کاربر نامعتبر است' });
    }

    const ai = new GoogleGenAI({ apiKey });
    const contents = messages.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text.trim() }] }));
    const response = await ai.models.generateContent({
      model: model || 'gemini-3.6-flash',
      contents,
      config: { systemInstruction: `شما دستیار توسعه فردی هستید.${systemRole ? ` نقش: ${systemRole}` : ''}${userDataContext ? ` اطلاعات کاربر: ${userDataContext}` : ''}`, temperature: 0.7 }
    });
    res.json({ text: response.text || 'پاسخی دریافت نشد' });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'خطا' });
  }
});

const runtimeDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();
const distPath = path.join(runtimeDir, 'dist');
expressApp.use(express.static(distPath));
expressApp.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));

export default expressApp;
