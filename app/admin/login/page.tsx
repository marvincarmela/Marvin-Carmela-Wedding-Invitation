import {AdminLogin} from '@/components/admin-login';import {isConfigured} from '@/lib/config';
export default function AdminLoginPage(){return <main className="entry-page"><div className="entry-card admin-entry"><div className="heartmark">♡</div><h1>Wedding Admin</h1><p>Administration</p><AdminLogin configured={isConfigured()}/></div></main>}
