import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { CtaComponent } from './cta';

describe('CtaComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CtaComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders contact CTA without PrimeNG p-button', () => {
    const fixture = TestBed.createComponent(CtaComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('p-button')).toBeNull();
    expect(el.querySelector('.cta__actions a.p-button .pi-calendar')).toBeTruthy();
  });

  it('renders the CTA eyebrow pill', () => {
    const fixture = TestBed.createComponent(CtaComponent);
    fixture.detectChanges();
    const eyebrow = fixture.nativeElement.querySelector('.cta__eyebrow.mss-eyebrow');
    expect(eyebrow?.textContent).toMatch(/Ready when you are/i);
  });
});