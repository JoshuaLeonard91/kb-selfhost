/**
 * Hygraph CMS Client
 *
 * GraphQL-based headless CMS integration.
 * Uses native fetch for GraphQL queries - no Apollo dependency needed.
 */

import { Article, ArticleCategory, ArticleContent, ContactChannel, ResponseTimeItem, ContactPageSettings, ContactPageData } from '@/types';
import type { RichTextContent } from '@graphcms/rich-text-types';

// Service types for CMS
export interface Service {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  icon: string;
  color: string;
  features: string[];
  order: number;
  // Optional pricing and button customization
  priceLabel?: string; // e.g., "Starting at $99/mo" - empty = no badge
  buttonText?: string; // e.g., "View Plans" - empty = "Get Started"
  buttonUrl?: string; // External URL for payment link (Stripe Payment Link)
}

export interface ServiceTier {
  id: string;
  name: string;
  slug: string;
  description: string;
  features: string[];
  responseTime: string;
  availability: string;
  supportChannels: string;
  highlighted: boolean;
  order: number;
  // Optional visual customization
  accentColor?: string; // Hex color for tier differentiation
  price?: string; // e.g., "Free", "$49/mo", "Custom"
  buttonText?: string; // e.g., "Get Started Free" - empty = "Contact Sales"
  buttonUrl?: string; // External URL for payment link (Stripe Payment Link)
}

export interface SLAHighlight {
  id: string;
  title: string;
  description: string;
  icon: string;
  order: number;
  // Optional: display as large stat instead of icon
  statValue?: string; // e.g., "99.9%", "24/7", "<4hrs" - if set, shows as big text
}

// Testimonial for social proof carousel
export interface Testimonial {
  id: string;
  name: string;
  quote: string;
  pictureUrl?: string;
  url?: string;
  order: number;
}

// Helpful resource links (CMS-driven, replaces hardcoded section)
export interface HelpfulResource {
  id: string;
  title: string;
  description: string;
  icon: string;
  url: string; // Internal path like "/support/articles" or external URL
  color?: string; // Accent color for hover effect
  order: number;
}

// Services page content (section titles and descriptions)
export interface ServicesPageContent {
  heroTitle: string;
  heroSubtitle: string;
  servicesTitle: string;
  servicesSubtitle: string;
  slaTitle: string;
  slaSubtitle: string;
  resourcesTitle?: string;
  resourcesSubtitle?: string;
  ctaTitle?: string;
  ctaSubtitle?: string;
}

// Re-export contact types from central types file
export type {
  ContactChannel,
  ResponseTimeItem,
  ContactPageSettings,
  ContactPageData,
} from '@/types';

// Landing page feature for main domain (component)
export interface LandingFeature {
  id?: string;
  title: string;
  description: string;
  icon?: string;
}

// Landing page content (CMS-configurable) - for main domain /
export interface LandingPageContent {
  // Hero section
  heroTitle: string;
  heroHighlight?: string; // The highlighted/gradient text (optional)
  heroSubtitle: string;
  // Hero buttons (optional - hidden if not set)
  heroButtonText?: string;           // Hero primary button text
  heroButtonUrl?: string;            // Hero primary button URL
  heroSecondaryButtonText?: string;  // Hero secondary button text
  heroSecondaryButtonUrl?: string;   // Hero secondary button URL
  // Features section
  featuresTitle?: string;
  featuresSubtitle?: string;
  features: LandingFeature[]; // Components with title, description, icon
  // CTA section (optional - hidden if not set)
  ctaTitle?: string;
  ctaSubtitle?: string;
  ctaButtonText?: string;     // Bottom CTA button text
  ctaButtonLink?: string;     // Bottom CTA button URL
}

// Extended LandingFeature with optional styling (for UI rendering)
export interface LandingFeatureWithStyle extends LandingFeature {
  color?: string; // Can be added at UI layer for styling
  order?: number; // Can be inferred from array position
}

// FAQ item for pricing page
export interface PricingFaq {
  question: string;
  answer: string;
}

// Pricing page content (CMS-configurable) - page-level configuration
// Actual pricing tiers come from the ServiceTier model
export interface PricingPageContent {
  pageTitle: string;
  pageSubtitle: string;
  faqTitle: string;
  faqs: PricingFaq[];
  ctaTitle: string;
  ctaSubtitle: string;
  footerNote?: string;
}

// Site settings (CMS-configurable) - merged Header + Footer settings
export interface SiteSettings {
  siteName: string;
  subtitle: string;
  tagline: string;
  logoIcon?: string; // URL to custom logo image
  quickLinksTitle: string;
  resourcesTitle: string;
  communityTitle: string;
  copyrightText: string;
  privacyPolicyUrl: string;
  termsOfServiceUrl: string;
}

// Navigation link location enum values
export type NavigationLocation = 'header' | 'footerQuickLinks' | 'footerResources' | 'footerCommunity';

// Navigation link (unified for header and footer)
export interface NavigationLink {
  id: string;
  title: string;
  url: string;
  icon?: string; // Phosphor icon name
  external: boolean;
  location: NavigationLocation;
  order: number;
}

// Legacy type aliases for backwards compatibility
export type HeaderSettings = Pick<SiteSettings, 'siteName' | 'subtitle' | 'logoIcon'>;
export type FooterSettings = SiteSettings;
export type NavLink = Omit<NavigationLink, 'location' | 'external'> & { icon: string };
export type FooterLink = NavigationLink & { section: 'quickLinks' | 'resources' | 'community' };

// Ticket form category (CMS-configurable) - single simplified model
export interface TicketCategory {
  id: string;
  name: string;
  icon: string; // Phosphor icon name
  order: number;
}

// Hygraph response types
interface HygraphService {
  id: string;
  name: string;
  slug: string;
  tagline?: string;
  description: string;
  icon?: string;
  color?: string;
  features: string[];
  order?: number;
  priceLabel?: string;
  buttonText?: string;
  buttonUrl?: string;
}

interface HygraphServiceTier {
  id: string;
  name: string;
  slug: string;
  description?: string;
  features: string[];
  responseTime?: string;
  availability?: string;
  supportChannels?: string;
  highlighted?: boolean;
  order?: number;
  accentColor?: { hex: string };
  price?: string;
  buttonText?: string;
  buttonUrl?: string;
}

interface HygraphSLAHighlight {
  id: string;
  title: string;
  description: string;
  icon?: string;
  order?: number;
  statValue?: string;
}

interface HygraphTestimonial {
  id: string;
  name: string;
  quote: string;
  picture?: { url: string };
  url?: string;
  order?: number;
}

interface HygraphHelpfulResource {
  id: string;
  title: string;
  description: string;
  icon?: string;
  url: string;
  color?: { hex: string };
  order?: number;
}

interface HygraphServicesPageContent {
  heroTitle?: string;
  heroSubtitle?: string;
  servicesTitle?: string;
  servicesSubtitle?: string;
  slaTitle?: string;
  slaSubtitle?: string;
  resourcesTitle?: string;
  resourcesSubtitle?: string;
  ctaTitle?: string;
  ctaSubtitle?: string;
}

interface HygraphContactPageSettings {
  pageTitle?: string;
  pageSubtitle?: string;
  discordUrl?: string;
  emailAddress?: string;
  responseSectionTitle?: string;
  responseSectionNote?: string;
  showResponseTimes?: boolean;
}

// Hygraph response type for ContactChannel
interface HygraphContactChannel {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  color?: string;
  url: string;
  external?: boolean;
  responseTime?: string;
  bestFor?: string[];
  features?: string[];
  order?: number;
  enabled?: boolean;
}

// Hygraph response type for ResponseTimeItem
interface HygraphResponseTimeItem {
  id: string;
  label: string;
  time: string;
  color?: string;
  order?: number;
}

// Hygraph response type for SiteSettings (merged header + footer)
interface HygraphSiteSettings {
  siteName?: string;
  subtitle?: string;
  tagline?: string;
  logoIcon?: { url: string };
  quickLinksTitle?: string;
  resourcesTitle?: string;
  communityTitle?: string;
  copyrightText?: string;
  privacyPolicyUrl?: string;
  termsOfServiceUrl?: string;
}

// Hygraph response type for NavigationLink (unified)
interface HygraphNavigationLink {
  id: string;
  title: string;
  url: string;
  icon?: string;
  external?: boolean;
  location: string; // enum value: header, footerQuickLinks, footerResources, footerCommunity
  order?: number;
}

