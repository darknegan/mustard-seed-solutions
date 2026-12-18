import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '@app/shared/services/auth.service';
import { TodosService } from '@app/shared/services/todos.service';

import { DashboardPageComponent } from './dashboard-page';

describe('DashboardPageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPageComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              role: 'admin',
              firstName: 'A',
              lastName: 'B',
              email: 'admin@example.com',
            }),
            signOut: () => undefined,
          },
        },
        {
          provide: TodosService,
          useValue: {
            openCount: () => 2,
            fetchSummary: () => Promise.resolve(),
          },
        },
      ],
    }).compileComponents();
  });

  it('exposes seven admin nav tabs without a fixed four-column tabbar class in template', () => {
    const fixture = TestBed.createComponent(DashboardPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    expect(component['navItems']().length).toBe(7);
    const tabbar = fixture.nativeElement.querySelector('.dashboard__tabbar');
    expect(tabbar).toBeTruthy();
    expect(tabbar.querySelectorAll('a').length).toBe(7);
  });
});