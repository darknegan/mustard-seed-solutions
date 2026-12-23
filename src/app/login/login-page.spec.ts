import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AuthService } from '@app/shared/services/auth.service';

import { LoginPageComponent } from './login-page';

describe('LoginPageComponent', () => {
  const authMock: Pick<AuthService, 'requestPasswordReset'> & {
    requestPasswordReset: ReturnType<typeof vi.fn>;
  } = {
    requestPasswordReset: vi.fn(() =>
      Promise.resolve('If an account exists for that email, we sent a password reset link.'),
    ),
  };

  beforeEach(async () => {
    authMock.requestPasswordReset.mockClear();

    await TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: authMock }],
    }).compileComponents();
  });

  it('requests a password reset with generic confirmation copy', async () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    (el.querySelector('.login-card__text-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const emailInput = el.querySelector('input[type="email"]') as HTMLInputElement;
    emailInput.value = 'client@example.com';
    emailInput.dispatchEvent(new Event('input'));
    emailInput.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(authMock.requestPasswordReset).toHaveBeenCalledWith('client@example.com');
    expect(el.querySelector('.login-card__success')?.textContent).toMatch(/If an account exists/i);
  });

  it('keeps the forgot-password control outside the password label', () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const forgotBtn = el.querySelector('.login-card__text-button');
    expect(forgotBtn?.textContent).toContain('Forgot password?');
    expect(el.querySelector('label')?.contains(forgotBtn!)).toBe(false);
  });
});