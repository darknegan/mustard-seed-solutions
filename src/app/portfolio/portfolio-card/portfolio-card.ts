import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { PortfolioProject } from '../portfolio.models';
import { ProjectBrowserFrameComponent } from '../project-browser-frame/project-browser-frame';

@Component({
  selector: 'app-portfolio-card',
  standalone: true,
  imports: [ProjectBrowserFrameComponent],
  templateUrl: './portfolio-card.html',
  styleUrl: './portfolio-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioCardComponent {
  readonly project = input.required<PortfolioProject>();
  readonly reversed = input(false);
  readonly imageLoading = input<'eager' | 'lazy'>('lazy');
}