interface HygraphTicketCategory {
  id: string;
  categoryId?: string; // Custom field since 'id' is reserved in Hygraph
  name: string;
  icon?: string;
  order?: number;
}

interface HygraphArticle {
  slug: string;
  title: string;
  excerpt: string;
  content: {
    raw?: RichTextContent; // Rich text AST (preferred)
    markdown?: string;
    html?: string;
    text?: string;
  };
  category?: string; // Simple string field (slug), not a relation
  keywords?: string[]; // Array of keyword strings
  icon?: string;
  readTime?: number;
}

interface HygraphCategory {
  slug: string;
  name: string;
  description?: string;
  icon?: string;
  color?: { hex: string };
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

// Options for creating a Hygraph client
interface HygraphClientOptions {
  endpoint?: string;
  token?: string;
  cacheTag?: string; // Cache isolation tag: 'main' for main domain, 'tenant:{slug}' for tenants
}

export class HygraphClient {
  private endpoint: string | null;
  private token: string | null;
  private isConfigured: boolean;
  private cache: Map<string, { data: unknown; timestamp: number }> = new Map();
  private _schemaSupportsUnlisted: boolean | null = null;
  private _schemaSupportsColor: boolean | null = null;
  private _availableQueryFields: Set<string> | null = null;
  private _availableQueryFieldsTimestamp = 0;
  private _siteSettingsFields: Set<string> | null = null;
  private _siteSettingsFieldsTimestamp = 0;
  private cacheTag: string; // 'main' or 'tenant:{slug}' for cache isolation

  // In-memory cache durations (L1 cache, fast dedup within process)
  static readonly CACHE_TTL = {
    SHORT: 60000,    // 1 min - articles, dynamic content
    MEDIUM: 180000,  // 3 min - services, pricing
    LONG: 300000,    // 5 min - navigation, footer, settings (rarely change)
  };
  private defaultCacheDuration = HygraphClient.CACHE_TTL.SHORT;

  // Query name → cache tag mapping for automatic tag derivation
  // Used by Next.js Data Cache for selective invalidation via revalidateTag()
  private static readonly QUERY_TAG_MAP: Record<string, string> = {
    GetArticles: 'articles',
    GetArticleBySlug: 'articles',
    SearchArticles: 'articles',
    GetArticlesByCategory: 'articles',
    GetCategories: 'categories',
    GetHeaderData: 'settings',
    GetHeaderDataFull: 'settings',
    GetFooterData: 'settings',
    GetSiteLogo: 'settings',
    GetServiceTiers: 'services',
    GetServices: 'services',
    GetServiceBySlug: 'services',
    GetSLAHighlights: 'services',
    GetServicesPageData: 'services',
    GetServicesPageContent: 'services',
    HasServices: 'services',
    HasServiceTiers: 'services',
    GetHelpfulResources: 'services',
    GetContactPageData: 'contact',
    GetContactChannels: 'contact',
    GetResponseTimeItems: 'contact',
    GetContactPageSettings: 'contact',
    HasContactPageSettings: 'contact',
    GetTicketCategories: 'tickets',
    GetLandingPageContent: 'landing',
    HasLandingPageContent: 'landing',
    GetPricingPageContent: 'services',
    GetTestimonials: 'services',
    GetSignupConfig: 'settings',
    GetOnboardingConfig: 'settings',
  };

  /**
   * Clear the internal query cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Create a Hygraph client
   * @param options - Optional endpoint and token. If not provided, uses env vars.
   */
  constructor(options?: HygraphClientOptions) {
    this.endpoint = options?.endpoint ?? process.env.HYGRAPH_ENDPOINT ?? null;
    this.token = options?.token ?? process.env.HYGRAPH_TOKEN ?? null;
    // Only endpoint is required — token is optional for public Content API
    this.isConfigured = !!this.endpoint;
    this.cacheTag = options?.cacheTag || 'main';

    // Only log for default client (not per-tenant)
    if (!options && this.isConfigured) {
      console.log('[Hygraph] Default client configured');
    }
  }

  /**
   * Check if Hygraph is properly configured
   */
  isAvailable(): boolean {
    return this.isConfigured;
  }

  /**
   * Execute a GraphQL query
   */
  private async query<T>(
    queryString: string,
    variables?: Record<string, unknown>,
    ttl?: number
  ): Promise<T | null> {
    // Extract query name for logging
    const queryMatch = queryString.match(/query\s+(\w+)/);
    const queryName = queryMatch ? queryMatch[1] : 'Unknown';

    console.log(`[Hygraph] ${queryName}: Starting query...`);

    if (!this.isConfigured || !this.endpoint) {
      console.log(`[Hygraph] ${queryName}: Client not configured (endpoint: ${!!this.endpoint}, token: ${!!this.token})`);
      return null;
    }

    // Check cache with configurable TTL
    const cacheDuration = ttl ?? this.defaultCacheDuration;
    const cacheKey = JSON.stringify({ queryString, variables });
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cacheDuration) {
      console.log(`[Hygraph] ${queryName}: Returning cached result (age: ${Date.now() - cached.timestamp}ms)`);
      return cached.data as T;
    }

