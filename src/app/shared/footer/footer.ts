import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DividerModule } from 'primeng/divider';

interface FooterLink {
  readonly label: string;
  readonly href: string;
}

interface FooterColumn {
  readonly title: string;
  readonly links: readonly FooterLink[];
}

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [DividerModule, RouterLink],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  protected readonly currentYear = new Date().getFullYear();

  protected readonly columns: readonly FooterColumn[] = [
    {
      title: 'Services',
      links: [
        { label: 'Launch Package', href: '/solutions' },
        { label: 'Growth Package', href: '/solutions' },
        { label: 'Partner Package', href: '/solutions' },
        { label: 'Care plans', href: '/solutions' },
      ],
    },
    {
      title: 'Studio',
      links: [
        { label: 'About', href: '/about' },
        { label: 'Process', href: '/process' },
        { label: 'Portfolio', href: '/portfolio' },
        { label: 'Service area', href: '/about' },
        { label: 'Free consult', href: '/#contact' },
      ],
    },
    {
      title: 'Contact',
      links: [
        {
          label: 'drake@mustard-seed-solutions.com',
          href: 'mailto:drake@mustard-seed-solutions.com',
        },
        { label: 'Book a call', href: '/#contact' },
        { label: 'Northwest Arkansas · remote US welcome', href: '/about' },
      ],
    },
  ];
}
