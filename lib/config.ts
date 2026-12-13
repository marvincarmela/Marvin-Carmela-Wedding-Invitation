export function isConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.PIN_PEPPER_HEX && process.env.PIN_ENCRYPTION_KEY_HEX);
}
export const FALLBACK_COUPLE = 'Marvin & Carmela';
