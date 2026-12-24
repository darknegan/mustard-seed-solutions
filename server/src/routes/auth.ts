import { Router, type Request, type Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import {
  completePasswordReset,
  PASSWORD_RESET_GENERIC_MESSAGE,
  PASSWORD_RESET_SUCCESS_MESSAGE,
  parseForgotPasswordBody,
  parseResetPasswordBody,
  requestPasswordReset,
  isLocalDevHostname,
  resolvePasswordResetOrigin,
  shouldLogDevResetLink,
} from '../../../shared/password-reset.js';

import {
  AUTH_RATE_LIMIT_ERROR_MESSAGE,
  checkAuthRouteRateLimit,
  clientIpFromExpress,
} from '../../../shared/auth-rate-limit.js';
import { jwtMatchesStoredTokenVersion, readTokenVersionFromPayload } from '../../../shared/jwt-session.js';

import { env } from '../config/env.js';
import { getSupabase } from '../config/supabase.js';

const SALT_ROUNDS = 12;
const TOKEN_EXPIRY = '7d';

export const authRouter = Router();

// ── Validation chains ──────────────────────────────────────

const signupValidation = [
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
  body('firstName').trim().notEmpty().withMessage('First name is required.'),
  body('lastName').trim().notEmpty().withMessage('Last name is required.'),
  body('companyName').optional().trim(),
  body('phone').optional().trim(),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

// ── Helpers ────────────────────────────────────────────────

function createToken(user: { id: string; email: string; role: string; tokenVersion: number }): string {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role, tokenVersion: user.tokenVersion },
    env.jwtSecret,
    { expiresIn: TOKEN_EXPIRY },
  );
}

function respondAuthRateLimited(res: Response, retryAfterSeconds: number): void {
  res.setHeader('Retry-After', String(retryAfterSeconds));
  res.status(429).json({ error: AUTH_RATE_LIMIT_ERROR_MESSAGE });
}

function handleValidationErrors(req: Request, res: Response): boolean {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return true;
  }
  return false;
}

// ── POST /api/auth/signup ──────────────────────────────────

authRouter.post('/signup', signupValidation, async (req: Request, res: Response): Promise<void> => {
  if (handleValidationErrors(req, res)) return;

  const { email, password, firstName, lastName, companyName, phone } = req.body as {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    companyName?: string;
    phone?: string;
  };

  const supabase = getSupabase();

  // Check if user already exists
  const { data: existing } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const { data: newUser, error } = await supabase
    .from('users')
    .insert({
      email,
      password_hash: passwordHash,
      first_name: firstName,
      last_name: lastName,
      company_name: companyName ?? '',
      phone: phone ?? '',
    })
    .select('id, email, role, first_name, last_name, company_name')
    .single();

  if (error || !newUser) {
    console.error('Supabase insert error:', error);
    res.status(500).json({ error: 'Could not create account. Please try again.' });
    return;
  }

  const token = createToken({
    id: newUser.id,
    email: newUser.email,
    role: newUser.role,
    tokenVersion: 0,
  });

  res.status(201).json({
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.first_name,
      lastName: newUser.last_name,
      companyName: newUser.company_name,
      role: newUser.role,
    },
  });
});

// ── POST /api/auth/login ───────────────────────────────────

