import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, {type NextFunction, type Request, type Response} from 'express';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.NOOR_DATA_DIR?.trim()
  ? path.resolve(process.env.NOOR_DATA_DIR.trim())
  : process.cwd();
const CREDENTIAL_FILE = path.resolve(DATA_DIR, '.noor-admin-credential.json');
const AD_SETTINGS_FILE = path.resolve(DATA_DIR, '.noor-admin-ads.json');

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const ALLOWED_ADMIN_EMAILS = [
  'salimdis24@gmail.com',
  'salimdis25@gmail.com',
] as const;

function normalizeAdminEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function isAllowedAdminEmail(email: string): boolean {
  return (ALLOWED_ADMIN_EMAILS as readonly string[]).includes(email);
}

interface StoredCredential {
  salt: string;
  hash: string;
  createdAt: number;
}

interface AdminAdOverridesPayload {
  enabled?: boolean;
  useTestIds?: boolean;
  enableWebFallbackCreative?: boolean;
  adMob?: {
    appId?: string;
    bannerUnitId?: string;
    interstitialUnitId?: string;
    appOpenUnitId?: string;
    rewardedUnitId?: string;
  };
  adSense?: {
    clientId?: string;
    bannerSlotId?: string;
    sidebarSlotId?: string;
    inlineSlotId?: string;
    interstitialSlotId?: string;
    appOpenSlotId?: string;
  };
  placements?: {
    showAppOpenAd?: boolean;
    showBottomBanner?: boolean;
    showDashboardInlineBanner?: boolean;
    showSidebarBanner?: boolean;
    showInterstitial?: boolean;
    interstitialEveryTabSwitches?: number;
    interstitialCooldownSeconds?: number;
  };
  fallbackCreative?: {
    sponsorName?: string;
    headline?: string;
    description?: string;
    ctaLabel?: string;
    targetUrl?: string;
    bannerImageUrl?: string;
  };
}

const authAttemptsByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const recent = (authAttemptsByIp.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= 12) {
    authAttemptsByIp.set(ip, recent);
    return true;
  }
  recent.push(now);
  authAttemptsByIp.set(ip, recent);
  return false;
}

function getEnvPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || '';
}

function readStoredCredential(): StoredCredential | null {
  try {
    if (!fs.existsSync(CREDENTIAL_FILE)) return null;
    const raw = fs.readFileSync(CREDENTIAL_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCredential>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyScryptPasscode(passcode: string, stored: StoredCredential): boolean {
  try {
    const derived = crypto.scryptSync(passcode, stored.salt, 64);
    const expected = Buffer.from(stored.hash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function signAdminToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      email,
      exp: Date.now() + SESSION_TTL_MS,
      jti: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      email?: string;
      exp?: number;
    };
    return (
      decoded.role === 'admin' &&
      typeof decoded.email === 'string' &&
      isAllowedAdminEmail(decoded.email) &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim() || '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({error: 'অ্যাডমিন অনুমোদন প্রয়োজন বা সেশনের মেয়াদ শেষ হয়েছে।'});
    return;
  }
  next();
}

function cleanId(val: unknown, pattern: RegExp): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return '';
  return pattern.test(trimmed) ? trimmed : undefined;
}

function cleanText(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.trim().slice(0, maxLen);
}

function cleanUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, 500);
  }
  return undefined;
}

function cleanImageUrl(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed.slice(0, 500);
  }
  return undefined;
}

