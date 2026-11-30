// Protected area: every page in this group is rendered only for signed-in users.
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/http';
import AppShell from '@/components/AppShell';

export default async function ProtectedLayout({ children }) {
  const user = await currentUser();
  if (!user) redirect('/login');
  return <AppShell user={user}>{children}</AppShell>;
}
