import {NextResponse} from 'next/server';import {revokeGuestSession} from '@/lib/security';import {isConfigured} from '@/lib/config';
export async function POST(req:Request){if(isConfigured())await revokeGuestSession();return NextResponse.redirect(new URL('/',req.url),303)}
