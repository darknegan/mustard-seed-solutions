export type PortfolioCategory = 'hospitality' | 'churches' | 'events';

export type PortfolioFilterId = 'all' | PortfolioCategory;

export interface PortfolioProject {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly domain: string;
  readonly category: PortfolioCategory;
  readonly categoryLabel: string;
  readonly description: string;
  readonly tags: readonly string[];
  readonly previewSrc: string;
}

export const PORTFOLIO_PROJECTS: readonly PortfolioProject[] = [
  {
    id: 'remotely-rogers',
    name: 'Remotely Rogers',
    url: 'https://remotelyrogers.com',
    domain: 'remotelyrogers.com',
    category: 'hospitality',
    categoryLabel: 'Hospitality',
    description:
      'Six private A-frame cabins on 70 acres in Rogers, Arkansas. A warm, photo-led rental site with cabin pages, local activities and recommendations, and online booking with date and guest search.',
    tags: ['Online Booking', 'Angular', 'Multi-Cabin Stays'],
    previewSrc: '/portfolio/preview-remotely-rogers.webp',
  },
  {
    id: 'adventurecon',
    name: 'AdventureCon',
    url: 'https://adventure-con.com',
    domain: 'adventure-con.com',
    category: 'events',
    categoryLabel: 'Events',
    description:
      'Website for AdventureCon, a Northwest Arkansas board game convention at the Rogers Convention Center, July 9–11, 2027. Covers the schedule, a searchable game library of 500+ games, venue and floor plan, pricing, hotels and badge sales.',
    tags: ['React', 'Event Schedule', 'Game Library'],
    previewSrc: '/portfolio/preview-adventurecon.webp',
  },
  {
    id: 'vietnamese-gospel-church',
    name: 'Vietnamese Gospel Church',
    url: 'https://vietnamesegospelchurch.com',
    domain: 'vietnamesegospelchurch.com',
    category: 'churches',
    categoryLabel: 'Churches',
    description:
      'A bilingual English and Tiếng Việt website for a Vietnamese-American church family. Includes Home, About, Ministries, Events, Sermons, Gallery, Visit and Give, with a language toggle on every page.',
    tags: ['Bilingual EN / VI', 'Angular', 'Cloudflare Workers'],
    previewSrc: '/portfolio/preview-vietnamese-gospel-church.webp',
  },
  {
    id: 'gospel-community-church',
    name: 'Gospel Community Church',
    url: 'https://gospelcommchurch.com',
    domain: 'gospelcommchurch.com',
    category: 'churches',
    categoryLabel: 'Churches',
    description:
      'Website for Gospel Community Church, a church in Northwest Arkansas with a focus on the English-speaking Asian American community. Includes Home, About, Leadership and Events, plus Member Login and Give through Church Center.',
    tags: ['Angular', 'Church Center', 'Cloudflare Workers'],
    previewSrc: '/portfolio/preview-gospel-community-church.webp',
  },
] as const;

export interface PortfolioFilterOption {
  readonly id: PortfolioFilterId;
  readonly label: string;
  readonly count: number;
}

export function buildPortfolioFilterOptions(): readonly PortfolioFilterOption[] {
  const hospitality = PORTFOLIO_PROJECTS.filter((p) => p.category === 'hospitality').length;
  const churches = PORTFOLIO_PROJECTS.filter((p) => p.category === 'churches').length;
  const events = PORTFOLIO_PROJECTS.filter((p) => p.category === 'events').length;
  return [
    { id: 'all', label: 'All', count: PORTFOLIO_PROJECTS.length },
    { id: 'hospitality', label: 'Hospitality', count: hospitality },
    { id: 'churches', label: 'Churches', count: churches },
    { id: 'events', label: 'Events', count: events },
  ];
}

export function filterPortfolioProjects(filterId: PortfolioFilterId): readonly PortfolioProject[] {
  if (filterId === 'all') {
    return PORTFOLIO_PROJECTS;
  }
  return PORTFOLIO_PROJECTS.filter((p) => p.category === filterId);
}

export function portfolioResultCountLabel(count: number): string {
  return count === 1 ? '1 project' : `${count} projects`;
}