import { redirect } from 'next/navigation';
import { isConfigured } from './config';
import { getGuest, requireAdmin } from './security';
export async function guestOnly() {
 if (!isConfigured()) redirect('/pin');
 const guest = await getGuest();
 if (!guest) redirect('/pin');
 return guest;
}
export async function adminOnly() {
 if (!isConfigured()) redirect('/admin/login');
 const admin = await requireAdmin();
 if (!admin) redirect('/admin/login');
 return admin;
}
