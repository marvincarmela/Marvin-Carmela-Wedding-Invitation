import 'server-only';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { serviceDb, browserSessionDb } from './supabase';

const COOKIE = 'mc_guest_session';
const SESSION_SECONDS = 24 * 60 * 60;
function keyFromEnv(name: string) {
  const hex = process.env[name];
  if (!hex || !/^[0-9a-f]{64}$/i.test(hex)) throw new Error(`${name} must be a 32-byte hex secret`);
  return Buffer.from(hex, 'hex');
}
export function pinHash(pin: string) { return createHmac('sha256', keyFromEnv('PIN_PEPPER_HEX')).update(pin).digest('hex'); }
export function secretHash(value: string) { return createHash('sha256').update(value).digest('hex'); }
export function generatePin() {
  return randomInt(0, 100_000_000).toString().padStart(8, '0');
}
export function encryptPin(pin: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFromEnv('PIN_ENCRYPTION_KEY_HEX'), iv);
  const ciphertext = Buffer.concat([cipher.update(pin, 'utf8'), cipher.final()]);
  return `${iv.toString('base64')}.${cipher.getAuthTag().toString('base64')}.${ciphertext.toString('base64')}`;
}
export function decryptPin(encrypted: string) {
  const [a,b,c] = encrypted.split('.');
  if (!a || !b || !c) throw new Error('Malformed encrypted credential');
  const decipher = createDecipheriv('aes-256-gcm', keyFromEnv('PIN_ENCRYPTION_KEY_HEX'), Buffer.from(a, 'base64'));
  decipher.setAuthTag(Buffer.from(b, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(c, 'base64')), decipher.final()]).toString('utf8');
}
export async function createGuestSession(guestId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
  const { error } = await serviceDb().from('guest_sessions').insert({ guest_id: guestId, token_hash: secretHash(token), expires_at: expiresAt });
  if (error) throw error;
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS });
}
export async function getGuest() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { data, error } = await serviceDb().from('guest_sessions').select('guest_id, expires_at, guests(id,name,is_active,invitation_opened_at)').eq('token_hash', secretHash(token)).gt('expires_at', new Date().toISOString()).maybeSingle();
  if (error || !data?.guests) return null;
  const guest = data.guests as unknown as {id:string;name:string;is_active:boolean;invitation_opened_at:string|null};
  return guest.is_active ? {id:guest.id,name:guest.name,invitationOpenedAt:guest.invitation_opened_at} : null;
}
export async function revokeGuestSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (token) await serviceDb().from('guest_sessions').delete().eq('token_hash',secretHash(token));
  (await cookies()).delete(COOKIE);
}
export async function requireAdmin() {
  const session = await browserSessionDb();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return null;
  const { data } = await serviceDb().from('admins').select('id').eq('id',user.id).maybeSingle();
  return data ? {id:user.id,email:user.email} : null;
}
export async function rateLimitKey() {
  const h = await headers();
  const raw = (h.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  // hash the observed address with an app secret; raw addresses are never stored
  return createHmac('sha256', keyFromEnv('PIN_PEPPER_HEX')).update(`pin:${raw}`).digest('hex');
}
