import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '@app/shared/services/auth.service';

@Component({
  selector: 'app-reset-password-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ButtonModule],
  templateUrl: './reset-password-page.html',
  styleUrl: './reset-password-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPasswordPageComponent {
  private static readonly fallbackError = 'Something went wrong. Please try again.';

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly token = signal('');

  protected readonly form = this.fb.group(
    {
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: (group) => {
        const password = group.get('password')?.value ?? '';
        const confirm = group.get('confirmPassword')?.value ?? '';
        return password === confirm ? null : { passwordMismatch: true };
      },
    },
  );

  constructor() {
    const raw = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    this.token.set(raw);
    if (!raw) {
      this.errorMessage.set('This reset link is invalid or has expired.');
    }
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || !this.token()) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    try {
      const { password } = this.form.getRawValue();
      const message = await this.auth.resetPassword(this.token(), password);
      this.successMessage.set(message);
    } catch (err) {
      this.errorMessage.set(this.resolveError(err));
    } finally {
      this.loading.set(false);
    }
  }

  private resolveError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      const body = err.error;
      if (typeof body === 'object' && body !== null && typeof Reflect.get(body, 'error') === 'string') {
        return Reflect.get(body, 'error') as string;
      }
    }
    return ResetPasswordPageComponent.fallbackError;
  }
}