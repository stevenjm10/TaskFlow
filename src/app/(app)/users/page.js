// Only administrators can open this page; members are redirected (authorization).
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/http';
import UsersManager from './UsersManager';

export const metadata = { title: 'Users' };

export default async function UsersPage() {
  const user = await currentUser();
  if (user?.role !== 'admin') redirect('/dashboard');
  return <UsersManager currentUserId={user.id} />;
}
