export const CONTACT_DELIVERY_EMAIL = 'drake@mustard-seed-solutions.com';

export const CONTACT_GENERIC_ERROR = 'Something went wrong. Please try again or email us directly.';

export const CONTACT_INVALID_REQUEST_ERROR = 'Invalid request.';

export const CONTACT_HONEYPOT_FIELD = 'companyWebsite';

export const CONTACT_INTEREST_OPTIONS = [
  'website-build',
  'audit',
  'care-plan',
  'general-question',
] as const;

export type ContactInterest = (typeof CONTACT_INTEREST_OPTIONS)[number];

export const CONTACT_INTEREST_LABELS: Record<ContactInterest, string> = {
  'website-build': 'Website Build',
  audit: '$500 Audit',
  'care-plan': 'Care Plan',
  'general-question': 'General Question',
};

export const CONTACT_MAX_NAME = 120;
export const CONTACT_MAX_EMAIL = 254;
export const CONTACT_MAX_BUSINESS = 160;
export const CONTACT_MAX_SUMMARY = 4000;

export interface ContactFormPayload {
  readonly name: string;
  readonly email: string;
  readonly business?: string;
  readonly interest: ContactInterest;
  readonly summary: string;
  readonly [CONTACT_HONEYPOT_FIELD]?: string;
}

export interface ParsedContactBody {
  readonly payload: ContactFormPayload;
  readonly honeypotValue: string;
}

export function parseContactJsonBody(body: unknown): ParsedContactBody | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }
  const record = body as Record<string, unknown>;
  return {
    payload: {
      name: typeof record.name === 'string' ? record.name : '',
      email: typeof record.email === 'string' ? record.email : '',
      business: typeof record.business === 'string' ? record.business : undefined,
      interest: typeof record.interest === 'string' ? (record.interest as ContactInterest) : ('' as ContactInterest),
      summary: typeof record.summary === 'string' ? record.summary : '',
      [CONTACT_HONEYPOT_FIELD]:
        typeof record[CONTACT_HONEYPOT_FIELD] === 'string' ? record[CONTACT_HONEYPOT_FIELD] : undefined,
    },
    honeypotValue:
      typeof record[CONTACT_HONEYPOT_FIELD] === 'string' ? record[CONTACT_HONEYPOT_FIELD].trim() : '',
  };
}

export function isValidContactEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateContactPayload(payload: ContactFormPayload): string[] {
  const errors: string[] = [];
  const name = payload.name.trim();
  const email = payload.email.trim().toLowerCase();
  const business = payload.business?.trim() ?? '';
  const summary = payload.summary.trim();

  if (!name) {
    errors.push('Name is required.');
  } else if (name.length > CONTACT_MAX_NAME) {
    errors.push(`Name must be ${CONTACT_MAX_NAME} characters or fewer.`);
  }

  if (!email) {
    errors.push('Email is required.');
  } else if (!isValidContactEmail(email) || email.length > CONTACT_MAX_EMAIL) {
    errors.push('Enter a valid email address.');
  }

  if (business.length > CONTACT_MAX_BUSINESS) {
    errors.push(`Business or organization must be ${CONTACT_MAX_BUSINESS} characters or fewer.`);
  }

  if (!payload.interest || !CONTACT_INTEREST_OPTIONS.includes(payload.interest)) {
    errors.push('Select what you are interested in.');
  }

  if (!summary) {
    errors.push('Project summary is required.');
  } else if (summary.length > CONTACT_MAX_SUMMARY) {
    errors.push(`Project summary must be ${CONTACT_MAX_SUMMARY} characters or fewer.`);
  }

  return errors;
}

export function sanitizeContactPayload(payload: ContactFormPayload): {
  name: string;
  email: string;
  business: string;
  interest: ContactInterest;
  summary: string;
} {
  return {
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    business: payload.business?.trim() ?? '',
    interest: payload.interest,
    summary: payload.summary.trim(),
  };
}

export function stripCrLf(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildContactEmailHtml(data: {
  name: string;
  email: string;
  business: string;
  interest: ContactInterest;
  summary: string;
}): string {
  const interestLabel = CONTACT_INTEREST_LABELS[data.interest];
  return buildEmailTableHtml([
    ['Name', data.name],
    ['Email', data.email],
    ['Business / organization', data.business || '—'],
    ['Interest', interestLabel],
    ['Summary', data.summary],
  ]);
}

/** Renders label/value rows as the branded notification email. All values are escaped. */
export function buildEmailTableHtml(rows: readonly (readonly [string, string])[]): string {
  const bodyRows = rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="padding:8px 12px 8px 0;color:#8da0bf;">${escapeHtml(label)}</th><td style="padding:8px 0;color:#f5f9ff;">${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('');

  return `<!DOCTYPE html><html><body style="font-family:Inter,Arial,sans-serif;background:#070b14;color:#f5f9ff;padding:24px;"><table style="max-width:560px;">${bodyRows}</table></body></html>`;
}

export function buildContactEmailSubject(data: { name: string; interest: ContactInterest }): string {
  const interestLabel = CONTACT_INTEREST_LABELS[data.interest];
  const safeName = stripCrLf(data.name).slice(0, 80);
  return `Consultation request — ${interestLabel} — ${safeName}`;
}