import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';

import { CtaComponent } from '../home/sections/cta/cta';
import { PortfolioCardComponent } from './portfolio-card/portfolio-card';
import { PortfolioFilterBarComponent } from './portfolio-filter-bar/portfolio-filter-bar';
import {
  buildPortfolioFilterOptions,
  filterPortfolioProjects,
  portfolioResultCountLabel,
  type PortfolioFilterId,
} from './portfolio.models';

@Component({
  selector: 'app-portfolio-page',
  standalone: true,
  imports: [CtaComponent, PortfolioCardComponent, PortfolioFilterBarComponent],
  templateUrl: './portfolio-page.html',
  styleUrl: './portfolio-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioPageComponent {
  protected readonly filterOptions = buildPortfolioFilterOptions();
  protected readonly selectedFilter = signal<PortfolioFilterId>('all');

  protected readonly visibleProjects = computed(() =>
    filterPortfolioProjects(this.selectedFilter()),
  );

  protected readonly resultCountLabel = computed(() =>
    portfolioResultCountLabel(this.visibleProjects().length),
  );

  protected onFilterChange(filterId: PortfolioFilterId): void {
    this.selectedFilter.set(filterId);
  }
}