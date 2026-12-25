import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProjectBrowserFrameComponent } from '../../../portfolio/project-browser-frame/project-browser-frame';

interface PortfolioTeaserProject {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly domain: string;
  readonly url: string;
  readonly previewSrc: string;
  readonly tags: readonly string[];
}

@Component({
  selector: 'app-portfolio-teaser-band',
  standalone: true,
  imports: [RouterLink, ProjectBrowserFrameComponent],
  templateUrl: './portfolio-teaser-band.html',
  styleUrl: './portfolio-teaser-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortfolioTeaserBandComponent {
  protected readonly projects: readonly PortfolioTeaserProject[] = [
    {
      id: 'remotely-rogers',
      name: 'Remotely Rogers',
      category: 'HOSPITALITY',
      domain: 'remotelyrogers.com',
      url: 'https://remotelyrogers.com',
      previewSrc: '/portfolio/preview-remotely-rogers.webp',
      tags: ['Online Booking', 'Angular'],
    },
    {
      id: 'adventurecon',
      name: 'AdventureCon',
      category: 'EVENTS',
      domain: 'adventure-con.com',
      url: 'https://adventure-con.com',
      previewSrc: '/portfolio/preview-adventurecon.webp',
      tags: ['React', 'Game Library'],
    },
    {
      id: 'vietnamese-gospel-church',
      name: 'Vietnamese Gospel Church',
      category: 'CHURCHES',
      domain: 'vietnamesegospelchurch.com',
      url: 'https://vietnamesegospelchurch.com',
      previewSrc: '/portfolio/preview-vietnamese-gospel-church.webp',
      tags: ['Bilingual EN / VI', 'Angular'],
    },
  ];
}