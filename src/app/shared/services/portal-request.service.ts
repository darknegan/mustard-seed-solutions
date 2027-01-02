import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AuthService } from '@app/shared/services/auth.service';

import type { PortalRequest } from '../../../../shared/portal-request';

const SESSION_ENDED = 'Your session has ended. Copy your message, sign in again, and resend it.';
const SEND_FAILED =
  'We could not send this. Please try again or email drake@mustard-seed-solutions.com.';

@Injectable({ providedIn: 'root' })
export class PortalRequestService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  /** Resolves to an empty string once the email is sent, otherwise to a message for the client. */
  async send(request: PortalRequest): Promise<string> {
    const token = this.auth.getStoredToken();
    if (!token) {
      return SESSION_ENDED;
    }
    try {
      await firstValueFrom(
        this.http.post<{ ok: boolean }>('/api/client/portal-request', request, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      return '';
    } catch (err: unknown) {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 401) {
          return SESSION_ENDED;
        }
        if ([400, 403, 429].includes(err.status) && typeof err.error?.error === 'string') {
          return err.error.error;
        }
      }
      return SEND_FAILED;
    }
  }
}
