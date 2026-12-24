import { describe, expect, it, vi } from 'vitest';

import type { SupabaseClient } from '@supabase/supabase-js';

import {
  fetchLoginUserByEmail,
  fetchUserTokenVersion,
  isMissingUsersTokenVersionColumn,
} from './user-token-version.js';

describe('user token_version pre-migration compatibility', () => {
  it('detects PostgREST missing-column errors', () => {
    expect(isMissingUsersTokenVersionColumn({ code: 'PGRST204', message: 'column missing' })).toBe(
      true,
    );
    expect(
      isMissingUsersTokenVersionColumn({
        code: '42703',
        message: 'column users.token_version does not exist',
      }),
    ).toBe(true);
    expect(isMissingUsersTokenVersionColumn({ code: '23505', message: 'duplicate' })).toBe(false);
  });

  it('treats missing token_version column as version 0 for session checks', async () => {
    const supabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: null,
              error: { code: 'PGRST204', message: 'token_version does not exist' },
            }),
          }),
        }),
      }),
    } as unknown as SupabaseClient;

    await expect(fetchUserTokenVersion(supabase, 'user-1')).resolves.toBe(0);
  });

  it('retries login without token_version when column is absent', async () => {
    const legacySelect = vi.fn(() => ({
      eq: () => ({
        maybeSingle: async () => ({
          data: {
            id: 'user-1',
            email: 'a@example.com',
            password_hash: 'hash',
            role: 'client',
            first_name: 'A',
            last_name: 'B',
            company_name: '',
            is_active: true,
          },
          error: null,
        }),
      }),
    }));

    const supabase = {
      from: () => ({
        select: (columns: string) => {
          if (columns.includes('token_version')) {
            return {
              eq: () => ({
                maybeSingle: async () => ({
                  data: null,
                  error: { code: 'PGRST204', message: 'token_version missing' },
                }),
              }),
            };
          }
          return legacySelect(columns);
        },
      }),
    } as unknown as SupabaseClient;

    const { data, error } = await fetchLoginUserByEmail(supabase, 'a@example.com');
    expect(error).toBeNull();
    expect(data?.['token_version']).toBe(0);
    expect(legacySelect).toHaveBeenCalled();
  });
});