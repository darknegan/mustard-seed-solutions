import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  PLATFORM_ID,
  viewChild,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';

import {
  prepareBlueprintContext,
  renderBlueprintFrame,
  type BlueprintRunner,
} from './blueprint-engine';
import {
  BLUEPRINT_START_TIME,
  BLUEPRINT_STATIC_TIME,
  buildBlueprintMarkup,
} from './blueprint-markup';

function prefersReducedMotion(): boolean {
  if (typeof globalThis.matchMedia !== 'function') return false;
  return globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

@Component({
  selector: 'app-hero-blueprint',
  standalone: true,
  templateUrl: './hero-blueprint.component.html',
  styleUrl: './hero-blueprint.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroBlueprintComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);

  private readonly mountRef = viewChild.required<ElementRef<HTMLElement>>('mount');

  private runner: BlueprintRunner | null = null;
  private destroyed = false;

  private readonly initialTime = prefersReducedMotion()
    ? BLUEPRINT_STATIC_TIME
    : BLUEPRINT_START_TIME;

  protected readonly initialHtml: SafeHtml = this.sanitizer.bypassSecurityTrustHtml(
    this.buildInitialMarkup(),
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.runner?.destroy();
      this.runner = null;
    });

    afterNextRender(() => {
      if (!isPlatformBrowser(this.platformId)) return;

      void import('./blueprint-engine').then((engine) => {
        if (this.destroyed) return;

        const host = this.mountRef().nativeElement;
        const svg = host.querySelector('svg');
        if (!svg) return;

        const ctx = engine.prepareBlueprintContext(svg);

        this.runner = engine.startBlueprintRunner({
          container: host,
          ctx,
          initialTime: this.initialTime,
          reducedMotion: prefersReducedMotion(),
          initialFramePainted: true,
        });
      });
    });
  }

  private buildInitialMarkup(): string {
    const markup = buildBlueprintMarkup();
    const host = this.document.createElement('div');
    host.innerHTML = markup;
    const svg = host.querySelector('svg');
    if (!svg) {
      return markup;
    }
    const ctx = prepareBlueprintContext(svg);
    renderBlueprintFrame(ctx, this.initialTime);
    return host.innerHTML;
  }
}