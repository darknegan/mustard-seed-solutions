import { clientIpFromRequest } from '../shared/auth-rate-limit.js';
import {
  buildContactEmailHtml,
  buildContactEmailSubject,
  CONTACT_DELIVERY_EMAIL,
  CONTACT_GENERIC_ERROR,
  CONTACT_INVALID_REQUEST_ERROR,
  parseContactJsonBody,
  sanitizeContactPayload,
  validateContactPayload,
} from '../shared/contact-form.js';
import { checkContactRateLimit, contactRateLimitStore } from '../shared/contact-rate-limit.js';
import { isAllowedContactRequest } from '../shared/contact-request.js';
export interface ContactRouteEnv {
  RESEND_API_KEY?: string;
  PASSWORD_RESET_FROM_EMAIL?: string;
}

type JsonResponder = (data: unknown, status?: number) => Response;

export async function sendContactEmail(
  env: ContactRouteEnv,
  payload: { subject: string; html: string; replyTo: string },
): Promise<void> {
  const from =
    env.PASSWORD_RESET_FROM_EMAIL?.trim() ||
    'Mustard Seed Solutions <portal@mustard-seed-solutions.com>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [CONTACT_DELIVERY_EMAIL],
      reply_to: payload.replyTo,
      subject: payload.subject,
      html: payload.html,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('[contact] Resend error', res.status, text.slice(0, 200));
    throw new Error('resend_failed');
  }
}

export async function handleContactPost(
  request: Request,
  env: ContactRouteEnv,
  json: JsonResponder,
): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed.' }, 405);
  }

  if (!isAllowedContactRequest(request)) {
    return json({ error: 'Forbidden.' }, 403);
  }

  if (!env.RESEND_API_KEY?.trim() || !env.PASSWORD_RESET_FROM_EMAIL?.trim()) {
    return json({ error: CONTACT_GENERIC_ERROR }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: CONTACT_INVALID_REQUEST_ERROR }, 400);
  }

  const parsed = parseContactJsonBody(body);
  if (!parsed) {
    return json({ error: CONTACT_INVALID_REQUEST_ERROR }, 400);
  }

  if (parsed.honeypotValue) {
    return json({ ok: true });
  }

  const validationErrors = validateContactPayload(parsed.payload);
  if (validationErrors.length > 0) {
    return json({ error: validationErrors[0] }, 400);
  }

  const ip = clientIpFromRequest(request);
  const rate = checkContactRateLimit(ip);
  if (!rate.allowed) {
    return new Response(JSON.stringify({ error: CONTACT_GENERIC_ERROR }), {
      status: 429,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'Retry-After': String(rate.retryAfterSeconds),
      },
    });
  }

  const data = sanitizeContactPayload(parsed.payload);

  try {
    await sendContactEmail(env, {
      subject: buildContactEmailSubject({ name: data.name, interest: data.interest }),
      html: buildContactEmailHtml(data),
      replyTo: data.email,
    });
  } catch {
    return json({ error: CONTACT_GENERIC_ERROR }, 500);
  }

  return json({ ok: true });
}

export function clearContactRateLimitForTests(): void {
  contactRateLimitStore.clear();
}