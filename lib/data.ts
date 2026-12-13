import 'server-only';
import { serviceDb } from './supabase';
import { isConfigured } from './config';
export type WeddingDetails = {
  couple_names:string; wedding_date:string|null; ceremony_time:string|null; reception_time:string|null;
  invitation_message:string; dress_code_title:string; dress_code_instructions:string|null;
  dress_code_image:string|null; reminders:string|null;
};
const defaults: WeddingDetails = {
 couple_names:'Marvin & Carmela', wedding_date:null,ceremony_time:null,reception_time:null,
 invitation_message:'We warmly invite you to celebrate this beautiful occasion with us.',
 dress_code_title:'Dress Code',dress_code_instructions:null,dress_code_image:null,reminders:null
};
export async function getWeddingDetails():Promise<WeddingDetails> {
 if (!isConfigured()) return defaults;
 const {data} = await serviceDb().from('wedding_details').select('*').eq('id',1).maybeSingle();
 return data ? {...defaults,...data} : defaults;
}
export async function getProgramEvents() {
 if (!isConfigured()) return [];
 const {data} = await serviceDb().from('program_events').select('*').eq('is_published',true).order('sort_order');
 return data || [];
}
export async function getVenues() {
 if (!isConfigured()) return [];
 const {data} = await serviceDb().from('venues').select('*').order('kind');
 return data || [];
}
export async function getProgramImages() {
 if (!isConfigured()) return [];
 const {data,error} = await serviceDb().from('program_images').select('id,title,secure_url,sort_order').eq('is_published',true).order('sort_order').order('created_at');
 if(error) return [];
 return data||[];
}
export async function getPublishedPhotos() {
 if (!isConfigured()) return [];
 const {data} = await serviceDb().from('photos').select('id,album_name,title,secure_url,sort_order').eq('is_published',true).order('sort_order');
 return data || [];
}
