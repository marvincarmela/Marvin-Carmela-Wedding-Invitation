import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
export async function proxy(request:NextRequest){
 let response=NextResponse.next({request});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key||!request.nextUrl.pathname.startsWith('/admin'))return response;
 const db=createServerClient(url,key,{cookies:{
  getAll(){return request.cookies.getAll()},
  setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
    response = NextResponse.next({ request });
    cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  }
 }});
 await db.auth.getUser();
 return response;
}
export const config={matcher:['/admin/:path*']};
