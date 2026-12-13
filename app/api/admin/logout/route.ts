import {NextResponse} from 'next/server';import {browserSessionDb} from '@/lib/supabase';import {isConfigured} from '@/lib/config';
export async function POST(req:Request){if(isConfigured())await (await browserSessionDb()).auth.signOut();return NextResponse.redirect(new URL('/admin/login',req.url),303)}
