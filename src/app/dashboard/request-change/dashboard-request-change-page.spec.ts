import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '@app/shared/services/auth.service';

import { DashboardRequestChangePageComponent } from './dashboard-request-change-page';

describe('DashboardRequestChangePageComponent', () => {
  let fixture: ComponentFixture<DashboardRequestChangePageComponent>;
  let http: HttpTestingController;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DashboardRequestChangePageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getStoredToken: () => 'token' } },
      ],
    });
    fixture = TestBed.createComponent(DashboardRequestChangePageComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  function fillAndSubmit(): void {
    const set = (name: string, value: string): void => {
      const field = element.querySelector<HTMLInputElement>(`[formControlName="${name}"]`)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    set('pageArea', 'Home page');
    set('details', 'Please change our hours to 9am.');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('shows success only after the server accepts the request', async () => {
    fillAndSubmit();
    expect(element.querySelector('.dashboard-form__success')).toBeNull();
    const call = http.expectOne('/api/client/portal-request');
    expect(call.request.body).toMatchObject({ kind: 'change', pageArea: 'Home page' });
    call.flush({ ok: true });
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    expect(element.querySelector('.dashboard-form__success')).not.toBeNull();
  });

  it('keeps the message and shows an error when sending fails', async () => {
    fillAndSubmit();
    http
      .expectOne('/api/client/portal-request')
      .flush({ error: 'x' }, { status: 502, statusText: 'Bad Gateway' });
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    expect(element.querySelector('.dashboard-form__success')).toBeNull();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('could not send');
    expect(element.querySelector('textarea')!.value).toContain('9am');
  });
});
