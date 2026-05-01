/**
 * CMS Module (self-host single-instance)
 *
 * Always uses the env-configured Hygraph singleton. When Hygraph isn't
 * configured, falls back to local seed data.
 */

import { cache } from 'react';
import { Article, ArticleCategory, ContactChannel, ResponseTimeItem, ContactPageSettings, ContactPageData } from '@/types';

import * as localData from '@/lib/data/articles';
import * as hygraph from '@/lib/hygraph';
import { HygraphClient } from '@/lib/hygraph';
import { getAppSettings } from '@/lib/tenant/resolver';
import { decryptFromString } from '@/lib/security/crypto';

export type { ContactChannel, ResponseTimeItem, ContactPageSettings, ContactPageData } from '@/types';
export type { Service, ServiceTier, SLAHighlight, Testimonial, HelpfulResource, ServicesPageContent, FooterSettings, FooterLink, HeaderSettings, NavLink, TicketCategory, LandingFeature, LandingPageContent, PricingFaq, PricingPageContent } from '@/lib/hygraph';

type CMSProvider = 'hygraph' | 'local';

function safeDecrypt(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return decryptFromString(value);
  } catch {
    return null;
  }
}

/**
 * Resolve Hygraph credentials — DB-stored AppSettings take precedence
 * over env vars, so dashboard-configured credentials work without restart.
 * Returns a fresh HygraphClient (React `cache()` ensures single instance per request).
 */
const getHygraphClient = cache(async (): Promise<HygraphClient | null> => {
  const settings = await getAppSettings();
  const endpoint = settings.hygraphEndpoint || process.env.HYGRAPH_ENDPOINT || null;
  const token = safeDecrypt(settings.hygraphTokenEnc) || process.env.HYGRAPH_TOKEN || null;

  if (!endpoint) return null;

  // Use the module singleton when DB is empty and env matches — preserves its cache.
  if (
    !settings.hygraphEndpoint &&
    endpoint === process.env.HYGRAPH_ENDPOINT &&
    hygraph.isAvailable()
  ) {
    return hygraph.hygraph;
  }

  return new HygraphClient({ endpoint, token: token ?? undefined });
});

export async function getCMSProvider(): Promise<CMSProvider> {
  const client = await getHygraphClient();
  return client ? 'hygraph' : 'local';
}

// ==========================================
// ARTICLES
// ==========================================

export const getArticles = cache(async (): Promise<Article[]> => {
  const client = await getHygraphClient();
  if (client) return client.getArticles();
  return localData.articles;
});

export const getCategories = cache(async (): Promise<ArticleCategory[]> => {
  const client = await getHygraphClient();
  if (client) return client.getCategories();
  return localData.categories;
});

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const client = await getHygraphClient();
  if (client) return client.getArticleBySlug(slug);
  return localData.getArticleBySlug(slug) || null;
}

export async function searchArticles(query: string): Promise<Article[]> {
  const client = await getHygraphClient();
  if (client) return client.searchArticles(query);
  return localData.searchArticles(query);
}

export async function getArticlesByCategory(categorySlug: string): Promise<Article[]> {
  const client = await getHygraphClient();
  if (client) return client.getArticlesByCategory(categorySlug);
  return localData.articles.filter((a) => a.category === categorySlug);
}

export async function getRelatedArticles(article: Article, limit: number = 3): Promise<Article[]> {
  const allArticles = await getArticles();

  if (article.relatedSlugs && article.relatedSlugs.length > 0) {
    const related = allArticles.filter(
      (a) => article.relatedSlugs.includes(a.slug) && a.slug !== article.slug
    );
    if (related.length >= limit) return related.slice(0, limit);
  }

  return allArticles
    .filter((a) => a.category === article.category && a.slug !== article.slug)
    .slice(0, limit);
}

export function withCategoryColors(articles: Article[], categories: ArticleCategory[]): Article[] {
  const colorMap = new Map(categories.map((c) => [c.id, c.color]));
  return articles.map((a) => {
    const color = colorMap.get(a.category);
    return color ? { ...a, categoryColor: color } : a;
  });
}

// ==========================================
// SERVICES
// ==========================================

import type { Service, ServiceTier, SLAHighlight, Testimonial, HelpfulResource } from '@/lib/hygraph';

export async function hasServices(): Promise<boolean> {
  const client = await getHygraphClient();
  return client ? client.hasServices() : false;
}

export async function getServices(): Promise<Service[]> {
  const client = await getHygraphClient();
  return client ? client.getServices() : [];
}

export async function getServiceBySlug(slug: string): Promise<Service | null> {
  const client = await getHygraphClient();
  return client ? client.getServiceBySlug(slug) : null;
}

