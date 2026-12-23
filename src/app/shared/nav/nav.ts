import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  signal,
  viewChild,
  ElementRef,
} from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '@app/shared/services/auth.service';

interface NavLink {
  readonly label: string;
  readonly href: string;
}

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './nav.html',
  styleUrl: './nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavComponent {
  protected readonly auth = inject(AuthService);

  protected readonly mobileOpen = signal(false);
  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');

  protected readonly links: readonly NavLink[] = [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Process', href: '/process' },
    { label: 'Solutions', href: '/solutions' },
    { label: 'Portfolio', href: '/portfolio' },
  ];

  protected toggleMobile(): void {
    this.mobileOpen.update((open) => !open);
  }

  protected closeMobile(): void {
    this.mobileOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onDocumentEscape(): void {
    if (!this.mobileOpen()) {
      return;
    }
    this.closeMobile();
    const toggle = this.menuToggle();
    toggle?.nativeElement.focus();
  }

  protected isExactNavLink(href: string): boolean {
    return href === '/';
  }
}
