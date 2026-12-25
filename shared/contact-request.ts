import {
  isAllowedSiteOrigin,
  requestHostnameFromUrl,
} from './password-reset.js';

/**
 * Contact POSTs must hit an allowlisted Worker hostname and, when present,
 * a matching Origin header (same rules as password-reset site origins).
 */
export function isAllowedContactRequest(request: Request): boolean {
  const requestHostname = requestHostnameFromUrl(request.url);
  if (!requestHostname) {
    return false;
  }

  let requestOrigin: string;
  try {
    requestOrigin = new URL(request.url).origin;
  } catch {
    return false;
  }

  if (!isAllowedSiteOrigin(requestOrigin, requestHostname)) {
    return false;
  }

  const originHeader = request.headers.get('Origin')?.trim();
  if (originHeader && !isAllowedSiteOrigin(originHeader, requestHostname)) {
    return false;
  }

  return true;
}