export const getServiceTiers = cache(async (): Promise<ServiceTier[]> => {
  const client = await getHygraphClient();
  return client ? client.getServiceTiers() : [];
});

export async function getSLAHighlights(): Promise<SLAHighlight[]> {
  const client = await getHygraphClient();
  return client ? client.getSLAHighlights() : [];
}

export async function getHelpfulResources(): Promise<HelpfulResource[]> {
  const client = await getHygraphClient();
  return client ? client.getHelpfulResources() : [];
}

import type { ServicesPageContent } from '@/lib/hygraph';

export async function getServicesPageContent(): Promise<ServicesPageContent> {
  const client = await getHygraphClient();
  if (client) return client.getServicesPageContent();

  return {
    heroTitle: 'Our Services',
    heroSubtitle: 'Professional solutions tailored to your needs.',
    servicesTitle: 'What We Offer',
    servicesSubtitle: 'Browse our range of services.',
    slaTitle: 'Service Level Agreements',
    slaSubtitle: 'Clear, transparent SLAs.',
    resourcesTitle: 'Helpful Resources',
    resourcesSubtitle: 'Learn more in our knowledge base.',
    ctaTitle: 'Ready to get started?',
    ctaSubtitle: "Let's discuss how we can help.",
  };
}

export async function getContactPageSettings(): Promise<ContactPageSettings> {
  const client = await getHygraphClient();
  if (client) return client.getContactPageSettings();

  return {
    pageTitle: 'Contact Us',
    pageSubtitle: "Have questions or need assistance? We're here to help.",
    discordUrl: undefined,
    emailAddress: undefined,
    responseSectionTitle: 'Response Time Expectations',
    responseSectionNote: 'Response times may vary based on complexity and current volume.',
    showResponseTimes: true,
  };
}

export async function hasContactPageSettings(): Promise<boolean> {
  const client = await getHygraphClient();
  return client ? client.hasContactPageSettings() : false;
}

export async function getContactChannels(): Promise<ContactChannel[]> {
  const client = await getHygraphClient();
  if (client) return client.getContactChannels();

  return [
    {
      id: 'default-ticket',
      name: 'Submit a Ticket',
      slug: 'ticket',
      description: 'Create a support ticket for detailed technical issues.',
      icon: 'Ticket',
      color: '#f97316',
      url: '/support/ticket',
      external: false,
      responseTime: '24-48 hours',
      bestFor: ['Detailed technical problems', 'Account issues', 'Feature requests'],
      features: ['Tracked responses', 'File attachments', 'Priority queue'],
      order: 1,
      enabled: true,
    },
  ];
}

export async function getResponseTimeItems(): Promise<ResponseTimeItem[]> {
  const client = await getHygraphClient();
  if (client) return client.getResponseTimeItems();

  return [
    { id: 'default-tickets', label: 'Tickets', time: '24-48 hours', color: '#f97316', order: 1 },
  ];
}

export async function getContactPageData(): Promise<ContactPageData> {
  const client = await getHygraphClient();
  if (client) return client.getContactPageData();

  const [settings, channels, responseTimes] = await Promise.all([
    getContactPageSettings(),
    getContactChannels(),
    getResponseTimeItems(),
  ]);
  return { settings, channels, responseTimes };
}

export async function getServicesPageData(): Promise<{
  services: Service[];
  serviceTiers: ServiceTier[];
  slaHighlights: SLAHighlight[];
  testimonials: Testimonial[];
  helpfulResources: HelpfulResource[];
  pageContent: ServicesPageContent;
}> {
  const client = await getHygraphClient();
  if (client) return client.getServicesPageData();

  return {
    services: [],
    serviceTiers: [],
    slaHighlights: [],
    testimonials: [],
    helpfulResources: [],
    pageContent: await getServicesPageContent(),
  };
}

// ==========================================
// FOOTER
// ==========================================

import type { FooterSettings, FooterLink } from '@/lib/hygraph';

export const getFooterData = cache(async (): Promise<{
  settings: FooterSettings;
  links: FooterLink[];
}> => {
  const client = await getHygraphClient();
  if (client) return client.getFooterData();

  return {
    settings: {
      siteName: process.env.APP_NAME || 'Support Portal',
      subtitle: 'Help Center',
      tagline: 'Get help and find answers.',
      logoIcon: undefined,
      quickLinksTitle: 'Quick Links',
      resourcesTitle: 'Resources',
      communityTitle: 'Community',
      copyrightText: process.env.APP_NAME || 'Support Portal',
      privacyPolicyUrl: '#',
      termsOfServiceUrl: '#',
    },
    links: [
      { id: 'default-1', title: 'Support Hub', url: '/support', section: 'quickLinks', location: 'footerQuickLinks' as const, external: false, order: 1 },
      { id: 'default-2', title: 'Knowledge Base', url: '/support/articles', section: 'quickLinks', location: 'footerQuickLinks' as const, external: false, order: 2 },
      { id: 'default-3', title: 'Submit Ticket', url: '/support/ticket', section: 'quickLinks', location: 'footerQuickLinks' as const, external: false, order: 3 },
    ],
  };
});

