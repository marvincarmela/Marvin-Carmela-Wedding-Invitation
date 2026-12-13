import {adminOnly} from '@/lib/page-auth';
import {AdminShell} from '@/components/admin-shell';
import {RsvpAdmin} from '@/components/rsvp-admin';
export default async function RsvpAdminPage(){await adminOnly();return <AdminShell title="Guest Responses"><RsvpAdmin/></AdminShell>}
