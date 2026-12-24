import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

type SolutionMode = 'build' | 'care';

interface PackageTier {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly price: string;
  readonly priceNote: string;
  readonly highlights: readonly string[];
  readonly deliverables: readonly string[];
  readonly idealFor: string;
  readonly timeline: string;
  readonly cta: string;
  readonly featured?: boolean;
  readonly accent: 'sky' | 'orange' | 'violet';
}

interface CarePlanTier {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly priceNote: string;
  readonly summary: string;
  readonly features: readonly string[];
  readonly scope: string;
  readonly responseTime: string;
  readonly cta: string;
  readonly recommended?: boolean;
  readonly accent: 'sky' | 'orange' | 'violet';
}

interface TechPillar {
  readonly icon: string;
  readonly title: string;
  readonly description: string;
}

interface AddOn {
  readonly icon: string;
  readonly name: string;
  readonly price: string;
  readonly summary: string;
}

@Component({
  selector: 'app-solutions',
  standalone: true,
  imports: [ButtonModule, TagModule],
  templateUrl: './solutions.html',
  styleUrl: './solutions.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SolutionsComponent {
  protected readonly mode = signal<SolutionMode>('build');

  protected readonly packages: readonly PackageTier[] = [
    {
      id: 'launch',
      name: 'Launch',
      tagline:
        'A professional first site for new ventures — shops, ministries, nonprofits — or anyone replacing a DIY page.',
      price: '$2,475 – $3,925',
      priceNote: 'one-time · 2–4 weeks',
      idealFor:
        'Solo leaders, small teams, new organizations, and anyone ready to look trustworthy online.',
      timeline: 'Start to go-live in about 2–4 weeks',
      highlights: [
        'Clear message & simple site map',
        'Up to 5 strong pages',
        'Looks great on phones; easy to read for all visitors',
        'Contact or lead form + basic visit tracking',
      ],
      deliverables: [
        'Planning session + short brand write-up',
        'Layout sketches + one round of design',
        'Help with what to say and which reviews or proof to show',
        'Set up so Google can understand and list your pages',
        'Google Business Profile setup (when it fits what you do)',
        'Launch checklist + 30 days of fixes if something is wrong',
      ],
      cta: 'Start with Launch',
      accent: 'sky',
    },
    {
      id: 'growth',
      name: 'Growth',
      tagline:
        'For teams ready to turn more visitors into real action — calls, signups, registrations, and bookings.',
      price: '$4,650 – $7,725',
      priceNote: 'one-time · 4–8 weeks',
      idealFor:
        'Established shops, churches, and nonprofits investing in clearer paths for visitors and stronger local visibility.',
      timeline: 'Start to go-live in about 4–8 weeks',
      highlights: [
        'Everything in Launch',
        'Layout and flow tuned for more sign-ups and calls',
        'One key connection: booking, contacts, or email tool',
        'Stronger local search and rich results in Google',
      ],
      deliverables: [
        'Deeper look at your message and how you are positioned',
        'Reusable sections you can use across the site',
        'Booking, contacts (CRM), or email signup wired in cleanly',
        'Blog or services section set up the right way',
        'Speed tune-up for fast load times on real phones and networks',
        'Track goals (like form fills) and weekly push until launch',
        'Launch checklist + 30 days of fixes if something is wrong',
      ],
      cta: 'Start with Growth',
      featured: true,
      accent: 'orange',
    },
    {
      id: 'partner',
      name: 'Partner',
      tagline: 'Heavier builds: multiple services, multiple locations, or a growing brand.',
      price: '$8,250 – $12,375+',
      priceNote: 'one-time build · price matches the scope',
      idealFor:
        'Multiple locations, campuses, franchises, ministries, or organizations with a lot to show.',
      timeline: 'Start to go-live in about 6–12 weeks',
      highlights: [
        'Everything in Growth',
        'Larger site structure and more custom sections',
        'Deeper connections to your tools and day-to-day workflow',
        'Ongoing reporting and help improving results after launch',
      ],
      deliverables: [
        'Workshops with everyone who needs a voice in the project',
        'A matched set of page designs and building blocks (design system)',
        'Online store or members-only area, when that is in scope',
        'Hands-on training for your team + a simple how-to for updates',
        'Quarterly planning tied to your real goals and numbers',
        'Fast response window & direct chat channel for your team',
        'Launch checklist + 30 days of fixes if something is wrong',
      ],
      cta: 'Talk about Partner',
      accent: 'violet',
    },
  ];

  protected readonly carePlans: readonly CarePlanTier[] = [
    {
      id: 'essentials',
      name: 'Essentials',
      price: '$95',
      priceNote: '/ month',
      summary: 'Hosting, safety, and updates handled — request a scoped update or upgrade when you need changes.',
      scope: 'Shared baseline only',
      responseTime: 'Within 2 business days',
      features: [
        'Hosting and a secure connection (HTTPS) for visitors',
        'Scheduled backups and malware scanning',
        'Alerts if the site goes down',
        'Software and security updates behind the scenes',
        'Month-to-month — you own every file, account, and login',
        'Need content or layout changes? Upgrade to Pro or ask for a one-time scoped update',
      ],
      cta: 'Choose Essentials',
      accent: 'sky',
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '$295',
      priceNote: '/ month',
      summary:
        'Steady content and small improvements plus ongoing SEO and a simple monthly performance summary.',
      scope: 'Content, small tweaks, and ongoing SEO & analytics',
      responseTime: 'Within 24 hours on business days',
      features: [
        'Everything in Essentials',
        'Ongoing content updates on your site',
        'Small functional tweaks beyond content changes (such as layout fixes)',
        'Small visual-only pages that do not pull from a database',
        'Ongoing SEO: basic on-page upkeep, Google Business Profile and local search basics',
        'Visit tracking and a plain-English monthly performance summary (GA4 and Cloudflare)',
      ],
      cta: 'Choose Pro',
      recommended: true,
      accent: 'orange',
    },
    {
      id: 'elite',
      name: 'Elite',
      price: '$695',
      priceNote: '/ month',
      summary:
        'Priority partnership: bigger campaigns, light social posts, and help running a few paid ads (you pay ad platforms directly).',
      scope: 'Strategy, campaigns, light social, and ad management',
      responseTime: 'Same business day (Monday–Friday)',
      features: [
        'Everything in Pro',
        'Priority same-day response on weekdays',
        'Monthly strategy call on what to build and say next',
        'Larger in-plan projects (such as campaign landing pages or conversion updates)',
        'Light social media: 1–2 image-and-caption posts per week on 1–2 platforms using your photos',
        'Management of 1–2 active Google or Meta ad campaigns (ad spend billed to you by the platform)',
      ],
      cta: 'Choose Elite',
      accent: 'violet',
    },
  ];

  protected readonly techPillars: readonly TechPillar[] = [
    {
      icon: 'pi pi-bolt',
      title: 'Speed that shows',
      description:
        'Images and pages are tuned to load fast on real phones and home Wi‑Fi, not just in demos — so fewer people leave before they read you.',
    },
    {
      icon: 'pi pi-lock',
      title: 'Safe & easy to use',
      description:
        'Secure hosting, an encrypted connection to visitors, spam protection, and a layout that works for people using assistive tools — not an afterthought.',
    },
    {
      icon: 'pi pi-chart-line',
      title: 'Built to get results',
      description:
        'Every section is there for a reason: clear next steps, trust builders like reviews, and as few roadblocks as possible between “interested” and “contacting you.”',
    },
    {
      icon: 'pi pi-cog',
      title: 'Connects to your tools',
      description:
        'Payment, calendar booking, your contact list, and email — Square, Stripe, Calendly, and similar services can be connected cleanly, not tacked on at the end.',
    },
  ];

  protected readonly addOns: readonly AddOn[] = [
    {
      icon: 'pi pi-pen-to-square',
      name: 'Copywriting sprint',
      price: '+$775',
      summary: 'Polished text for up to five pages, written in your voice.',
    },
    {
      icon: 'pi pi-images',
      name: 'Local photo day',
      price: '+$625',
      summary: 'A half day of on-site photos in Northwest Arkansas so your site shows the real you, not only stock images.',
    },
    {
      icon: 'pi pi-shopping-cart',
      name: 'Online store add-on',
      price: '+$1,250',
      summary: 'Up to 25 products with checkout through Stripe or Square, plus tax and inventory where needed.',
    },
    {
      icon: 'pi pi-send',
      name: 'Welcome email series',
      price: '+$525',
      summary: 'Five follow-up emails for new sign-ups, connected to the contact or email system you use.',
    },
  ];

  protected readonly activeList = computed(() =>
    this.mode() === 'build' ? this.packages : this.carePlans,
  );

  protected setMode(mode: SolutionMode): void {
    this.mode.set(mode);
  }

  protected isBuild(): boolean {
    return this.mode() === 'build';
  }
}
