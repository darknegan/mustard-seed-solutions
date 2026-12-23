import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '@app/shared/services/auth.service';

import { NavComponent } from './nav';

describe('NavComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isLoggedIn: () => false },
        },
      ],
    }).compileComponents();
  });

  it('closes the mobile drawer on Escape and returns focus to the menu toggle', () => {
    const fixture = TestBed.createComponent(NavComponent);
    fixture.detectChanges();

    const toggle: HTMLButtonElement = fixture.nativeElement.querySelector('.nav__menu-btn');
    toggle.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.nav__mobile.is-open')).toBeTruthy();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.nav__mobile.is-open')).toBeFalsy();
    expect(document.activeElement).toBe(toggle);
  });
});