import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { PrivacyPageComponent } from '@app/privacy/privacy-page';
import { TermsPageComponent } from '@app/terms/terms-page';

import { FooterComponent } from './footer';

describe('FooterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [
        provideRouter([
          { path: 'privacy', component: PrivacyPageComponent },
          { path: 'terms', component: TermsPageComponent },
        ]),
      ],
    }).compileComponents();
  });

  it('links Privacy and Terms to real routes', () => {
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const privacy = el.querySelector('a.footer__legal-link[href="/privacy"]');
    const terms = el.querySelector('a.footer__legal-link[href="/terms"]');
    expect(privacy?.textContent?.trim()).toBe('Privacy');
    expect(terms?.textContent?.trim()).toBe('Terms');
    expect(el.querySelector('a.footer__legal-link[href="#"]')).toBeNull();
  });
});