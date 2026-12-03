import { redirect } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { getSessionToken } from '@/lib/session';

export async function requireUser() {
  const token = await getSessionToken();
  if (!token) redirect('/login');
  const response = await apiFetch('/auth/session', {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) redirect('/login');
  return { user: await response.json(), token };
}
