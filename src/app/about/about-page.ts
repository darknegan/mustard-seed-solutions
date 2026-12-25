import { ChangeDetectionStrategy, Component } from '@angular/core';

import { AboutComponent } from '../home/sections/about/about';
import { ServiceAreaBandComponent } from '../home/sections/about/service-area-band/service-area-band';
import { TechStackGridComponent } from '../home/sections/about/tech-stack-grid/tech-stack-grid';
import { CtaComponent } from '../home/sections/cta/cta';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [AboutComponent, ServiceAreaBandComponent, TechStackGridComponent, CtaComponent],
  templateUrl: './about-page.html',
  styleUrl: './about-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutPageComponent {}
