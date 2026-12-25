import { ChangeDetectionStrategy, Component } from '@angular/core';

interface TechGroup {
  readonly id: string;
  readonly title: string;
  readonly icon: string;
  readonly accent: 'sky' | 'orange' | 'violet';
  readonly tools: readonly string[];
}

@Component({
  selector: 'app-tech-stack-grid',
  standalone: true,
  templateUrl: './tech-stack-grid.html',
  styleUrl: './tech-stack-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TechStackGridComponent {
  protected readonly groups: readonly TechGroup[] = [
    {
      id: 'frontend',
      title: 'Frontend',
      icon: 'pi pi-desktop',
      accent: 'sky',
      tools: ['Angular', 'React', 'TypeScript', 'PrimeNG', 'MUI', 'Taiga UI'],
    },
    {
      id: 'edge',
      title: 'Edge & Backend',
      icon: 'pi pi-cloud',
      accent: 'orange',
      tools: ['Cloudflare Workers', 'Supabase'],
    },
    {
      id: 'integrations',
      title: 'Payments & Integrations',
      icon: 'pi pi-link',
      accent: 'violet',
      tools: ['Stripe', 'Resend', 'Planning Center', 'Tithe.ly', 'Lodgify'],
    },
  ];
}