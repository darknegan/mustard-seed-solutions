import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { NavComponent } from '@app/shared/nav/nav';
import { AuthService } from '@app/shared/services/auth.service';

import { PortfolioPageComponent } from './portfolio-page';
import { PORTFOLIO_PROJECTS } from './portfolio.models';
import { FooterComponent } from '../shared/footer/footer';

describe('PortfolioPageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortfolioPageComponent],
      providers: [provideRouter([{ path: 'portfolio', component: PortfolioPageComponent }])],
    }).compileComponents();
  });

  it('uses WebP portfolio preview assets', () => {
    for (const project of PORTFOLIO_PROJECTS) {
      expect(project.previewSrc.endsWith('.webp')).toBe(true);
    }
  });

  it('renders hero and all four projects with live URLs', () => {
    const fixture = TestBed.createComponent(PortfolioPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('h1')?.textContent).toMatch(/Real sites, built and cared for/i);

    const titles = ['Remotely Rogers', 'AdventureCon', 'Vietnamese Gospel Church', 'Gospel Community Church'];
    for (const title of titles) {
      expect(el.textContent).toContain(title);
    }

    const adventureLinks = el.querySelectorAll('a[href="https://adventure-con.com"]');
    expect(adventureLinks.length).toBeGreaterThanOrEqual(2);

    const adventureconWrong = el.querySelector('a[href="https://adventurecon.com"]');
    expect(adventureconWrong).toBeNull();
  });

  it('filters projects by category with aria-pressed and polite count', () => {
    const fixture = TestBed.createComponent(PortfolioPageComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;

    const churchesBtn = Array.from(el.querySelectorAll('.portfolio-filter__pill')).find((btn) =>
      btn.textContent?.includes('Churches'),
    ) as HTMLButtonElement;
    churchesBtn.click();
    fixture.detectChanges();

    expect(churchesBtn.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelectorAll('app-portfolio-card').length).toBe(2);
    expect(el.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe('2 projects');

    const eventsBtn = Array.from(el.querySelectorAll('.portfolio-filter__pill')).find((btn) =>
      btn.textContent?.includes('Events'),
    ) as HTMLButtonElement;
    eventsBtn.click();
    fixture.detectChanges();

    expect(el.querySelectorAll('app-portfolio-card').length).toBe(1);
    expect(el.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe('1 project');
  });
});

describe('Portfolio navigation links', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavComponent, FooterComponent],
      providers: [
        provideRouter([{ path: 'portfolio', component: PortfolioPageComponent }]),
        { provide: AuthService, useValue: { isLoggedIn: () => false } },
      ],
    }).compileComponents();
  });

  it('includes Portfolio in header and footer studio column', () => {
    const navFixture = TestBed.createComponent(NavComponent);
    navFixture.detectChanges();
    const navEl: HTMLElement = navFixture.nativeElement;
    const navPortfolio = navEl.querySelector('a.nav__link[href="/portfolio"]');
    expect(navPortfolio?.textContent?.trim()).toBe('Portfolio');

    const footerFixture = TestBed.createComponent(FooterComponent);
    footerFixture.detectChanges();
    const footerEl: HTMLElement = footerFixture.nativeElement;
    const footerPortfolio = footerEl.querySelector('a.footer__link[href="/portfolio"]');
    expect(footerPortfolio?.textContent?.trim()).toBe('Portfolio');
  });
});