import 'dotenv/config';
import express from 'express';
import fs from 'fs';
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

// Keep the server on the same Firestore database as the client.
const databaseId = process.env.VITE_FIRESTORE_DATABASE_ID?.trim() || '(default)';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app, databaseId);

function isNonEmptyEnv(value: string | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function createAdminCredential() {
  if (!isNonEmptyEnv(process.env.FIREBASE_CLIENT_EMAIL) || !isNonEmptyEnv(process.env.FIREBASE_PRIVATE_KEY)) {
    return undefined;
  }
  try {
    return cert({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL as string,
      privateKey: (process.env.FIREBASE_PRIVATE_KEY as string).replace(/\\n/g, '\n')
    });
  } catch (error) {
    console.warn('[firebase-admin] Invalid service account credentials; admin features stay disabled.', error instanceof Error ? error.message : error);
    return undefined;
  }
}

function resolveAdminApp() {
  if (getAdminApps().length) return getAdminApps()[0];
  const credential = createAdminCredential();
  try {
    return initializeAdminApp({
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      ...(credential ? { credential } : {})
    });
  } catch (error) {
    console.warn('[firebase-admin] Admin SDK initialization failed; admin features stay disabled.', error instanceof Error ? error.message : error);
    return initializeAdminApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID });
  }
}

const adminApp = resolveAdminApp();
const adminAuth = getAdminAuth(adminApp);

export function isFirebaseClientConfigured(): boolean {
  return isNonEmptyEnv(process.env.VITE_FIREBASE_API_KEY)
    && isNonEmptyEnv(process.env.VITE_FIREBASE_PROJECT_ID)
    && isNonEmptyEnv(process.env.VITE_FIREBASE_APP_ID);
}

export function isFirebaseAdminConfigured(): boolean {
  return isNonEmptyEnv(process.env.FIREBASE_CLIENT_EMAIL)
    && isNonEmptyEnv(process.env.FIREBASE_PRIVATE_KEY);
}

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

// Keep the allowlist aligned with the model picker in the UI, while keeping
// the older 2.5 models supported for existing configurations.
const ALLOWED_AI_MODELS = new Set([
  'gemini-3.6-flash',
  'gemini-3.1-pro-preview',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro'
]);

const DEFAULT_AI_MODEL = 'gemini-3.6-flash';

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

// Read-only, secret-free health probe for deployment and database checks.
expressApp.get('/api/health', async (_req, res) => {
  let geminiConfigured = isNonEmptyEnv(process.env.GEMINI_API_KEY);
  if (!geminiConfigured) {
    const storedKeyCheck = getGeminiApiKey().then(key => Boolean(key)).catch(() => false);
    const timeout = new Promise<boolean>(resolve => {
      const timer = setTimeout(() => resolve(false), 1500);
      if (typeof timer.unref === 'function') timer.unref();
    });
    geminiConfigured = await Promise.race([storedKeyCheck, timeout]);
  }
  res.json({
    ok: true,
    firebaseClientConfigured: isFirebaseClientConfigured(),
    firebaseAdminConfigured: isFirebaseAdminConfigured(),
    geminiConfigured,
    databaseId
  });
});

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
      model: model || DEFAULT_AI_MODEL,
      contents,
      config: { systemInstruction: `شما دستیار توسعه فردی هستید.${systemRole ? ` نقش: ${systemRole}` : ''}${userDataContext ? ` اطلاعات کاربر: ${userDataContext}` : ''}`, temperature: 0.7 }
    });
    res.json({ text: response.text || 'پاسخی دریافت نشد' });
  } catch (e: any) {
    res.status(500).json({ error: e.message || 'خطا' });
  }
});

const runtimeDir = typeof __dirname !== 'undefined' ? __dirname : process.cwd();

function resolveDistPath(): string {
  const candidates = [
    path.join(runtimeDir, 'dist'),
    runtimeDir,
    path.join(process.cwd(), 'dist')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, 'index.html'))) return candidate;
  }
  return path.join(process.cwd(), 'dist');
}

let staticFrontendAttached = false;

function attachStaticFrontend(): void {
  if (staticFrontendAttached) return;
  staticFrontendAttached = true;
  const distPath = resolveDistPath();
  expressApp.use(express.static(distPath));
  expressApp.get('*', (_req, res) => {
    const indexFile = path.join(distPath, 'index.html');
    if (!fs.existsSync(indexFile)) {
      res.status(503).send('Frontend build not found. Run "npm run build" first.');
      return;
    }
    res.sendFile(indexFile);
  });
}

// On Vercel the default export is invoked as a serverless handler, so the
// static frontend has to be attached at module load time.
if (process.env.VERCEL === '1') {
  attachStaticFrontend();
}

function isStandaloneEntry(): boolean {
  if (process.env.VERCEL === '1') return false;
  const entry = process.argv[1];
  if (!entry) return false;
  return /^server\.(ts|js|cjs|mjs)$/.test(path.basename(entry));
}

async function startStandaloneServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const entry = process.argv[1] || '';
  const isBundledProduction = entry.endsWith('.cjs') || process.env.NODE_ENV === 'production';
  let viteAttached = false;

  if (!isBundledProduction) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          // Avoids a DNS lookup for localhost in minimal containers.
          host: process.env.VITE_DEV_HOST || '127.0.0.1'
        },
        appType: 'spa'
      });
      expressApp.use(vite.middlewares);
      viteAttached = true;
      console.log('[dev] Vite middleware attached: frontend and API share one port.');
    } catch (error) {
      console.warn('[dev] Vite middleware unavailable, falling back to built dist/.', error instanceof Error ? error.message : error);
    }
  }

  if (!viteAttached) {
    attachStaticFrontend();
  }

  expressApp.listen(port, () => {
    console.log(`Personal Progress Tracker listening on http://localhost:${port}`);
  });
}

if (isStandaloneEntry()) {
  void startStandaloneServer();
}

export default expressApp;
