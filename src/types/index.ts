import type { RichTextContent } from '@graphcms/rich-text-types';

// Article content can be markdown string (legacy) or rich text AST
export type ArticleContent = string | RichTextContent;

// Article types - categories are dynamic from CMS
export interface Article {
  slug: string;
  title: string;
  category: string; // Dynamic - defined in CMS
  topic: string;
  keywords: string[];
  excerpt: string;
  content: ArticleContent; // Can be markdown string or rich text AST
  relatedSlugs: string[];
  icon: string;
  readTime: number;
  categoryColor?: string; // Hex color from CMS category (enriched at page level)
}

export interface ArticleCategory {
  id: string; // Dynamic - defined in CMS
  slug: string; // URL-friendly identifier
  name: string;
  description: string;
  icon: string;
  color?: string; // Optional color override from CMS
}

// Authenticated user (returned by getSession — server-side only)
export interface SessionUser {
  id: string;           // Internal User.id (cuid), or provider ID if DB fallback is used
  provider: string;     // 'discord' | 'google' | 'github' | 'mock'
  providerAccountId?: string; // OAuth provider user ID, e.g. Discord snowflake
  displayName: string;
  avatar: string | null;
  email: string | null;
}

// Ticket types
export interface TicketCategory {
  id: string;
  name: string;
  icon: string;
  order: number;
}

export type TicketSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface TicketSubmission {
  serverId: string;
  categoryId: string;
  severity: TicketSeverity;
  description: string;
}

export interface TicketResponse {
  success: boolean;
  ticketId?: string;
  message: string;
}

// Search types
export interface SearchResult {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  relevance: number;
}

// History types for recent searches and viewed articles
export interface SearchHistoryItem {
  query: string;
  timestamp: number;
}

export interface ViewHistoryItem {
  slug: string;
  title: string;
  category: string;
  timestamp: number;
}

export interface UserHistory {
  recentSearches: SearchHistoryItem[];
  viewedArticles: ViewHistoryItem[];
}

// Contact channel (CMS-driven contact methods)
export interface ContactChannel {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  color: string;
  url: string;
  external: boolean;
  responseTime: string;
  bestFor: string[];
  features: string[];
  order: number;
  enabled: boolean;
}

// Response time item (CMS-driven response times section)
export interface ResponseTimeItem {
  id: string;
  label: string;
  time: string;
  color: string;
  order: number;
}

// Contact page settings (CMS singleton)
export interface ContactPageSettings {
  pageTitle?: string;
  pageSubtitle?: string;
  discordUrl?: string;
  emailAddress?: string;
  responseSectionTitle?: string;
  responseSectionNote?: string;
  showResponseTimes?: boolean;
}

// Combined contact page data
export interface ContactPageData {
  settings: ContactPageSettings;
  channels: ContactChannel[];
  responseTimes: ResponseTimeItem[];
}