    try {
      // Derive cache tags from query name for selective invalidation
      const contentTag = HygraphClient.QUERY_TAG_MAP[queryName];
      const fetchTags = [this.cacheTag, ...(contentTag ? [contentTag] : [])];
      // Longer revalidation for settings (24hr), standard for content (1hr)
      // These are safety nets — webhook invalidation (Phase 3) provides real-time freshness
      const revalidateSeconds = cacheDuration >= HygraphClient.CACHE_TTL.LONG ? 86400 : 3600;

      console.log(`[Hygraph] ${queryName}: Fetching (revalidate: ${revalidateSeconds}s, tags: [${fetchTags.join(', ')}])...`);
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.token && { Authorization: `Bearer ${this.token}` }),
        },
        body: JSON.stringify({
          query: queryString,
          variables,
        }),
        // Next.js Data Cache: persistent cache with tag-based invalidation
        // L1: in-memory cache (60s-5min) → L2: Next.js Data Cache (1hr-24hr) → L3: Hygraph API
        next: {
          revalidate: revalidateSeconds,
          tags: fetchTags,
        },
      });

      console.log(`[Hygraph] ${queryName}: Response status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        // Log full error for debugging
        console.error(`[Hygraph] ${queryName}: HTTP error ${response.status}:`, errorText);
        // Check if this is a "field not defined" error (model doesn't exist in CMS)
        if (errorText.includes('is not defined in')) {
          // Extract the field name from error for debugging
          const match = errorText.match(/["']([^"']+)["'] is not defined/);
          console.error(`[Hygraph] ${queryName}: Missing field: ${match?.[1] || 'unknown'}`);
        }
        return null;
      }

      const result: GraphQLResponse<T> = await response.json();

      if (result.errors) {
        // Always log errors for debugging
        console.error(`[Hygraph] ${queryName}: GraphQL errors:`, JSON.stringify(result.errors, null, 2));

        // Check if all errors are "field not defined" (optional model doesn't exist)
        const allFieldNotDefined = result.errors.every(
          (e) => e.message?.includes('is not defined')
        );
        if (allFieldNotDefined) {
          console.log(`[Hygraph] ${queryName}: Model/field not defined (optional)`);
        }
        return null;
      }

      // Cache the result
      if (result.data) {
        this.cache.set(cacheKey, { data: result.data, timestamp: Date.now() });
        console.log(`[Hygraph] ${queryName}: Success, cached result`);
      } else {
        console.log(`[Hygraph] ${queryName}: No data in response`);
      }

      return result.data || null;
    } catch (error) {
      console.error(`[Hygraph] ${queryName}: Exception:`, error);
      return null;
    }
  }

  /**
   * Discover which root-level query fields exist on this Hygraph schema.
   * Uses GraphQL introspection. Result cached for 30 minutes (schemas rarely change).
   * Cost: 1 query on first call, then free from cache.
   */
  private async getAvailableQueryFields(): Promise<Set<string>> {
    // Return cached result if still valid (30 min TTL)
    if (this._availableQueryFields && Date.now() - this._availableQueryFieldsTimestamp < 30 * 60 * 1000) {
      return this._availableQueryFields;
    }

    const data = await this.query<{
      __schema: { queryType: { fields: { name: string }[] } };
    }>(`
      query IntrospectQueryFields {
        __schema {
          queryType {
            fields { name }
          }
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    const fields = new Set(
      data?.__schema?.queryType?.fields?.map((f) => f.name) ?? []
    );

    this._availableQueryFields = fields;
    this._availableQueryFieldsTimestamp = Date.now();

    console.log(`[Hygraph] Schema introspection: ${fields.size} root query fields available`);
    return fields;
  }

  /**
   * Discover fields available on SiteSettings so optional fields can be queried
   * only when the connected Hygraph project actually has them.
   */
  private async getSiteSettingsFields(): Promise<Set<string>> {
    if (this._siteSettingsFields && Date.now() - this._siteSettingsFieldsTimestamp < 30 * 60 * 1000) {
      return this._siteSettingsFields;
    }

    const data = await this.query<{
      __type: { fields: { name: string }[] } | null;
    }>(`
      query IntrospectSiteSettingsFields {
        __type(name: "SiteSettings") {
          fields { name }
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    if (!data?.__type?.fields) {
      return new Set();
    }

    const fields = new Set(data.__type.fields.map((f) => f.name));

    this._siteSettingsFields = fields;
    this._siteSettingsFieldsTimestamp = Date.now();

    console.log(`[Hygraph] SiteSettings introspection: ${fields.size} fields available`);
    return fields;
  }

  private async getSiteLogoUrl(): Promise<string | undefined> {
    const fields = await this.getSiteSettingsFields();
    if (!fields.has('logoIcon')) return undefined;

    const logoData = await this.query<{
      siteSettingsEntries: Array<{ logoIcon?: { url: string } }>;
    }>(`
      query GetSiteLogo {
        siteSettingsEntries(first: 1) {
          logoIcon { url }
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    return logoData?.siteSettingsEntries?.[0]?.logoIcon?.url;
  }

  /**
   * Check if this Hygraph schema supports the `unlisted` field on Articles.
   * Result is cached on the client instance to avoid repeated probe queries.
   */
  private async checkUnlistedSupport(): Promise<boolean> {
    if (this._schemaSupportsUnlisted !== null) {
      return this._schemaSupportsUnlisted;
    }

    // Probe with a minimal query that includes the unlisted field
    const probe = await this.query<{ articles: { slug: string }[] }>(`
      query ProbeUnlisted {
        articles(first: 1) {
          slug
          unlisted
        }
      }
    `);

    this._schemaSupportsUnlisted = probe !== null;
    console.log(`[Hygraph] Schema supports 'unlisted' field: ${this._schemaSupportsUnlisted}`);
    return this._schemaSupportsUnlisted;
  }

  /**
   * Get slugs of unlisted articles (hidden from listings/search).
   * Returns empty set if the schema doesn't support the unlisted field.
   */
  private async getUnlistedSlugs(): Promise<Set<string>> {
    const supports = await this.checkUnlistedSupport();
    if (!supports) return new Set();

    const data = await this.query<{ articles: { slug: string }[] }>(`
      query GetUnlistedSlugs {
        articles(where: { unlisted: true }, first: 100) {
          slug
        }
      }
    `);

    if (!data?.articles) return new Set();
    return new Set(data.articles.map((a) => a.slug));
  }

  /**
   * Get all articles
   */
  async getArticles(): Promise<Article[]> {
    console.log('[Hygraph] getArticles called, isConfigured:', this.isConfigured);
    const [data, unlistedSlugs] = await Promise.all([
      this.query<{ articles: HygraphArticle[] }>(`
        query GetArticles {
          articles(first: 100, orderBy: createdAt_ASC) {
            slug
            title
            excerpt
            content {
              raw
              text
            }
            category
            keywords
            icon
            readTime
          }
        }
      `),
      this.getUnlistedSlugs(),
    ]);

    console.log('[Hygraph] getArticles response:', data ? `${data.articles?.length || 0} articles` : 'null');
    if (!data?.articles) {
      return [];
    }

    return data.articles
      .filter((article) => !unlistedSlugs.has(article.slug))
      .map((article) => this.transformArticle(article));
  }

  /**
   * Get all categories
   */
  async getCategories(): Promise<ArticleCategory[]> {
    // Try with color field first; fall back without it for schemas that lack it
    if (this._schemaSupportsColor !== false) {
      const data = await this.query<{ articleCategories: HygraphCategory[] }>(`
        query GetCategories {
          articleCategories(first: 50) {
            slug
            name
            description
            icon
            color { hex }
          }
        }
      `);

      if (data?.articleCategories) {
        this._schemaSupportsColor = true;
        return data.articleCategories.map((cat) => ({
          id: cat.slug,
          slug: cat.slug,
          name: cat.name,
          description: cat.description || '',
          icon: cat.icon || this.getCategoryIcon(cat.slug),
          color: cat.color?.hex,
        }));
      }

      // Query failed — color field likely doesn't exist, try without it
      if (this._schemaSupportsColor === null) {
        this._schemaSupportsColor = false;
        console.log('[Hygraph] Schema does not support color field on categories, retrying without it');
      }
    }

    // Fallback query without color field
    const data = await this.query<{ articleCategories: HygraphCategory[] }>(`
      query GetCategories {
        articleCategories(first: 50) {
          slug
          name
          description
          icon
        }
      }
    `);

    if (!data?.articleCategories) {
      return [];
    }

    return data.articleCategories.map((cat) => ({
      id: cat.slug,
      slug: cat.slug,
      name: cat.name,
      description: cat.description || '',
      icon: cat.icon || this.getCategoryIcon(cat.slug),
    }));
  }

  /**
   * Get article by slug
   */
  async getArticleBySlug(slug: string): Promise<Article | null> {
    const data = await this.query<{ article: HygraphArticle | null }>(
      `
      query GetArticle($slug: String!) {
        article(where: { slug: $slug }) {
          slug
          title
          excerpt
          content {
            raw
            text
          }
          category
          keywords
          icon
          readTime
        }
      }
    `,
      { slug }
    );

    if (!data?.article) {
      return null;
    }

    return this.transformArticle(data.article);
  }

  /**
   * Search articles
   * Searches title and excerpt fields via GraphQL
   * Note: Rich Text content cannot be filtered in Hygraph WHERE clauses
   */
  async searchArticles(query: string): Promise<Article[]> {
    // GraphQL search on title and excerpt (both support _contains)
    const [data, unlistedSlugs] = await Promise.all([
      this.query<{ articles: HygraphArticle[] }>(
        `
        query SearchArticles($query: String!) {
          articles(
            where: {
              OR: [
                { title_contains: $query }
                { excerpt_contains: $query }
              ]
            }
            first: 20
          ) {
            slug
            title
            excerpt
            content {
              raw
              text
            }
            category
            keywords
            icon
            readTime
          }
        }
      `,
        { query }
      ),
      this.getUnlistedSlugs(),
    ]);

    if (!data?.articles) {
      return [];
    }

    return data.articles
      .filter((article) => !unlistedSlugs.has(article.slug))
      .map((article) => this.transformArticle(article));
  }

  /**
   * Get articles by category
   */
  async getArticlesByCategory(categorySlug: string): Promise<Article[]> {
    const [data, unlistedSlugs] = await Promise.all([
      this.query<{ articles: HygraphArticle[] }>(
        `
        query GetArticlesByCategory($categorySlug: String!) {
          articles(
            where: { category: $categorySlug }
            first: 100
            orderBy: createdAt_ASC
          ) {
            slug
            title
            excerpt
            content {
              raw
              text
            }
            category
            keywords
            icon
            readTime
          }
        }
      `,
        { categorySlug }
      ),
      this.getUnlistedSlugs(),
    ]);

    if (!data?.articles) {
      return [];
    }

    return data.articles
      .filter((article) => !unlistedSlugs.has(article.slug))
      .map((article) => this.transformArticle(article));
  }

  /**
   * Get site theme configuration
   * @deprecated SiteTheme model removed - themes are now predefined at subdomain creation
   * This method is kept for backwards compatibility but always returns null
   */
  async getSiteTheme(): Promise<{ name?: string; accentPrimary: string } | null> {
    // SiteTheme model has been removed from the schema
    // Themes are now selected at subdomain creation time and stored in the database
    return null;
  }

  /**
   * Transform Hygraph article to our Article type
   */
  private transformArticle(article: HygraphArticle): Article {
    // category is a simple string field (slug), not a relation
    const categorySlug = typeof article.category === 'string'
      ? article.category
      : 'general';

    // Get content - prefer raw AST for rich text rendering, fallback to markdown/text
    let content: ArticleContent;
    let textContent = ''; // For excerpt/readTime estimation

    // Debug logging
    console.log('[transformArticle] raw exists:', !!article.content?.raw);
    console.log('[transformArticle] raw type:', typeof article.content?.raw);

    if (article.content?.raw) {
      // Rich text AST (preferred) - use directly with RichTextRenderer
      content = article.content.raw;
      textContent = article.content.text || '';
      console.log('[transformArticle] Using raw AST, has children:', !!(content as any)?.children);
    } else if (article.content?.markdown) {
      // Legacy markdown string
      content = article.content.markdown;
      textContent = article.content.markdown;
    } else if (article.content?.html) {
      content = this.htmlToMarkdown(article.content.html);
      textContent = content;
    } else if (article.content?.text) {
      content = article.content.text;
      textContent = article.content.text;
    } else {
      content = '';
      textContent = '';
    }

    return {
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt || this.extractExcerpt(textContent),
      category: categorySlug,
      content,
      keywords: Array.isArray(article.keywords) ? article.keywords : [],
      icon: article.icon || 'Article',
      readTime: article.readTime || this.estimateReadTime(textContent),
      topic: 'general',
      relatedSlugs: [],
    };
  }

  /**
   * Convert name to URL-friendly slug
   */
  private nameToSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  /**
   * Convert HTML to markdown
   */
  private htmlToMarkdown(html: string): string {
    return html
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, '### $1\n\n')
      .replace(/<strong>(.*?)<\/strong>/gi, '**$1**')
      .replace(/<b>(.*?)<\/b>/gi, '**$1**')
      .replace(/<em>(.*?)<\/em>/gi, '*$1*')
      .replace(/<i>(.*?)<\/i>/gi, '*$1*')
      .replace(/<code>(.*?)<\/code>/gi, '`$1`')
      .replace(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
      .replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, '![$2]($1)\n\n')
      .replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, '![]($1)\n\n')
      .replace(/<ul[^>]*>/gi, '')
      .replace(/<\/ul>/gi, '\n')
      .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
      .replace(/<p[^>]*>(.*?)<\/p>/gi, '$1\n\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&nbsp;/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /**
   * Extract excerpt from content
   */
  private extractExcerpt(content: string): string {
    const text = content.replace(/<[^>]*>/g, '').replace(/[#*`]/g, '').trim();
    return text.length > 150 ? text.slice(0, 150) + '...' : text;
  }

  /**
   * Estimate read time based on content length
   */
  private estimateReadTime(content: string): number {
    const words = content.split(/\s+/).length;
    return Math.max(1, Math.ceil(words / 200));
  }

  /**
   * Get default icon for category
   */
  private getCategoryIcon(slug: string): string {
    const iconMap: Record<string, string> = {
      'getting-started': 'Rocket',
      'faq': 'Question',
      'troubleshooting': 'Wrench',
      'guides': 'BookOpen',
      'tutorials': 'GraduationCap',
      'api': 'Code',
      'security': 'Shield',
      'billing': 'CreditCard',
      'account': 'User',
      'integrations': 'Plug',
      'general': 'FileText',
    };
    return iconMap[slug] || 'Article';
  }

  // ==========================================
  // SERVICES
  // ==========================================

  /**
   * Get all services
   * Grid: 1 col (mobile) → 2 cols (tablet) → 3 cols (desktop)
   * Recommended: 3-9 services | Max: 12 for good UX
   */
  async getServices(): Promise<Service[]> {
    const data = await this.query<{ services: HygraphService[] }>(`
      query GetServices {
        services(first: 12, orderBy: order_ASC) {
          id
          name
          slug
          tagline
          description
          icon
          color
          features
          order
          priceLabel
          buttonText
          buttonUrl
        }
      }
    `);

    if (!data?.services) {
      return [];
    }

    return data.services.map((service) => this.transformService(service));
  }

  /**
   * Get service by slug
   */
  async getServiceBySlug(slug: string): Promise<Service | null> {
    const data = await this.query<{ service: HygraphService | null }>(
      `
      query GetService($slug: String!) {
        service(where: { slug: $slug }) {
          id
          name
          slug
          tagline
          description
          icon
          color
          features
          order
          priceLabel
          buttonText
          buttonUrl
        }
      }
    `,
      { slug }
    );

    if (!data?.service) {
      return null;
    }

    return this.transformService(data.service);
  }

  /**
   * Get all service tiers (pricing plans)
   * Grid: 1 col (mobile) → 2 cols (tablet) → 3-4 cols (desktop)
   * Recommended: 3 tiers (Free/Pro/Enterprise) | Max: 4 tiers
   */
  async getServiceTiers(): Promise<ServiceTier[]> {
    const data = await this.query<{ serviceTiers: HygraphServiceTier[] }>(`
      query GetServiceTiers {
        serviceTiers(first: 4, orderBy: order_ASC) {
          id
          name
          slug
          description
          features
          responseTime
          availability
          supportChannels
          highlighted
          order
          accentColor { hex }
          price
          buttonText
          buttonUrl
        }
      }
    `);

    if (!data?.serviceTiers) {
      return [];
    }

    return data.serviceTiers.map((tier) => this.transformServiceTier(tier));
  }

  /**
   * Get SLA highlights (trust badges/metrics)
   * Grid: 2 cols (mobile) → 3 cols (tablet) → 5-6 cols (desktop)
   * Recommended: 4-5 highlights | Max: 6 for single row
   */
  async getSLAHighlights(): Promise<SLAHighlight[]> {
    const data = await this.query<{ sLAHighlights: HygraphSLAHighlight[] }>(`
      query GetSLAHighlights {
        sLAHighlights(first: 6, orderBy: order_ASC) {
          id
          title
          description
          icon
          order
          statValue
        }
      }
    `);

    if (!data?.sLAHighlights) {
      return [];
    }

    return data.sLAHighlights.map((highlight) => this.transformSLAHighlight(highlight));
  }

  /**
   * Check if services are enabled (any services exist in CMS)
   */
  async hasServices(): Promise<boolean> {
    const data = await this.query<{ servicesConnection: { aggregate: { count: number } } }>(`
      query HasServices {
        servicesConnection {
          aggregate {
            count
          }
        }
      }
    `);

    return (data?.servicesConnection?.aggregate?.count ?? 0) > 0;
  }

  /**
   * Transform Hygraph service to our Service type
   */
  private transformService(service: HygraphService): Service {
    return {
      id: service.slug || service.id,
      name: service.name,
      slug: service.slug,
      tagline: service.tagline || '',
      description: service.description,
      icon: service.icon || 'Wrench',
      color: service.color || 'var(--accent-primary)',
      features: service.features || [],
      order: service.order ?? 0,
      priceLabel: service.priceLabel,
      buttonText: service.buttonText,
      buttonUrl: service.buttonUrl,
    };
  }

  /**
   * Transform Hygraph service tier
   */
  private transformServiceTier(tier: HygraphServiceTier): ServiceTier {
    return {
      id: tier.slug || tier.id,
      name: tier.name,
      slug: tier.slug,
      description: tier.description || '',
      features: tier.features || [],
      responseTime: tier.responseTime || 'Contact us',
      availability: tier.availability || 'Business hours',
      supportChannels: tier.supportChannels || 'Email',
      highlighted: tier.highlighted ?? false,
      order: tier.order ?? 0,
      accentColor: tier.accentColor?.hex,
      price: tier.price,
      buttonText: tier.buttonText,
      buttonUrl: tier.buttonUrl,
    };
  }

  /**
   * Transform SLA highlight
   */
  private transformSLAHighlight(highlight: HygraphSLAHighlight): SLAHighlight {
    return {
      id: highlight.id,
      title: highlight.title,
      description: highlight.description,
      icon: highlight.icon || 'Check',
      order: highlight.order ?? 0,
      statValue: highlight.statValue,
    };
  }

  /**
   * Transform testimonial
   */
  private transformTestimonial(testimonial: HygraphTestimonial): Testimonial {
    return {
      id: testimonial.id,
      name: testimonial.name,
      quote: testimonial.quote,
      pictureUrl: testimonial.picture?.url,
      url: testimonial.url,
      order: testimonial.order ?? 0,
    };
  }

  // ==========================================
  // HELPFUL RESOURCES
  // ==========================================

  /**
   * Get helpful resources (CMS-driven links section)
   * Grid: 1 col (mobile) → 3 cols (desktop)
   * If empty, section is hidden
   */
  async getHelpfulResources(): Promise<HelpfulResource[]> {
    const data = await this.query<{ helpfulResources: HygraphHelpfulResource[] }>(`
      query GetHelpfulResources {
        helpfulResources(first: 6, orderBy: order_ASC) {
          id
          title
          description
          icon
          url
          color { hex }
          order
        }
      }
    `);

    if (!data?.helpfulResources) {
      return [];
    }

    return data.helpfulResources.map((resource) => this.transformHelpfulResource(resource));
  }

  /**
   * Transform helpful resource
   */
  private transformHelpfulResource(resource: HygraphHelpfulResource): HelpfulResource {
    return {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      icon: resource.icon || 'BookOpenText',
      url: resource.url,
      color: resource.color?.hex,
      order: resource.order ?? 0,
    };
  }

  // ==========================================
  // SERVICES PAGE CONTENT
  // ==========================================

  /**
   * Get services page content (section titles and descriptions)
   * Returns defaults if not configured in CMS
   */
  async getServicesPageContent(): Promise<ServicesPageContent> {
    const data = await this.query<{ servicesPageContents: HygraphServicesPageContent[] }>(`
      query GetServicesPageContent {
        servicesPageContents(first: 1) {
          heroTitle
          heroSubtitle
          servicesTitle
          servicesSubtitle
          slaTitle
          slaSubtitle
          resourcesTitle
          resourcesSubtitle
          ctaTitle
          ctaSubtitle
        }
      }
    `);

    const content = data?.servicesPageContents?.[0];

    // Return with sensible defaults if no CMS content
    return {
      heroTitle: content?.heroTitle || 'Discord Solutions That Scale',
      heroSubtitle: content?.heroSubtitle || 'From managed bot services to custom development, we provide comprehensive solutions to help your Discord community thrive.',
      servicesTitle: content?.servicesTitle || 'What We Offer',
      servicesSubtitle: content?.servicesSubtitle || 'Choose from our range of professional services designed to meet the needs of Discord communities of all sizes.',
      slaTitle: content?.slaTitle || 'Service Level Agreements',
      slaSubtitle: content?.slaSubtitle || 'We stand behind our services with clear, transparent SLAs that give you peace of mind.',
      resourcesTitle: content?.resourcesTitle || 'Helpful Resources',
      resourcesSubtitle: content?.resourcesSubtitle || 'Explore our knowledge base to learn more about what we offer.',
      ctaTitle: content?.ctaTitle || 'Ready to get started?',
      ctaSubtitle: content?.ctaSubtitle || "Let's discuss how we can help your Discord community succeed.",
    };
  }

  // ==========================================
  // CONTACT PAGE DATA
  // ==========================================

  /**
   * Get contact page settings (for /support/contact page)
   * Returns defaults if not configured in CMS
   */
  async getContactPageSettings(): Promise<ContactPageSettings> {
    const data = await this.query<{ contactPageSettingsEntries: HygraphContactPageSettings[] }>(`
      query GetContactPageSettings {
        contactPageSettingsEntries(first: 1) {
          pageTitle
          pageSubtitle
          discordUrl
          emailAddress
          responseSectionTitle
          responseSectionNote
          showResponseTimes
        }
      }
    `);

    const settings = data?.contactPageSettingsEntries?.[0];

    return {
      pageTitle: settings?.pageTitle,
      pageSubtitle: settings?.pageSubtitle,
      discordUrl: settings?.discordUrl,
      emailAddress: settings?.emailAddress,
      responseSectionTitle: settings?.responseSectionTitle,
      responseSectionNote: settings?.responseSectionNote,
      showResponseTimes: settings?.showResponseTimes,
    };
  }

  /**
   * Check if contact page settings exist in CMS
   * Returns true if ContactPageSettings entry exists (contact page is configured)
   */
  async hasContactPageSettings(): Promise<boolean> {
    const data = await this.query<{ contactPageSettingsEntries: { id: string }[] }>(`
      query HasContactPageSettings {
        contactPageSettingsEntries(first: 1) {
          id
        }
      }
    `);

    return (data?.contactPageSettingsEntries?.length ?? 0) > 0;
  }

  /**
   * Check if landing page content exists in CMS (lightweight — only fetches id)
   */
  async hasLandingPageContent(): Promise<boolean> {
    const data = await this.query<{ landingPageContents: { id: string }[] }>(`
      query HasLandingPageContent {
        landingPageContents(first: 1) {
          id
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    return (data?.landingPageContents?.length ?? 0) > 0;
  }

  /**
   * Check if service tiers exist in CMS (lightweight — only fetches id)
   */
  async hasServiceTiers(): Promise<boolean> {
    const data = await this.query<{ serviceTiers: { id: string }[] }>(`
      query HasServiceTiers {
        serviceTiers(first: 1) {
          id
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    return (data?.serviceTiers?.length ?? 0) > 0;
  }

  /**
   * Get contact channels for contact page
   * Returns enabled channels sorted by order
   */
  async getContactChannels(): Promise<ContactChannel[]> {
    const data = await this.query<{ contactChannels: HygraphContactChannel[] }>(`
      query GetContactChannels {
        contactChannels(first: 10, orderBy: order_ASC) {
          id
          name
          slug
          description
          icon
          color
          url
          external
          responseTime
          bestFor
          features
          order
          enabled
        }
      }
    `);

    if (!data?.contactChannels) {
      return [];
    }

    return data.contactChannels
      .filter((channel) => channel.enabled !== false) // Only return enabled channels
      .map((channel) => this.transformContactChannel(channel));
  }

  /**
   * Get response time items for contact page
   * Returns items sorted by order
   */
  async getResponseTimeItems(): Promise<ResponseTimeItem[]> {
    const data = await this.query<{ responseTimeItems: HygraphResponseTimeItem[] }>(`
      query GetResponseTimeItems {
        responseTimeItems(first: 10, orderBy: order_ASC) {
          id
          label
          time
          color
          order
        }
      }
    `);

    if (!data?.responseTimeItems) {
      return [];
    }

    return data.responseTimeItems.map((item) => this.transformResponseTimeItem(item));
  }

  /**
   * Get all contact page data in a single combined query
   * Reduces API calls from 3 to 1
   */
  async getContactPageData(): Promise<ContactPageData> {
    const data = await this.query<{
      contactPageSettingsEntries: HygraphContactPageSettings[];
      contactChannels: HygraphContactChannel[];
      responseTimeItems: HygraphResponseTimeItem[];
    }>(`
      query GetContactPageData {
        contactPageSettingsEntries(first: 1) {
          pageTitle
          pageSubtitle
          discordUrl
          emailAddress
          responseSectionTitle
          responseSectionNote
          showResponseTimes
        }
        contactChannels(first: 10, orderBy: order_ASC) {
          id
          name
          slug
          description
          icon
          color
          url
          external
          responseTime
          bestFor
          features
          order
          enabled
        }
        responseTimeItems(first: 10, orderBy: order_ASC) {
          id
          label
          time
          color
          order
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.MEDIUM);

    // Transform settings
    const settingsData = data?.contactPageSettingsEntries?.[0];
    const settings: ContactPageSettings = {
      pageTitle: settingsData?.pageTitle,
      pageSubtitle: settingsData?.pageSubtitle,
      discordUrl: settingsData?.discordUrl,
      emailAddress: settingsData?.emailAddress,
      responseSectionTitle: settingsData?.responseSectionTitle,
      responseSectionNote: settingsData?.responseSectionNote,
      showResponseTimes: settingsData?.showResponseTimes,
    };

    // Transform channels (filter to enabled only)
    const channels = (data?.contactChannels || [])
      .filter((channel) => channel.enabled !== false)
      .map((channel) => this.transformContactChannel(channel));

    // Transform response times
    const responseTimes = (data?.responseTimeItems || [])
      .map((item) => this.transformResponseTimeItem(item));

    return {
      settings,
      channels,
      responseTimes,
    };
  }

  /**
   * Transform Hygraph contact channel to our ContactChannel type
   */
  private transformContactChannel(channel: HygraphContactChannel): ContactChannel {
    return {
      id: channel.id,
      name: channel.name,
      slug: channel.slug,
      description: channel.description || '',
      icon: channel.icon || 'ChatCircle',
      color: channel.color || 'var(--accent-primary)',
      url: channel.url,
      external: channel.external ?? false,
      responseTime: channel.responseTime || '',
      bestFor: channel.bestFor || [],
      features: channel.features || [],
      order: channel.order ?? 0,
      enabled: channel.enabled ?? true,
    };
  }

  /**
   * Transform Hygraph response time item
   */
  private transformResponseTimeItem(item: HygraphResponseTimeItem): ResponseTimeItem {
    return {
      id: item.id,
      label: item.label,
      time: item.time,
      color: item.color || 'var(--accent-primary)',
      order: item.order ?? 0,
    };
  }

  // ==========================================
  // SERVICES PAGE DATA (Introspection + Combined Query)
  // ==========================================

  /**
   * Get all services page data.
   * Uses schema introspection to discover which models exist, then builds
   * a single combined query with only available fields. Missing models
   * gracefully return empty arrays instead of breaking the page.
   *
   * Cost: 2 requests on first call (introspection + data), 1 after introspection is cached.
   */
  async getServicesPageData(): Promise<{
    services: Service[];
    serviceTiers: ServiceTier[];
    slaHighlights: SLAHighlight[];
    testimonials: Testimonial[];
    helpfulResources: HelpfulResource[];
    pageContent: ServicesPageContent;
  }> {
    // Discover which query fields this schema supports
    const available = await this.getAvailableQueryFields();

    // Build combined query with only existing models
    const queryParts: string[] = [];

    if (available.has('services')) {
      queryParts.push(`services(first: 12, orderBy: order_ASC) {
        id name slug tagline description icon color features order priceLabel buttonText buttonUrl
      }`);
    }
    if (available.has('serviceTiers')) {
      queryParts.push(`serviceTiers(first: 4, orderBy: order_ASC) {
        id name slug description features responseTime availability supportChannels highlighted order accentColor { hex } price buttonText buttonUrl
      }`);
    }
    if (available.has('sLAHighlights')) {
      queryParts.push(`sLAHighlights(first: 6, orderBy: order_ASC) {
        id title description icon order statValue
      }`);
    }
    if (available.has('testimonials')) {
      queryParts.push(`testimonials(first: 12, orderBy: order_ASC) {
        id name quote picture { url } url order
      }`);
    }
    if (available.has('helpfulResources')) {
      queryParts.push(`helpfulResources(first: 6, orderBy: order_ASC) {
        id title description icon url color { hex } order
      }`);
    }
    if (available.has('servicesPageContents')) {
      queryParts.push(`servicesPageContents(first: 1) {
        heroTitle heroSubtitle servicesTitle servicesSubtitle slaTitle slaSubtitle resourcesTitle resourcesSubtitle ctaTitle ctaSubtitle
      }`);
    }

    // If no models at all, return empty defaults
    if (queryParts.length === 0) {
      console.log('[Hygraph] getServicesPageData: no services-related models in schema');
      return { services: [], serviceTiers: [], slaHighlights: [], testimonials: [], helpfulResources: [], pageContent: this.defaultServicesPageContent() };
    }

    // Single combined query with only the models that exist
    const data = await this.query<{
      services?: HygraphService[];
      serviceTiers?: HygraphServiceTier[];
      sLAHighlights?: HygraphSLAHighlight[];
      testimonials?: HygraphTestimonial[];
      helpfulResources?: HygraphHelpfulResource[];
      servicesPageContents?: HygraphServicesPageContent[];
    }>(`query GetServicesPageData { ${queryParts.join('\n')} }`, undefined, HygraphClient.CACHE_TTL.MEDIUM);

    console.log('[Hygraph] getServicesPageData result:', {
      servicesCount: data?.services?.length ?? 0,
      tiersCount: data?.serviceTiers?.length ?? 0,
      slaCount: data?.sLAHighlights?.length ?? 0,
      testimonialsCount: data?.testimonials?.length ?? 0,
      resourcesCount: data?.helpfulResources?.length ?? 0,
      hasPageContent: !!data?.servicesPageContents?.[0],
    });

    const services = (data?.services || []).map((s) => this.transformService(s));
    const serviceTiers = (data?.serviceTiers || []).map((t) => this.transformServiceTier(t));
    const slaHighlights = (data?.sLAHighlights || []).map((h) => this.transformSLAHighlight(h));
    const testimonials = (data?.testimonials || []).map((t) => this.transformTestimonial(t));
    const helpfulResources = (data?.helpfulResources || []).map((r) => this.transformHelpfulResource(r));

    const content = data?.servicesPageContents?.[0];
    const pageContent = this.defaultServicesPageContent(content);

    return { services, serviceTiers, slaHighlights, testimonials, helpfulResources, pageContent };
  }

  /** Default services page content with optional overrides from CMS */
  private defaultServicesPageContent(content?: HygraphServicesPageContent): ServicesPageContent {
    return {
      heroTitle: content?.heroTitle || 'Discord Solutions That Scale',
      heroSubtitle: content?.heroSubtitle || 'From managed bot services to custom development, we provide comprehensive solutions to help your Discord community thrive.',
      servicesTitle: content?.servicesTitle || 'What We Offer',
      servicesSubtitle: content?.servicesSubtitle || 'Choose from our range of professional services designed to meet the needs of Discord communities of all sizes.',
      slaTitle: content?.slaTitle || 'Service Level Agreements',
      slaSubtitle: content?.slaSubtitle || 'We stand behind our services with clear, transparent SLAs that give you peace of mind.',
      resourcesTitle: content?.resourcesTitle || 'Helpful Resources',
      resourcesSubtitle: content?.resourcesSubtitle || 'Explore our knowledge base to learn more about what we offer.',
      ctaTitle: content?.ctaTitle || 'Ready to get started?',
      ctaSubtitle: content?.ctaSubtitle || "Let's discuss how we can help your Discord community succeed.",
    };
  }

  // ==========================================
  // FOOTER DATA
  // ==========================================

  /**
   * Get footer data (settings + links) in a single query
   * Uses consolidated SiteSettings and NavigationLink models
   */
  async getFooterData(): Promise<{
    settings: FooterSettings;
    links: FooterLink[];
  }> {
    const data = await this.query<{
      siteSettingsEntries: HygraphSiteSettings[];
      navigationLinks: HygraphNavigationLink[];
    }>(`
      query GetFooterData {
        siteSettingsEntries(first: 1) {
          siteName
          subtitle
          tagline
          quickLinksTitle
          resourcesTitle
          communityTitle
          copyrightText
          privacyPolicyUrl
          termsOfServiceUrl
        }
        navigationLinks(
          where: { location_in: [footerQuickLinks, footerResources, footerCommunity] }
          first: 15
          orderBy: order_ASC
        ) {
          id
          title
          url
          icon
          external
          location
          order
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    const logoIconUrl = await this.getSiteLogoUrl();

    // Settings with defaults
    const s = data?.siteSettingsEntries?.[0];
    const settings: FooterSettings = {
      siteName: s?.siteName || 'Support Portal',
      subtitle: s?.subtitle || 'Help Center',
      tagline: s?.tagline || 'Get help with your Discord integrations and server management.',
      logoIcon: logoIconUrl,
      quickLinksTitle: s?.quickLinksTitle || 'Quick Links',
      resourcesTitle: s?.resourcesTitle || 'Resources',
      communityTitle: s?.communityTitle || 'Community',
      copyrightText: s?.copyrightText || 'Support Portal',
      privacyPolicyUrl: s?.privacyPolicyUrl || '#',
      termsOfServiceUrl: s?.termsOfServiceUrl || '#',
    };

    // Map location to section for backwards compatibility
    const locationToSection: Record<string, FooterLink['section']> = {
      footerQuickLinks: 'quickLinks',
      footerResources: 'resources',
      footerCommunity: 'community',
    };

    // Links with defaults if none exist
    let links: FooterLink[];
    if (data?.navigationLinks && data.navigationLinks.length > 0) {
      links = data.navigationLinks.map((link) => ({
        id: link.id,
        title: link.title,
        url: link.url,
        icon: link.icon,
        external: link.external ?? false,
        location: link.location as NavigationLocation,
        section: locationToSection[link.location] || 'quickLinks',
        order: link.order ?? 0,
      }));
    } else {
      // Default links when CMS is empty
      links = [
        { id: 'default-1', title: 'Support Hub', url: '/support', section: 'quickLinks', location: 'footerQuickLinks', external: false, order: 1 },
        { id: 'default-2', title: 'Knowledge Base', url: '/support/articles', section: 'quickLinks', location: 'footerQuickLinks', external: false, order: 2 },
        { id: 'default-3', title: 'Submit Ticket', url: '/support/ticket', section: 'quickLinks', location: 'footerQuickLinks', external: false, order: 3 },
        { id: 'default-4', title: 'Documentation', url: '#', icon: 'ArrowSquareOut', section: 'resources', location: 'footerResources', external: true, order: 1 },
        { id: 'default-5', title: 'Discord Server', url: '#', icon: 'ArrowSquareOut', section: 'community', location: 'footerCommunity', external: true, order: 1 },
        { id: 'default-6', title: 'Twitter', url: '#', icon: 'ArrowSquareOut', section: 'community', location: 'footerCommunity', external: true, order: 2 },
        { id: 'default-7', title: 'GitHub', url: '#', icon: 'ArrowSquareOut', section: 'community', location: 'footerCommunity', external: true, order: 3 },
      ];
    }

    return { settings, links };
  }

  // ==========================================
  // HEADER/NAVBAR DATA
  // ==========================================

  /**
   * Get header data (settings + nav links) in a single query
   * Uses consolidated SiteSettings and NavigationLink models
   */
  async getHeaderData(): Promise<{
    settings: HeaderSettings;
    navLinks: NavLink[];
  }> {
    // Query without logoIcon first (it can fail due to permission issues)
    // Use LONG TTL (5 min) - navigation/settings rarely change
    const data = await this.query<{
      siteSettingsEntries: HygraphSiteSettings[];
      navigationLinks: HygraphNavigationLink[];
    }>(`
      query GetHeaderData {
        siteSettingsEntries(first: 1) {
          siteName
          subtitle
        }
        navigationLinks(
          where: { location: header }
          first: 10
          orderBy: order_ASC
        ) {
          id
          title
          url
          icon
          order
        }
      }
    `, undefined, HygraphClient.CACHE_TTL.LONG);

    const logoIconUrl = await this.getSiteLogoUrl();

    // Settings with defaults
    const s = data?.siteSettingsEntries?.[0];
    const settings: HeaderSettings = {
      siteName: s?.siteName || 'Support Portal',
      subtitle: s?.subtitle || 'Help Center',
      logoIcon: logoIconUrl,
    };

    // Nav links with defaults if none exist
    let navLinks: NavLink[];
    if (data?.navigationLinks && data.navigationLinks.length > 0) {
      navLinks = data.navigationLinks.map((link) => ({
        id: link.id,
        title: link.title,
        url: link.url,
        icon: link.icon || 'House',
        order: link.order ?? 0,
      }));
    } else {
      // Default nav links when CMS is empty
      navLinks = [
        { id: 'default-1', title: 'Support Hub', url: '/support', icon: 'House', order: 1 },
        { id: 'default-2', title: 'Articles', url: '/support/articles', icon: 'BookOpenText', order: 2 },
        { id: 'default-3', title: 'Services', url: '/support/services', icon: 'Briefcase', order: 3 },
        { id: 'default-4', title: 'Submit Ticket', url: '/support/ticket', icon: 'PaperPlaneTilt', order: 4 },
        { id: 'default-5', title: 'Contact', url: '/support/contact', icon: 'Envelope', order: 5 },
      ];
    }

    return { settings, navLinks };
  }

  /**
   * Get header data + page availability flags using introspection.
   * Discovers which models exist, then builds a single query.
   * Never returns null — always provides settings + navLinks with defaults.
   */
  async getHeaderDataFull(): Promise<{
    settings: HeaderSettings;
    navLinks: NavLink[];
    hasContactPage: boolean;
    hasLandingPage: boolean;
    hasPricingPage: boolean;
  } | null> {
    const available = await this.getAvailableQueryFields();

    // Core fields always queried (siteSettings + navigation)
    const queryParts: string[] = [];

    const siteSettingsFields = available.has('siteSettingsEntries')
      ? await this.getSiteSettingsFields()
      : new Set<string>();
    const logoIconSelection = siteSettingsFields.has('logoIcon') ? 'logoIcon { url }' : '';

    if (available.has('siteSettingsEntries')) {
      queryParts.push(`siteSettingsEntries(first: 1) {
        siteName subtitle ${logoIconSelection}
      }`);
    }
    if (available.has('navigationLinks')) {
      queryParts.push(`navigationLinks(where: { location: header }, first: 10, orderBy: order_ASC) {
        id title url icon order
      }`);
    }

    // Optional page-existence checks — only include if model exists
    if (available.has('contactPageSettingsEntries')) {
      queryParts.push('contactCheck: contactPageSettingsEntries(first: 1) { id }');
    }
    if (available.has('landingPageContents')) {
      queryParts.push('landingCheck: landingPageContents(first: 1) { id }');
    }
    if (available.has('serviceTiers')) {
      queryParts.push('pricingCheck: serviceTiers(first: 1) { id }');
    }

    if (queryParts.length === 0) return null;

    const data = await this.query<{
      siteSettingsEntries?: HygraphSiteSettings[];
      navigationLinks?: HygraphNavigationLink[];
      contactCheck?: { id: string }[];
      landingCheck?: { id: string }[];
      pricingCheck?: { id: string }[];
    }>(`query GetHeaderDataFull { ${queryParts.join('\n')} }`, undefined, HygraphClient.CACHE_TTL.LONG);

    if (!data) return null;

    const s = data.siteSettingsEntries?.[0];
    const settings: HeaderSettings = {
      siteName: s?.siteName || 'Support Portal',
      subtitle: s?.subtitle || 'Help Center',
      logoIcon: s?.logoIcon?.url,
    };

    let navLinks: NavLink[];
    if (data.navigationLinks && data.navigationLinks.length > 0) {
      navLinks = data.navigationLinks.map((link) => ({
        id: link.id,
        title: link.title,
        url: link.url,
        icon: link.icon || 'House',
        order: link.order ?? 0,
      }));
    } else {
      navLinks = [
        { id: 'default-1', title: 'Support Hub', url: '/support', icon: 'House', order: 1 },
        { id: 'default-2', title: 'Articles', url: '/support/articles', icon: 'BookOpenText', order: 2 },
        { id: 'default-3', title: 'Services', url: '/support/services', icon: 'Briefcase', order: 3 },
        { id: 'default-4', title: 'Submit Ticket', url: '/support/ticket', icon: 'PaperPlaneTilt', order: 4 },
        { id: 'default-5', title: 'Contact', url: '/support/contact', icon: 'Envelope', order: 5 },
      ];
    }

    return {
      settings,
      navLinks,
      hasContactPage: (data.contactCheck?.length ?? 0) > 0,
      hasLandingPage: (data.landingCheck?.length ?? 0) > 0,
      hasPricingPage: (data.pricingCheck?.length ?? 0) > 0,
    };
  }

  // ==========================================
  // TICKET FORM DATA
  // ==========================================

  /**
   * Get ticket categories for the ticket form
   * Returns defaults if not configured in CMS
   */
  async getTicketCategories(): Promise<TicketCategory[]> {
    const data = await this.query<{ ticketCategories: HygraphTicketCategory[] }>(`
      query GetTicketCategories {
        ticketCategories(first: 20, orderBy: order_ASC) {
          categoryId
          name
          icon
          order
        }
      }
    `);

    if (data?.ticketCategories && data.ticketCategories.length > 0) {
      return data.ticketCategories.map((item) => ({
        id: item.categoryId || item.id,
        name: item.name,
        icon: item.icon || 'Question',
        order: item.order ?? 0,
      }));
    }

    // Return defaults if no CMS content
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
  // LANDING PAGE DATA
  // ==========================================

  /**
   * Get landing page content
   * Returns defaults if not configured in CMS
   */
  async getLandingPageContent(): Promise<LandingPageContent> {
    const data = await this.query<{
      landingPageContents: Array<{
        heroTitle?: string;
        heroHighlight?: string;
        heroSubtitle?: string;
        heroButtonText?: string;
        heroButtonUrl?: string;
        heroSecondaryButtonText?: string;
        heroSecondaryButtonUrl?: string;
        featuresTitle?: string;
        featuresSubtitle?: string;
        features?: Array<{
          title: string;
          description: string;
          icon?: string;
        }>;
        ctaTitle?: string;
        ctaSubtitle?: string;
        ctaButtonText?: string;
        ctaButtonLink?: string;
      }>;
    }>(`
      query GetLandingPageContent {
        landingPageContents(first: 1) {
          heroTitle
          heroHighlight
          heroSubtitle
          heroButtonText
          heroButtonUrl
          heroSecondaryButtonText
          heroSecondaryButtonUrl
          featuresTitle
          featuresSubtitle
          features {
            title
            description
            icon
          }
          ctaTitle
          ctaSubtitle
          ctaButtonText
          ctaButtonLink
        }
      }
    `);

    const content = data?.landingPageContents?.[0];

    // Transform features (component no longer has id, color, order)
    const features: LandingFeature[] = content?.features?.map((f) => ({
      title: f.title,
      description: f.description,
      icon: f.icon || 'Lightning',
    })) || [];

    // Return with defaults
    return {
      heroTitle: content?.heroTitle || 'Your Own',
      heroHighlight: content?.heroHighlight || 'Support Portal',
      heroSubtitle: content?.heroSubtitle || 'Create a professional support portal for your Discord community. Knowledge base, service catalog, and Jira integration — all under your brand.',
      heroButtonText: content?.heroButtonText || 'Get Started — $5/mo',
      heroButtonUrl: content?.heroButtonUrl || '/signup',
      heroSecondaryButtonText: content?.heroSecondaryButtonText,
      heroSecondaryButtonUrl: content?.heroSecondaryButtonUrl,
      featuresTitle: content?.featuresTitle || 'Everything You Need',
      featuresSubtitle: content?.featuresSubtitle || 'Launch a fully-featured support portal in minutes, not months.',
      features: features.length > 0 ? features : [
        { title: 'Knowledge Base', description: 'Create and organize help articles. Let your users find answers themselves with powerful search.', icon: 'BookOpenText' },
        { title: 'Custom Branding', description: 'Your subdomain, your logo, your colors. Make the portal feel like part of your brand.', icon: 'Palette' },
        { title: 'Discord Login', description: 'Users sign in with Discord. No passwords, no friction. Perfect for Discord communities.', icon: 'Discord' },
        { title: 'Service Catalog', description: 'Showcase your services and pricing tiers. Let customers know exactly what you offer.', icon: 'Briefcase' },
        { title: 'Ticket System', description: 'Users can submit support tickets. Integrates with Jira Service Desk for powerful workflows.', icon: 'Ticket' },
        { title: 'CMS Powered', description: 'Manage content with Hygraph CMS. Update articles and settings without touching code.', icon: 'Lightning' },
      ],
      ctaTitle: content?.ctaTitle || 'Ready to Get Started?',
      ctaSubtitle: content?.ctaSubtitle || 'Create your support portal today. $15 to start ($10 setup + $5 first month), then just $5/month. Cancel anytime.',
      ctaButtonText: content?.ctaButtonText || 'Create Your Portal',
      ctaButtonLink: content?.ctaButtonLink || '/signup',
    };
  }

  /**
   * Check if landing page content exists in CMS
   * Returns the content if exists, null if not configured
   * Used for optional tenant landing pages
   */
  async getLandingPageContentOrNull(): Promise<LandingPageContent | null> {
    console.log('[Hygraph] getLandingPageContentOrNull: starting query...');
    const data = await this.query<{
      landingPageContents: Array<{
        heroTitle?: string;
        heroHighlight?: string;
        heroSubtitle?: string;
        heroButtonText?: string;
        heroButtonUrl?: string;
        heroSecondaryButtonText?: string;
        heroSecondaryButtonUrl?: string;
        featuresTitle?: string;
        featuresSubtitle?: string;
        features?: Array<{
          title: string;
          description: string;
          icon?: string;
        }>;
        ctaTitle?: string;
        ctaSubtitle?: string;
        ctaButtonText?: string;
        ctaButtonLink?: string;
      }>;
    }>(`
      query GetLandingPageContent {
        landingPageContents(first: 1) {
          heroTitle
          heroHighlight
          heroSubtitle
          heroButtonText
          heroButtonUrl
          heroSecondaryButtonText
          heroSecondaryButtonUrl
          featuresTitle
          featuresSubtitle
          features {
            title
            description
            icon
          }
          ctaTitle
          ctaSubtitle
          ctaButtonText
          ctaButtonLink
        }
      }
    `);

    console.log('[Hygraph] getLandingPageContentOrNull: query result:', {
      hasData: !!data,
      contentsLength: data?.landingPageContents?.length ?? 0,
      firstContent: data?.landingPageContents?.[0] ? 'exists' : 'null',
      heroTitle: data?.landingPageContents?.[0]?.heroTitle ?? 'undefined',
    });

    const content = data?.landingPageContents?.[0];

    // Return null if no content exists in CMS
    if (!content || !content.heroTitle) {
      console.log('[Hygraph] getLandingPageContentOrNull: returning null (no content or no heroTitle)');
      return null;
    }

    // Transform features
    const features: LandingFeature[] = content.features?.map((f) => ({
      title: f.title,
      description: f.description,
      icon: f.icon || 'Lightning',
    })) || [];

    // Return content - buttons are optional (hidden if not set)
    return {
      heroTitle: content.heroTitle,
      heroHighlight: content.heroHighlight,
      heroSubtitle: content.heroSubtitle || '',
      heroButtonText: content.heroButtonText,
      heroButtonUrl: content.heroButtonUrl,
      heroSecondaryButtonText: content.heroSecondaryButtonText,
      heroSecondaryButtonUrl: content.heroSecondaryButtonUrl,
      featuresTitle: content.featuresTitle,
      featuresSubtitle: content.featuresSubtitle,
      features,
      ctaTitle: content.ctaTitle,
      ctaSubtitle: content.ctaSubtitle,
      ctaButtonText: content.ctaButtonText,
      ctaButtonLink: content.ctaButtonLink,
    };
  }

  // ==========================================
  // PRICING PAGE DATA
  // ==========================================

  /**
   * Get pricing page content
   * Returns defaults if not configured in CMS
   */
  async getPricingPageContent(): Promise<PricingPageContent> {
    const data = await this.query<{
      pricingPageContents: Array<{
        pageTitle?: string;
        pageSubtitle?: string;
        faqTitle?: string;
        faqs?: PricingFaq[];
        ctaTitle?: string;
        ctaSubtitle?: string;
        footerNote?: string;
      }>;
    }>(`
      query GetPricingPageContent {
        pricingPageContents(first: 1) {
          pageTitle
          pageSubtitle
          faqTitle
          faqs
          ctaTitle
          ctaSubtitle
          footerNote
        }
      }
    `);

    const content = data?.pricingPageContents?.[0];

    // Parse faqs from JSON field
    let faqs: PricingFaq[] = [];
    if (content?.faqs && Array.isArray(content.faqs)) {
      faqs = content.faqs.filter((f) => f.question && f.answer);
    }

    return {
      pageTitle: content?.pageTitle || 'Simple, Transparent Pricing',
      pageSubtitle: content?.pageSubtitle || 'One plan, everything included. No hidden fees, no surprises.',
      faqTitle: content?.faqTitle || 'Frequently Asked Questions',
      faqs: faqs.length > 0 ? faqs : [
        { question: 'How does billing work?', answer: "You'll be billed monthly. Cancel anytime and your portal remains active until the end of your billing period." },
        { question: 'Can I change my subdomain later?', answer: 'Currently, subdomains cannot be changed after creation. Choose carefully!' },
        { question: 'What happens if I cancel?', answer: 'Your portal remains active until the end of your billing period. After that, it becomes inaccessible but data is retained for 30 days.' },
      ],
      ctaTitle: content?.ctaTitle || 'Ready to get started?',
      ctaSubtitle: content?.ctaSubtitle || 'Launch your support portal in minutes.',
      footerNote: content?.footerNote || 'Cancel anytime. No long-term contracts.',
    };
  }
}

// Export singleton instance (for main site / fallback)
export const hygraph = new HygraphClient();

/**
 * Create a Hygraph client with specific credentials
 * Used for multi-tenant setups where each tenant has their own Hygraph project
 */
export function createHygraphClient(endpoint: string, token: string, cacheTag?: string): HygraphClient {
  return new HygraphClient({ endpoint, token, cacheTag });
}

// Cache for tenant-specific clients (avoids recreating on every request)
const tenantClientCache = new Map<string, { client: HygraphClient; timestamp: number }>();
const CLIENT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Get or create a Hygraph client for a tenant
 * Caches clients to avoid recreation overhead
 */
export function getOrCreateTenantClient(
  tenantSlug: string,
  endpoint: string,
  token: string
): HygraphClient {
  const cached = tenantClientCache.get(tenantSlug);

  if (cached && Date.now() - cached.timestamp < CLIENT_CACHE_TTL) {
    return cached.client;
  }

  const client = createHygraphClient(endpoint, token, `tenant:${tenantSlug}`);
  tenantClientCache.set(tenantSlug, { client, timestamp: Date.now() });

  return client;
}

/**
 * Clear cached client for a tenant (e.g., when credentials change)
 */
export function clearTenantClientCache(tenantSlug?: string): void {
  if (tenantSlug) {
    tenantClientCache.delete(tenantSlug);
  } else {
    tenantClientCache.clear();
  }
}
