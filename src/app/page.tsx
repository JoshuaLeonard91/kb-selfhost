/**
 * Root Page
 *
 * Self-host: always show the landing page (CMS-driven if Hygraph is
 * configured, fallback content otherwise).
 */

import { redirect } from 'next/navigation';
import { getLandingPageContentOrNull } from '@/lib/cms';
import { LandingPageContent } from '@/components/landing';

export default async function RootPage() {
  const content = await getLandingPageContentOrNull();
  if (!content) redirect('/support');
  return <LandingPageContent content={content} showAnimations={true} />;
}
