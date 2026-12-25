import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-audit-offer-card',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './audit-offer-card.html',
  styleUrl: './audit-offer-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditOfferCardComponent {
  protected readonly checks: readonly string[] = [
    'Website UX, mobile & speed',
    'Local SEO & Google Business Profile gaps',
    'Prioritized fix plan',
  ];
}