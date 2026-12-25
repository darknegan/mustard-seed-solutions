import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

@Component({
  selector: 'app-solutions-faq',
  standalone: true,
  templateUrl: './solutions-faq.html',
  styleUrl: './solutions-faq.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolutionsFaqComponent {
  protected readonly items: readonly FaqItem[] = [
    {
      id: 'month-to-month',
      question: 'Are care plans month-to-month?',
      answer:
        'Yes. Every care plan is month-to-month with no long-term lock-in, and you can cancel anytime.',
    },
    {
      id: 'ownership',
      question: 'Who owns the website?',
      answer:
        'You do. You keep 100% ownership of your domain, code, content, files, accounts, and logins.',
    },
    {
      id: 'audit-credit',
      question: 'How does the $500 audit credit work?',
      answer:
        'If you book a Launch, Growth, or Partner website build within 30 days of your Website & Local SEO Audit, the full $500 is credited toward that build.',
    },
    {
      id: 'elite-scope',
      question: "What does Elite include — and what doesn't it?",
      answer:
        'Elite includes everything in Pro, plus a monthly strategy call, up to 1 campaign landing page per quarter, light social media (1–2 image/caption posts per week on 1–2 platforms using photos you supply), and management of 1–2 active Google or Meta ad campaigns. Ad spend is paid by you directly to the ad platform, up to $2,500/mo. Social posts use your photos. Work outside these limits, and larger builds, are scoped in a website build or quoted one-time.',
    },
  ];

  protected readonly openId = signal<string>('month-to-month');

  protected toggle(id: string): void {
    this.openId.update((current) => (current === id ? '' : id));
  }

  protected isOpen(id: string): boolean {
    return this.openId() === id;
  }
}