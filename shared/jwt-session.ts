/** JWT `tokenVersion` claim; missing/invalid → 0 for backward-compatible invalidation after reset. */
export function readTokenVersionFromPayload(payload: Record<string, unknown>): number {
  const version = payload['tokenVersion'];
  if (typeof version === 'number' && Number.isInteger(version) && version >= 0) {
    return version;
  }
  return 0;
}

export function jwtMatchesStoredTokenVersion(jwtVersion: number, storedVersion: number): boolean {
  const stored = Number.isInteger(storedVersion) && storedVersion >= 0 ? storedVersion : 0;
  return jwtVersion === stored;
}