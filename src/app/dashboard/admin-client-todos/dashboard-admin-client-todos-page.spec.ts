import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '@app/shared/services/auth.service';

import { DashboardAdminClientTodosPageComponent } from './dashboard-admin-client-todos-page';

describe('DashboardAdminClientTodosPageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardAdminClientTodosPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { accessToken: () => null } },
      ],
    }).compileComponents();
  });

  it('renders brand primary buttons in the admin template', () => {
    const fixture = TestBed.createComponent(DashboardAdminClientTodosPageComponent);
    fixture.detectChanges();
    const html = fixture.nativeElement.innerHTML;
    expect(html).toContain('mss-btn-primary');
    expect(html).toContain('Load tasks');
  });
});