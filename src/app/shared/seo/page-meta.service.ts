import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import {
  NOT_FOUND_PAGE_SEO,
  canonicalUrlForPath,
  publicSeoForPath,
  siteName,
} from './public-page-seo';

@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly doc = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly router = inject(Router);

  init(): void {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.applyForCurrentRoute();
      });
    this.applyForCurrentRoute();
  }

  private applyForCurrentRoute(): void {
    const pathname = this.currentPathname();
    const isNotFound = this.isNotFoundRoute();
    const seo = isNotFound ? NOT_FOUND_PAGE_SEO : publicSeoForPath(pathname);

    if (!seo) {
      return;
    }

    const pageTitle = this.activeRouteTitle();
    const canonical = canonicalUrlForPath(pathname);

    this.setCanonicalLink(canonical);
    this.setMetaName('description', seo.description);
    this.setMetaProperty('og:title', pageTitle);
    this.setMetaProperty('og:description', seo.description);
    this.setMetaProperty('og:url', canonical);
    this.setMetaProperty('og:type', 'website');
    this.setMetaProperty('og:site_name', siteName());
    this.setMetaName('twitter:card', 'summary');
    this.setMetaName('twitter:title', pageTitle);
    this.setMetaName('twitter:description', seo.description);
  }

  private activeRouteTitle(): string {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    if (typeof route.title === 'string' && route.title.length > 0) {
      return route.title;
    }
    return this.title.getTitle();
  }

  private setMetaProperty(property: string, content: string): void {
    const selector = `property='${property}'`;
    if (this.meta.getTag(selector)) {
      this.meta.updateTag({ property, content });
      return;
    }
    this.meta.addTag({ property, content });
  }

  private setMetaName(name: string, content: string): void {
    const selector = `name='${name}'`;
    if (this.meta.getTag(selector)) {
      this.meta.updateTag({ name, content });
      return;
    }
    this.meta.addTag({ name, content });
  }

  private currentPathname(): string {
    const raw = this.router.url.split(/[?#]/)[0] ?? '/';
    if (!raw || raw === '/') {
      return '/';
    }
    return raw.startsWith('/') ? raw.replace(/\/+$/, '') || '/' : `/${raw}`;
  }

  private isNotFoundRoute(): boolean {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.data['notFound'] === true;
  }

  private setCanonicalLink(href: string): void {
    const head = this.doc.head;
    let link = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}