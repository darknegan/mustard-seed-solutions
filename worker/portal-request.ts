import type { SupabaseClient } from '@supabase/supabase-js';

import { buildEmailTableHtml, CONTACT_GENERIC_ERROR, stripCrLf } from '../shared/contact-form.js';
import { createPruningRateLimitStore } from '../shared/contact-rate-limit.js';
import { parsePortalRequest, type PortalRequest } from '../shared/portal-request.js';
import { type ContactRouteEnv, sendContactEmail } from './contact.js';

type JsonResponder = (data: unknown, status?: number) => Response;

const PORTAL_REQUEST_RATE_LIMIT = { windowMs: 15 * 60 * 1000, maxRequests: 10 };
const portalRequestRateLimitStore = createPruningRateLimitStore();

interface PortalRequestClient {
  readonly name: string;
  readonly email: string;
  readonly company: string;
}

function buildPortalRequestEmail(
  request: PortalRequest,
  client: PortalRequestClient,
): { subject: string; html: string } {
  const from = stripCrLf(client.company || client.name || client.email).slice(0, 80);
  const clientRows = [
    ['Client', client.name || '—'],
    ['Company', client.company || '—'],
    ['Email', client.email],
  ] as const;

  if (request.kind === 'change') {
    return {
      subject: `Change request — ${from}`,
      html: buildEmailTableHtml([
        ...clientRows,
        ['Type', request.updateType],
        ['Page or section', request.pageArea],
        ['Needed', request.timing],
        ['Details', request.details],
      ]),
    };
  }

  return {
    subject: `Issue report — ${from}`,
    html: buildEmailTableHtml([
      ...clientRows,
      ['Where', request.pageUrl],
      ['Problem', request.issueType],
      ['Device', request.device],
      ['Details', request.details],
    ]),
  };
}

/** Emails a signed-in client's change request or issue report. The caller has verified `userId`. */
export async function handlePortalRequestPost(
  request: Request,
  env: ContactRouteEnv,
  supabase: SupabaseClient,
  userId: string,
  json: JsonResponder,
): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body.' }, 400);
  }

  const parsed = parsePortalRequest(body);
  if (!parsed) {
    return json({ error: 'Please check the form and try again.' }, 400);
  }

  if (!env.RESEND_API_KEY?.trim() || !env.PASSWORD_RESET_FROM_EMAIL?.trim()) {
    console.error('[portal-request] email is not configured; request was not sent.');
    return json({ error: CONTACT_GENERIC_ERROR }, 503);
  }

  const rate = portalRequestRateLimitStore.check(userId, PORTAL_REQUEST_RATE_LIMIT);
  if (!rate.allowed) {
    return json(
      {
        error: 'You have sent several requests in a row. Please wait a few minutes and try again.',
      },
      429,
    );
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('email, first_name, last_name, company_name, is_active')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    console.error('[portal-request] user lookup:', error);
    return json({ error: CONTACT_GENERIC_ERROR }, 500);
  }
  if (!user || user.is_active === false) {
    return json({ error: 'This account is not active.' }, 403);
  }

  const email = user.email as string;
  const message = buildPortalRequestEmail(parsed, {
    name: `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim(),
    email,
    company: ((user.company_name as string | null) ?? '').trim(),
  });

  try {
    await sendContactEmail(env, { ...message, replyTo: email });
  } catch (err) {
    console.error('[portal-request] email failed:', err);
    return json({ error: CONTACT_GENERIC_ERROR }, 502);
  }

  return json({ ok: true }, 201);
}

export function clearPortalRequestRateLimitForTests(): void {
  portalRequestRateLimitStore.clear();
}
