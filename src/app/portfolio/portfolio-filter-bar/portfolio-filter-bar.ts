import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import type { PortfolioFilterId, PortfolioFilterOption } from '../portfolio.models';

@Component({
  selector: 'app-portfolio-filter-bar',
  standalone: true,
  templateUrl: './portfolio-filter-bar.html',
  styleUrl: './portfolio-filter-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioFilterBarComponent {
  readonly options = input.required<readonly PortfolioFilterOption[]>();
  readonly selected = input.required<PortfolioFilterId>();
  readonly resultLabel = input.required<string>();

  readonly selectedChange = output<PortfolioFilterId>();

  protected selectFilter(id: PortfolioFilterId): void {
    this.selectedChange.emit(id);
  }
}