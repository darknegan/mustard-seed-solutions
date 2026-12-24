import type { PostgrestError } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

import { tokenVersionFromDbValue } from './jwt-session.js';

function postgrestErrorCode(error: PostgrestError | null | undefined): string | undefined {
  return typeof error?.code === 'string' ? error.code : undefined;
}

function postgrestErrorMessage(error: PostgrestError | null | undefined): string {
  return typeof error?.message === 'string' ? error.message : '';
}

/** True when production DB has not yet run the `users.token_version` migration. */
export function isMissingUsersTokenVersionColumn(error: PostgrestError | null | undefined): boolean {
  if (!error) {
    return false;
  }
  const code = postgrestErrorCode(error);
  if (code === 'PGRST204' || code === '42703') {
    return true;
  }
  const message = postgrestErrorMessage(error);
  return message.includes('token_version') && message.includes('does not exist');
}

export async function fetchUserTokenVersion(
  supabase: SupabaseClient,
  userId: string,
): Promise<number | null> {
  const { data, error } = await supabase
    .from('users')
    .select('token_version')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    if (isMissingUsersTokenVersionColumn(error)) {
      return 0;
    }
    return null;
  }
  if (!data) {
    return null;
  }
  return tokenVersionFromDbValue(data.token_version);
}

export interface UserActiveAndTokenVersion {
  readonly isActive: boolean;
  readonly tokenVersion: number;
}

export async function fetchUserActiveAndTokenVersion(
  supabase: SupabaseClient,
  userId: string,
): Promise<UserActiveAndTokenVersion | null> {
  const { data, error } = await supabase
    .from('users')
    .select('is_active, token_version')
    .eq('id', userId)
    .maybeSingle();

  if (error && isMissingUsersTokenVersionColumn(error)) {
    const { data: fallback, error: fallbackErr } = await supabase
      .from('users')
      .select('is_active')
      .eq('id', userId)
      .maybeSingle();
    if (fallbackErr || !fallback) {
      return null;
    }
    return {
      isActive: fallback.is_active !== false,
      tokenVersion: 0,
    };
  }

  if (error || !data) {
    return null;
  }

  return {
    isActive: data.is_active !== false,
    tokenVersion: tokenVersionFromDbValue(data.token_version),
  };
}

export const LOGIN_USER_COLUMNS_WITH_TOKEN_VERSION =
  'id, email, password_hash, role, first_name, last_name, company_name, is_active, token_version';

export const LOGIN_USER_COLUMNS_LEGACY =
  'id, email, password_hash, role, first_name, last_name, company_name, is_active';

export async function fetchLoginUserByEmail(
  supabase: SupabaseClient,
  email: string,
): Promise<{ data: Record<string, unknown> | null; error: PostgrestError | null }> {
  const withVersion = await supabase
    .from('users')
    .select(LOGIN_USER_COLUMNS_WITH_TOKEN_VERSION)
    .eq('email', email)
    .maybeSingle();

  if (!withVersion.error) {
    return withVersion;
  }

  if (!isMissingUsersTokenVersionColumn(withVersion.error)) {
    return withVersion;
  }

  const legacy = await supabase
    .from('users')
    .select(LOGIN_USER_COLUMNS_LEGACY)
    .eq('email', email)
    .maybeSingle();

  if (legacy.error || !legacy.data) {
    return legacy;
  }

  return {
    data: { ...legacy.data, token_version: 0 },
    error: null,
  };
}

export async function updateUserPasswordAndTokenVersion(
  supabase: SupabaseClient,
  userId: string,
  passwordHash: string,
  nextTokenVersion: number,
): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .update({ password_hash: passwordHash, token_version: nextTokenVersion })
    .eq('id', userId);

  if (!error) {
    return true;
  }

  if (!isMissingUsersTokenVersionColumn(error)) {
    console.error('users password/token_version update:', error);
    return false;
  }

  const { error: passwordOnlyErr } = await supabase
    .from('users')
    .update({ password_hash: passwordHash })
    .eq('id', userId);

  if (passwordOnlyErr) {
    console.error('users password update (no token_version column):', passwordOnlyErr);
    return false;
  }

  return true;
}