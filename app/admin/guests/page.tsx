import {adminOnly} from '@/lib/page-auth';import {AdminShell} from '@/components/admin-shell';import {GuestAdmin} from '@/components/guest-admin';
export default async function Guests(){await adminOnly();return <AdminShell title="Guest Management"><GuestAdmin/></AdminShell>}