function sanitizeOverrides(raw: unknown): AdminAdOverridesPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const result: AdminAdOverridesPayload = {};

  if (typeof obj.enabled === 'boolean') result.enabled = obj.enabled;
  if (typeof obj.useTestIds === 'boolean') result.useTestIds = obj.useTestIds;
  if (typeof obj.enableWebFallbackCreative === 'boolean') {
    result.enableWebFallbackCreative = obj.enableWebFallbackCreative;
  }

  if (obj.adMob && typeof obj.adMob === 'object' && !Array.isArray(obj.adMob)) {
    const am = obj.adMob as Record<string, unknown>;
    const appId = cleanId(am.appId, /^ca-app-pub-\d{10,20}~\d{6,16}$/);
    const bannerUnitId = cleanId(am.bannerUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    const interstitialUnitId = cleanId(
      am.interstitialUnitId,
      /^ca-app-pub-\d{10,20}\/\d{6,16}$/
    );
    const appOpenUnitId = cleanId(am.appOpenUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    const rewardedUnitId = cleanId(am.rewardedUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    result.adMob = {
      ...(appId !== undefined ? {appId} : {}),
      ...(bannerUnitId !== undefined ? {bannerUnitId} : {}),
      ...(interstitialUnitId !== undefined ? {interstitialUnitId} : {}),
      ...(appOpenUnitId !== undefined ? {appOpenUnitId} : {}),
      ...(rewardedUnitId !== undefined ? {rewardedUnitId} : {}),
    };
  }

  if (obj.adSense && typeof obj.adSense === 'object' && !Array.isArray(obj.adSense)) {
    const as = obj.adSense as Record<string, unknown>;
    const clientId = cleanId(as.clientId, /^ca-pub-\d{10,20}$/);
    const bannerSlotId = cleanId(as.bannerSlotId, /^\d{6,16}$/);
    const sidebarSlotId = cleanId(as.sidebarSlotId, /^\d{6,16}$/);
    const inlineSlotId = cleanId(as.inlineSlotId, /^\d{6,16}$/);
    const interstitialSlotId = cleanId(as.interstitialSlotId, /^\d{6,16}$/);
    const appOpenSlotId = cleanId(as.appOpenSlotId, /^\d{6,16}$/);
    result.adSense = {
      ...(clientId !== undefined ? {clientId} : {}),
      ...(bannerSlotId !== undefined ? {bannerSlotId} : {}),
      ...(sidebarSlotId !== undefined ? {sidebarSlotId} : {}),
      ...(inlineSlotId !== undefined ? {inlineSlotId} : {}),
      ...(interstitialSlotId !== undefined ? {interstitialSlotId} : {}),
      ...(appOpenSlotId !== undefined ? {appOpenSlotId} : {}),
    };
  }

  if (obj.placements && typeof obj.placements === 'object' && !Array.isArray(obj.placements)) {
    const pl = obj.placements as Record<string, unknown>;
    const nextPlacements: NonNullable<AdminAdOverridesPayload['placements']> = {};
    if (typeof pl.showAppOpenAd === 'boolean') nextPlacements.showAppOpenAd = pl.showAppOpenAd;
    if (typeof pl.showBottomBanner === 'boolean') {
      nextPlacements.showBottomBanner = pl.showBottomBanner;
    }
    if (typeof pl.showDashboardInlineBanner === 'boolean') {
      nextPlacements.showDashboardInlineBanner = pl.showDashboardInlineBanner;
    }
    if (typeof pl.showSidebarBanner === 'boolean') {
      nextPlacements.showSidebarBanner = pl.showSidebarBanner;
    }
    if (typeof pl.showInterstitial === 'boolean') {
      nextPlacements.showInterstitial = pl.showInterstitial;
    }
    if (
      typeof pl.interstitialEveryTabSwitches === 'number' &&
      Number.isFinite(pl.interstitialEveryTabSwitches)
    ) {
      nextPlacements.interstitialEveryTabSwitches = Math.min(
        20,
        Math.max(1, Math.round(pl.interstitialEveryTabSwitches))
      );
    }
    if (
      typeof pl.interstitialCooldownSeconds === 'number' &&
      Number.isFinite(pl.interstitialCooldownSeconds)
    ) {
      nextPlacements.interstitialCooldownSeconds = Math.min(
        600,
        Math.max(10, Math.round(pl.interstitialCooldownSeconds))
      );
    }
    result.placements = nextPlacements;
  }

  if (
    obj.fallbackCreative &&
    typeof obj.fallbackCreative === 'object' &&
    !Array.isArray(obj.fallbackCreative)
  ) {
    const fc = obj.fallbackCreative as Record<string, unknown>;
    const sponsorName = cleanText(fc.sponsorName, 80);
    const headline = cleanText(fc.headline, 140);
    const description = cleanText(fc.description, 260);
    const ctaLabel = cleanText(fc.ctaLabel, 40);
    const targetUrl = cleanUrl(fc.targetUrl);
    const bannerImageUrl = cleanImageUrl(fc.bannerImageUrl);
    result.fallbackCreative = {
      ...(sponsorName !== undefined ? {sponsorName} : {}),
      ...(headline !== undefined ? {headline} : {}),
      ...(description !== undefined ? {description} : {}),
      ...(ctaLabel !== undefined ? {ctaLabel} : {}),
      ...(targetUrl !== undefined ? {targetUrl} : {}),
      ...(bannerImageUrl !== undefined ? {bannerImageUrl} : {}),
    };
  }

  return result;
}

function readStoredAdOverrides(): AdminAdOverridesPayload | null {
  try {
    if (!fs.existsSync(AD_SETTINGS_FILE)) return null;
    const raw = fs.readFileSync(AD_SETTINGS_FILE, 'utf8');
    return sanitizeOverrides(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function startServer() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const app = express();
  app.use(express.json({limit: '32kb'}));

  const configuredAppOrigin = (() => {
    const raw = process.env.APP_URL?.trim();
    if (!raw) return '';
    try {
      return new URL(raw).origin;
    } catch {
      return '';
    }
  })();

  const isTrustedApiOrigin = (origin: string, req: Request): boolean => {
    if (
      origin === 'capacitor://localhost' ||
      origin === 'https://localhost' ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    ) {
      return true;
    }
    if (configuredAppOrigin && origin === configuredAppOrigin) {
      return true;
    }
    const reqHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().trim();
    if (reqHost) {
      try {
        return new URL(origin).host === reqHost;
      } catch {
        return false;
      }
    }
    return false;
  };

  app.use(['/api/ad-settings', '/api/admin'], (req: Request, res: Response, next: NextFunction) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (origin && isTrustedApiOrigin(origin, req)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/admin/auth/status', (_req: Request, res: Response) => {
    const envPasscode = getEnvPasscode();
    const stored = readStoredCredential();
    res.json({
      configured: Boolean(envPasscode || stored),
      usingEnvPasscode: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/auth/claim', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'});
      return;
    }

    const email = normalizeAdminEmail(req.body?.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({error: 'সঠিক অ্যাডমিন ইমেইল দিন।'});
      return;
    }
    if (!isAllowedAdminEmail(email)) {
      res.status(403).json({
        error: 'অনুমোদিত অ্যাডমিন ইমেইল নয়। শুধুমাত্র নির্ধারিত অ্যাডমিন ইমেইল দিয়েই প্রবেশ করা যাবে।',
      });
      return;
    }

    if (getEnvPasscode() || readStoredCredential()) {
      res.status(409).json({error: 'অ্যাডমিন পাসওয়ার্ড ইতিমধ্যেই নির্ধারিত আছে।'});
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      res.status(400).json({error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
    const credential: StoredCredential = {salt, hash, createdAt: Date.now()};

    try {
      fs.writeFileSync(CREDENTIAL_FILE, JSON.stringify(credential), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch {
      res.status(409).json({error: 'অ্যাডমিন পাসওয়ার্ড ইতিমধ্যেই সেট করা হয়েছে।'});
      return;
    }

    res.json({
      token: signAdminToken(email),
      email,
      expiresInSec: Math.floor(SESSION_TTL_MS / 1000),
    });
  });

  app.post('/api/admin/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(ip)) {
      res.status(429).json({error: 'অনেকবার ভুল চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।'});
      return;
    }

    const email = normalizeAdminEmail(req.body?.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({error: 'সঠিক অ্যাডমিন ইমেইল দিন।'});
      return;
    }
    if (!isAllowedAdminEmail(email)) {
      res.status(403).json({
        error: 'অনুমোদিত অ্যাডমিন ইমেইল নয়। শুধুমাত্র নির্ধারিত অ্যাডমিন ইমেইল দিয়েই প্রবেশ করা যাবে।',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || passcode.length > 128) {
      res.status(400).json({error: 'সঠিক অ্যাডমিন পাসওয়ার্ড দিন।'});
      return;
    }

    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      if (!timingSafeTextEqual(passcode, envPasscode)) {
        res.status(401).json({error: 'ভুল অ্যাডমিন পাসওয়ার্ড।'});
        return;
      }
      res.json({
        token: signAdminToken(email),
        email,
        expiresInSec: Math.floor(SESSION_TTL_MS / 1000),
      });
      return;
    }

    const stored = readStoredCredential();
    if (!stored) {
      res.status(409).json({needsSetup: true, error: 'প্রথমে অ্যাডমিন পাসওয়ার্ড সেট করুন।'});
      return;
    }

    if (!verifyScryptPasscode(passcode, stored)) {
      res.status(401).json({error: 'ভুল অ্যাডমিন পাসওয়ার্ড।'});
      return;
    }

    res.json({
      token: signAdminToken(email),
      email,
      expiresInSec: Math.floor(SESSION_TTL_MS / 1000),
    });
  });

  app.get('/api/ad-settings', (_req: Request, res: Response) => {
    res.json({overrides: readStoredAdOverrides()});
  });

  app.put('/api/admin/ad-settings', requireAdminAuth, (req: Request, res: Response) => {
    const sanitized = sanitizeOverrides(req.body?.overrides);
    if (!sanitized) {
      res.status(400).json({error: 'অ্যাড কনফিগারেশন ফরম্যাট সঠিক নয়।'});
      return;
    }

    fs.writeFileSync(AD_SETTINGS_FILE, JSON.stringify(sanitized, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    res.json({ok: true, overrides: sanitized});
  });

  app.delete('/api/admin/ad-settings', requireAdminAuth, (_req: Request, res: Response) => {
    if (fs.existsSync(AD_SETTINGS_FILE)) {
      fs.unlinkSync(AD_SETTINGS_FILE);
    }
    res.json({ok: true});
  });

  const ttsCache = new Map<string, {buf: Buffer; ts: number}>();
  const TTS_CACHE_MAX = 320;
  const TTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

  app.get('/api/tts/:lang', async (req: Request, res: Response) => {
    const langParam = typeof req.params.lang === 'string' ? req.params.lang.trim().toLowerCase() : '';
    const lang = langParam === 'bn' || langParam === 'ar' ? langParam : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!lang || !q || q.length > 220) {
      res.status(400).json({error: 'Invalid TTS query'});
      return;
    }

    const cacheKey = `${lang}:${q}`;
    const cached = ttsCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < TTS_CACHE_TTL_MS) {
      ttsCache.delete(cacheKey);
      ttsCache.set(cacheKey, cached);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(cached.buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached.buf);
      return;
    }

    const ua =
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
    const encodedQ = encodeURIComponent(q);
    const urls = [
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${lang}&client=gtx&q=${encodedQ}`,
      `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodedQ}`,
    ];

    try {
      let buf: Buffer | null = null;
      for (const upstreamUrl of urls) {
        try {
          const upstream = await fetch(upstreamUrl, {
            headers: {'User-Agent': ua},
            referrerPolicy: 'no-referrer',
          });
          if (upstream.ok) {
            const candidate = Buffer.from(await upstream.arrayBuffer());
            if (candidate.length > 100) {
              buf = candidate;
              break;
            }
          }
        } catch {
          // try next client endpoint
        }
      }

      if (!buf) {
        res.status(502).json({error: 'TTS upstream failed'});
        return;
      }

      if (ttsCache.size >= TTS_CACHE_MAX) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey !== undefined) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, {buf, ts: Date.now()});

      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(buf.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).json({error: 'TTS proxy error'});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(DATA_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
