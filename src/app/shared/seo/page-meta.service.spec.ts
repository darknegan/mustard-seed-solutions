import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Route, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';

import { PageMetaService } from './page-meta.service';

@Component({ standalone: true, template: '' })
class StubPage {}

const routes: Route[] = [
  { path: '', component: StubPage, title: 'Home — Mustard Seed Solutions' },
  { path: 'about', component: StubPage, title: 'About — Mustard Seed Solutions' },
  { path: 'login', component: StubPage, title: 'Client sign in — Mustard Seed Solutions' },
  { path: '**', component: StubPage, title: 'Page not found', data: { notFound: true } },
];

describe('PageMetaService', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(routes), PageMetaService],
    }).compileComponents();
    TestBed.inject(PageMetaService).init();
  });

  it('updates canonical and Open Graph tags on public route navigation', async () => {
    const router = TestBed.inject(Router);
    const navigated = firstValueFrom(
      router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    );
    await router.navigateByUrl('/about');
    await navigated;

    const canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    expect(canonical?.href).toBe('https://mustard-seed-solutions.com/about');

    const ogUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content');
    expect(ogUrl).toBe('https://mustard-seed-solutions.com/about');

    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
    expect(ogTitle).toContain('About');

    const twitterCard = document.querySelector('meta[name="twitter:card"]')?.getAttribute('content');
    expect(twitterCard).toBe('summary');
  });

  it('clears canonical and sets noindex on login after a public route', async () => {
    const router = TestBed.inject(Router);
    const navigated = firstValueFrom(
      router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    );
    await router.navigateByUrl('/about');
    await navigated;
    await router.navigateByUrl('/login');
    await navigated;

    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(document.querySelector('meta[property="og:url"]')).toBeNull();
    expect(document.querySelector('meta[property="og:title"]')).toBeNull();
  });

  it('omits canonical and sets noindex on not-found routes', async () => {
    const router = TestBed.inject(Router);
    const navigated = firstValueFrom(
      router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)),
    );
    await router.navigateByUrl('/missing-page');
    await navigated;

    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
  });
});