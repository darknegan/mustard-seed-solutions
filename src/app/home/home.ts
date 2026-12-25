import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ConsultationFormComponent } from './sections/consultation-form/consultation-form';
import { HeroComponent } from './sections/hero/hero';
import { PortfolioTeaserBandComponent } from './sections/portfolio-teaser-band/portfolio-teaser-band';
import { PricingTeaserBandComponent } from './sections/pricing-teaser-band/pricing-teaser-band';
import { ProcessOverviewComponent } from './sections/process-overview/process-overview';
import { ProcessPrinciplesComponent } from './sections/process-principles/process-principles';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    HeroComponent,
    PricingTeaserBandComponent,
    PortfolioTeaserBandComponent,
    ProcessOverviewComponent,
    ProcessPrinciplesComponent,
    ConsultationFormComponent,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {}
