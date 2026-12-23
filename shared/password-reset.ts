import type { SupabaseClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

export const PASSWORD_RESET_GENERIC_MESSAGE =
  'If an account exists for that email, we sent a password reset link.';

export const PASSWORD_RESET_SUCCESS_MESSAGE = 'Your password has been updated. You can sign in now.';

/** Production site origins allowed for password-reset links (never trust Origin/Referer headers). */
export const ALLOWED_SITE_ORIGINS: readonly string[] = [
  'https://mustard-seed-solutions.com',
  'https://www.mustard-seed-solutions.com',
];

const TOKEN_BYTES = 32;
const RESET_TTL_MS = 60 * 60 * 1000;

export function isLocalDevHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

export function normalizeOrigin(origin: string): string | null {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function isAllowedSiteOrigin(origin: string): boolean {
  const normalized = normalizeOrigin(origin);
  if (!normalized) {
    return false;
  }
  if (ALLOWED_SITE_ORIGINS.includes(normalized)) {
    return true;
  }
  try {
    const { hostname } = new URL(normalized);
    return isLocalDevHostname(hostname);
  } catch {
    return false;
  }
}

/**
 * Chooses the reset-link base URL from configured SITE_URL or the Worker request URL hostname.
 * Does not use Origin, Referer, or Host headers from untrusted clients for redirect targets.
 */
export function resolvePasswordResetOrigin(requestUrl: string, siteUrlEnv: string | undefined): string {
  if (siteUrlEnv) {
    const configured = normalizeOrigin(siteUrlEnv.trim());
    if (configured && isAllowedSiteOrigin(configured)) {
      return configured;
    }
  }

  try {
    const req = new URL(requestUrl);
    if (isLocalDevHostname(req.hostname)) {
      return req.origin;
    }
    const httpsOrigin = `https://${req.hostname}`;
    if (isAllowedSiteOrigin(httpsOrigin)) {
      return httpsOrigin;
    }
  } catch {
    // fall through
  }

  return ALLOWED_SITE_ORIGINS[0];
}

export function buildResetLink(origin: string, rawToken: string): string {
  const base = origin.replace(/\/$/, '');
  return `${base}/reset-password?token=${encodeURIComponent(rawToken)}`;
}

export function parseJsonObject(body: unknown): object | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }
  return body;
}

function readStringField(obj: object, key: string): string | undefined {
  const value = Reflect.get(obj, key);
  return typeof value === 'string' ? value : undefined;
}

export interface ForgotPasswordInput {
  readonly email: string;
}

export function parseForgotPasswordBody(body: unknown): ForgotPasswordInput | null {
  const obj = parseJsonObject(body);
  if (!obj) {
    return null;
  }
  const email = readStringField(obj, 'email');
  if (email === undefined) {
    return null;
  }
  return { email: email.trim().toLowerCase() };
}

export interface ResetPasswordInput {
  readonly token: string;
  readonly password: string;
}

export function parseResetPasswordBody(body: unknown): ResetPasswordInput | null {
  const obj = parseJsonObject(body);
  if (!obj) {
    return null;
  }
  const token = readStringField(obj, 'token');
  const password = readStringField(obj, 'password');
  if (token === undefined || password === undefined) {
    return null;
  }
  if (token.trim().length < 16 || password.length < 8) {
    return null;
  }
  return { token: token.trim(), password };
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function generateResetToken(): { raw: string; hash: string } {
  const bytes = new Uint8Array(TOKEN_BYTES);
  crypto.getRandomValues(bytes);
  const raw = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return bcrypt.hashSync(raw, 10);
}

export async function verifyTokenHash(raw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(raw, hash);
}

export interface PasswordResetDependencies {
  readonly supabase: SupabaseClient;
  readonly now?: Date;
  readonly sendEmail?: (payload: { to: string; subject: string; html: string }) => Promise<void>;
  readonly logDevResetLink?: (link: string) => void;
}

export async function requestPasswordReset(
  deps: PasswordResetDependencies,
  input: ForgotPasswordInput,
  resetOrigin: string,
): Promise<void> {
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return;
  }

  const { data: user } = await deps.supabase.from('users').select('id, email').eq('email', email).maybeSingle();
  if (!user) {
    return;
  }

  const { raw, hash } = generateResetToken();
  const now = deps.now ?? new Date();
  const expiresAt = new Date(now.getTime() + RESET_TTL_MS).toISOString();

  await deps.supabase.from('password_reset_tokens').delete().eq('user_id', user.id);

  const { error: insertError } = await deps.supabase.from('password_reset_tokens').insert({
    user_id: user.id,
    token_hash: hash,
    expires_at: expiresAt,
  });

  if (insertError) {
    console.error('password_reset_tokens insert:', insertError);
    return;
  }

  const link = buildResetLink(resetOrigin, raw);
  const html = `<p>You requested a password reset for your Mustard Seed Solutions client portal.</p><p><a href="${link}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p><p>This link expires in one hour.</p>`;

  if (deps.sendEmail) {
    try {
      await deps.sendEmail({
        to: user.email as string,
        subject: 'Reset your Mustard Seed Solutions password',
        html,
      });
    } catch (err) {
      console.error('password reset email failed:', err);
    }
  } else if (deps.logDevResetLink) {
    deps.logDevResetLink(link);
  }
}

export async function completePasswordReset(
  deps: PasswordResetDependencies,
  input: ResetPasswordInput,
): Promise<'ok' | 'invalid'> {
  const now = deps.now ?? new Date();

  const { data: rows, error } = await deps.supabase
    .from('password_reset_tokens')
    .select('id, user_id, token_hash, expires_at')
    .is('used_at', null)
    .gt('expires_at', now.toISOString())
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !rows?.length) {
    return 'invalid';
  }

  let matchRow: (typeof rows)[number] | null = null;
  for (const row of rows) {
    const hash = row.token_hash as string;
    if (await verifyTokenHash(input.token, hash)) {
      matchRow = row;
      break;
    }
  }

  if (!matchRow) {
    return 'invalid';
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const { error: userErr } = await deps.supabase
    .from('users')
    .update({ password_hash: passwordHash })
    .eq('id', matchRow.user_id as string);

  if (userErr) {
    console.error('password reset user update:', userErr);
    return 'invalid';
  }

  await deps.supabase
    .from('password_reset_tokens')
    .update({ used_at: now.toISOString() })
    .eq('id', matchRow.id as string);

  await deps.supabase.from('password_reset_tokens').delete().eq('user_id', matchRow.user_id as string);

  return 'ok';
}