authRouter.post('/login', loginValidation, async (req: Request, res: Response): Promise<void> => {
  if (handleValidationErrors(req, res)) return;

  const loginLimit = checkAuthRouteRateLimit('login', clientIpFromExpress(req));
  if (!loginLimit.allowed) {
    respondAuthRateLimited(res, loginLimit.retryAfterSeconds);
    return;
  }

  const { email, password } = req.body as { email: string; password: string };

  const supabase = getSupabase();

  const { data: user, error } = await supabase
    .from('users')
    .select(
      'id, email, password_hash, role, first_name, last_name, company_name, is_active, token_version',
    )
    .eq('email', email)
    .maybeSingle();

  if (error || !user) {
    const isProd = process.env['NODE_ENV'] === 'production';
    if (error) {
      console.error('[auth/login] Supabase:', error.message, error.code, error.details ?? '');
    } else {
      console.warn(
        '[auth/login] No user row for this email' +
          (isProd ? '.' : ` (normalized): ${email}`),
      );
    }
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (!user.is_active) {
    res.status(403).json({ error: 'This account has been deactivated.' });
    return;
  }

  const passwordMatch = await bcrypt.compare(password, user.password_hash);

  if (!passwordMatch) {
    console.warn('[auth/login] Password does not match stored hash for user id:', user.id);
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const tokenVersion =
    typeof user.token_version === 'number' && Number.isInteger(user.token_version)
      ? user.token_version
      : 0;

  const token = createToken({
    id: user.id,
    email: user.email,
    role: user.role,
    tokenVersion,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      companyName: user.company_name,
      role: user.role,
    },
  });
});

// ── GET /api/auth/me (protected) ───────────────────────────

authRouter.get('/me', async (req: Request, res: Response): Promise<void> => {
  const authHeader = req.headers['authorization'];

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Not authenticated.' });
    return;
  }

  let payload: { userId: string } & Record<string, unknown>;
  try {
    payload = jwt.verify(authHeader.slice(7), env.jwtSecret) as { userId: string } & Record<
      string,
      unknown
    >;
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const supabase = getSupabase();

  const jwtVersion = readTokenVersionFromPayload(payload);
  const { data: versionRow, error: versionErr } = await supabase
    .from('users')
    .select('token_version')
    .eq('id', payload.userId)
    .maybeSingle();

  if (versionErr || !versionRow) {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const storedVersion =
    typeof versionRow.token_version === 'number' && Number.isInteger(versionRow.token_version)
      ? versionRow.token_version
      : 0;

  if (!jwtMatchesStoredTokenVersion(jwtVersion, storedVersion)) {
    res.status(401).json({ error: 'Invalid or expired token.' });
    return;
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, first_name, last_name, company_name, phone, avatar_url, role, is_active, created_at')
    .eq('id', payload.userId)
    .single();

  if (error || !user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  res.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      companyName: user.company_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
    },
  });
});

async function sendPasswordResetEmail(payload: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  if (!env.resendApiKey) {
    console.warn('[auth/forgot-password] RESEND_API_KEY not set; email not sent.');
    return;
  }

  const from =
    env.passwordResetFromEmail || 'Mustard Seed Solutions <portal@mustard-seed-solutions.com>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Resend error ${res.status}: ${text.slice(0, 200)}`);
  }
}

authRouter.post('/forgot-password', async (req: Request, res: Response): Promise<void> => {
  const parsed = parseForgotPasswordBody(req.body);
  if (!parsed) {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  const forgotLimit = checkAuthRouteRateLimit('forgot', clientIpFromExpress(req));
  if (!forgotLimit.allowed) {
    respondAuthRateLimited(res, forgotLimit.retryAfterSeconds);
    return;
  }

  const syntheticRequestUrl = env.siteUrl
    ? `${env.siteUrl.replace(/\/$/, '')}/api/auth/forgot-password`
    : `http://${req.hostname}:${env.port}/api/auth/forgot-password`;

  const resetOrigin = resolvePasswordResetOrigin(syntheticRequestUrl, env.siteUrl || undefined);
  const supabase = getSupabase();
  const allowDevResetLinkLog = shouldLogDevResetLink(syntheticRequestUrl);

  if (!env.resendApiKey && !allowDevResetLinkLog) {
    console.warn('[auth/forgot-password] RESEND_API_KEY not set; reset email was not sent.');
  }

  await requestPasswordReset(
    {
      supabase,
      sendEmail: env.resendApiKey ? sendPasswordResetEmail : undefined,
      logDevResetLink: allowDevResetLinkLog
        ? (link) => {
            if (isLocalDevHostname(req.hostname)) {
              console.info(
                '[auth/forgot-password] Dev reset link (local, no RESEND_API_KEY):',
                link,
              );
            }
          }
        : undefined,
    },
    parsed,
    resetOrigin,
  );

  res.json({ message: PASSWORD_RESET_GENERIC_MESSAGE });
});

authRouter.post('/reset-password', async (req: Request, res: Response): Promise<void> => {
  const parsed = parseResetPasswordBody(req.body);
  if (!parsed) {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  const resetLimit = checkAuthRouteRateLimit('reset', clientIpFromExpress(req));
  if (!resetLimit.allowed) {
    respondAuthRateLimited(res, resetLimit.retryAfterSeconds);
    return;
  }

  const supabase = getSupabase();
  const outcome = await completePasswordReset({ supabase }, parsed);

  if (outcome === 'invalid') {
    res.status(400).json({ error: 'This reset link is invalid or has expired.' });
    return;
  }

  res.json({ message: PASSWORD_RESET_SUCCESS_MESSAGE });
});
