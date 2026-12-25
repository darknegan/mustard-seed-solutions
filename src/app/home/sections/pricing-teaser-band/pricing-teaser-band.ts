import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PricingTeaserCard {
  readonly id: string;
  readonly title: string;
  readonly price: string;
  readonly summary: string;
  readonly accent: 'sky' | 'orange' | 'violet';
  readonly optionalLabel?: string;
}

@Component({
  selector: 'app-pricing-teaser-band',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pricing-teaser-band.html',
  styleUrl: './pricing-teaser-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingTeaserBandComponent {
  protected readonly cards: readonly PricingTeaserCard[] = [
    {
      id: 'builds',
      title: 'Website builds',
      price: 'from $2,475',
      summary: 'Launch, Growth, and Partner packages. One-time, fixed scope.',
      accent: 'sky',
    },
    {
      id: 'care',
      title: 'Care plans',
      price: 'from $95/mo',
      summary: 'Hosting, safety, and updates. Month-to-month, and you own everything.',
      accent: 'orange',
    },
    {
      id: 'audit',
      title: 'Website & Local SEO Audit',
      price: '$500 one-time',
      summary:
        'A practical review of your site, local SEO, and Google Business Profile, with a prioritized fix plan. 100% credited toward a build booked within 30 days.',
      accent: 'violet',
      optionalLabel: 'Optional first step',
    },
  ];
}