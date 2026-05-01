import { redirect } from 'next/navigation';

export const metadata = {};

export default async function PricingPage() {
  redirect('/support/pricing');
}
