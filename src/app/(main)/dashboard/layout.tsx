import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { requireOwner } from '@/lib/api/auth';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const auth = await requireOwner();

  if ('response' in auth) {
    if (auth.response.status === 401) {
      redirect('/signup?redirect=/dashboard');
    }
    redirect('/support');
  }

  return <DashboardShell>{children}</DashboardShell>;
}
