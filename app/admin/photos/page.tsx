import {adminOnly} from '@/lib/page-auth';import {AdminShell} from '@/components/admin-shell';import {PhotoAdmin} from '@/components/photo-admin';
export default async function AdminPhotos(){await adminOnly();return <AdminShell title="Photo Gallery"><PhotoAdmin/></AdminShell>}