// ==========================================
// HEADER / NAVBAR
// ==========================================

import type { HeaderSettings, NavLink } from '@/lib/hygraph';

export const getHeaderData = cache(async (): Promise<{
  settings: HeaderSettings;
  navLinks: NavLink[];
  hasContactPage: boolean;
  hasLandingPage: boolean;
  hasPricingPage: boolean;
}> => {
  const client = await getHygraphClient();
  if (client) {
    const fullData = await client.getHeaderDataFull();
    if (fullData) return fullData;

    const [headerData, hasContact, hasLanding, hasPricing] = await Promise.all([
      client.getHeaderData(),
      client.hasContactPageSettings(),
      client.hasLandingPageContent(),
      client.hasServiceTiers(),
    ]);
    return { ...headerData, hasContactPage: hasContact, hasLandingPage: hasLanding, hasPricingPage: hasPricing };
  }

  return {
    settings: {
      siteName: process.env.APP_NAME || 'Support Portal',
      subtitle: 'Help Center',
      logoIcon: undefined,
    },
    navLinks: [
      { id: 'default-1', title: 'Support Hub', url: '/support', icon: 'House', order: 1 },
      { id: 'default-2', title: 'Articles', url: '/support/articles', icon: 'BookOpenText', order: 2 },
      { id: 'default-3', title: 'Submit Ticket', url: '/support/ticket', icon: 'PaperPlaneTilt', order: 3 },
    ],
    hasContactPage: false,
    hasLandingPage: false,
    hasPricingPage: false,
  };
});

// ==========================================
// TICKET FORM
// ==========================================

import type { TicketCategory } from '@/lib/hygraph';

export async function getTicketCategories(): Promise<TicketCategory[]> {
  const client = await getHygraphClient();
  if (client) return client.getTicketCategories();

  return [
    { id: 'technical', name: 'Technical Problem', icon: 'Wrench', order: 1 },
    { id: 'setup', name: 'Setup & Configuration', icon: 'Gear', order: 2 },
    { id: 'not-working', name: 'Feature Not Working', icon: 'WarningCircle', order: 3 },
    { id: 'permissions', name: 'Permission Issue', icon: 'Lock', order: 4 },
    { id: 'billing', name: 'Billing & Account', icon: 'CreditCard', order: 5 },
    { id: 'feedback', name: 'Feedback & Suggestions', icon: 'ChatCircle', order: 6 },
    { id: 'other', name: 'Other', icon: 'Question', order: 7 },
  ];
}

// ==========================================
// LANDING PAGE
// ==========================================

import type { LandingPageContent } from '@/lib/hygraph';

export async function getLandingPageContent(): Promise<LandingPageContent> {
  const client = await getHygraphClient();
  if (client) return client.getLandingPageContent();

  return {
    heroTitle: 'Welcome to',
    heroHighlight: process.env.APP_NAME || 'Support Portal',
    heroSubtitle: 'Find answers, submit tickets, and get help.',
    heroButtonText: 'Get Help',
    heroButtonUrl: '/support',
    heroSecondaryButtonText: '',
    heroSecondaryButtonUrl: '',
    featuresTitle: '',
    featuresSubtitle: '',
    features: [],
    ctaTitle: '',
    ctaSubtitle: '',
    ctaButtonText: '',
    ctaButtonLink: '',
  };
}

export async function getLandingPageContentOrNull(): Promise<LandingPageContent | null> {
  const client = await getHygraphClient();
  if (client) return client.getLandingPageContentOrNull();
  return null;
}

// ==========================================
// PRICING
// ==========================================

import type { PricingPageContent } from '@/lib/hygraph';

export async function getPricingPageContent(): Promise<PricingPageContent> {
  const client = await getHygraphClient();
  if (client) return client.getPricingPageContent();

  return {
    pageTitle: 'Simple, Transparent Pricing',
    pageSubtitle: 'Choose the support level that fits your needs.',
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      { question: 'How do I get started?', answer: 'Pick the plan that fits your needs and submit a support request.' },
      { question: 'Can I change plans later?', answer: 'Yes. Contact support and we can adjust your service tier.' },
      { question: 'Do you offer custom work?', answer: 'Yes. Custom project scopes can be handled through a support request.' },
    ],
    ctaTitle: 'Ready to get started?',
    ctaSubtitle: 'Tell us what you need and we will help you choose the right tier.',
    footerNote: 'Plans and availability are managed in Hygraph.',
  };
}
