import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { HeroComponent } from './hero';

describe('HeroComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HeroComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('does not render autofocus on the primary CTA', () => {
    const fixture = TestBed.createComponent(HeroComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const primaryCta = el.querySelector('.hero__ctas .mss-btn-primary');
    expect(primaryCta).toBeTruthy();
    expect(primaryCta?.hasAttribute('autofocus')).toBe(false);
    expect(el.querySelector('p-button')).toBeNull();
  });
});