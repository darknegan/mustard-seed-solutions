/** Client portal "Request a change" and "Report an issue" submissions. */
export const PORTAL_REQUEST_MAX_SHORT = 300;
export const PORTAL_REQUEST_MAX_DETAILS = 4000;
export const PORTAL_REQUEST_MIN_DETAILS = 12;

export interface PortalChangeRequest {
  readonly kind: 'change';
  readonly updateType: string;
  readonly pageArea: string;
  readonly details: string;
  readonly timing: string;
}

export interface PortalIssueReport {
  readonly kind: 'issue';
  readonly pageUrl: string;
  readonly issueType: string;
  readonly device: string;
  readonly details: string;
}

export type PortalRequest = PortalChangeRequest | PortalIssueReport;

/** Returns the trimmed request, or null when any field is missing, too short or too long. */
export function parsePortalRequest(body: unknown): PortalRequest | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }
  const record = body as Record<string, unknown>;
  const read = (key: string, min: number, max: number): string | null => {
    const raw = record[key];
    const value = typeof raw === 'string' ? raw.trim() : '';
    return value.length >= min && value.length <= max ? value : null;
  };

  const details = read('details', PORTAL_REQUEST_MIN_DETAILS, PORTAL_REQUEST_MAX_DETAILS);
  if (details === null) {
    return null;
  }

  if (record['kind'] === 'change') {
    const updateType = read('updateType', 1, PORTAL_REQUEST_MAX_SHORT);
    const pageArea = read('pageArea', 2, PORTAL_REQUEST_MAX_SHORT);
    const timing = read('timing', 1, PORTAL_REQUEST_MAX_SHORT);
    if (updateType === null || pageArea === null || timing === null) {
      return null;
    }
    return { kind: 'change', updateType, pageArea, details, timing };
  }

  if (record['kind'] === 'issue') {
    const pageUrl = read('pageUrl', 2, PORTAL_REQUEST_MAX_SHORT);
    const issueType = read('issueType', 1, PORTAL_REQUEST_MAX_SHORT);
    const device = read('device', 1, PORTAL_REQUEST_MAX_SHORT);
    if (pageUrl === null || issueType === null || device === null) {
      return null;
    }
    return { kind: 'issue', pageUrl, issueType, device, details };
  }

  return null;
}
