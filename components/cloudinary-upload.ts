/* Client-side signed image uploads. API secrets remain in Next.js server environment only. */
import { api } from './admin-utils';
export type MediaTarget='gallery'|'dress'|'ceremony'|'reception'|'program';
export type UploadedImage={public_id:string;secure_url:string;original_filename?:string};
export const MAX_IMAGE_BYTES=10_000_000;
export function validateImage(file:File){
 if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type))throw new Error(`${file.name}: choose JPG, PNG, WEBP or AVIF images.`);
 if(file.size>MAX_IMAGE_BYTES)throw new Error(`${file.name}: maximum file size is 10 MB.`);
 if(file.size===0)throw new Error(`${file.name}: empty file.`);
}
export async function uploadWeddingImage(file:File,target:MediaTarget):Promise<UploadedImage>{
 validateImage(file);
 const sign=await api<{cloudName:string;apiKey:string;assetFolder:string;publicIdPrefix:string;timestamp:number;signature:string}>('/api/admin/photos/sign','POST',{target});
 const body=new FormData();body.set('file',file);body.set('api_key',sign.apiKey);body.set('timestamp',String(sign.timestamp));body.set('asset_folder',sign.assetFolder);body.set('public_id_prefix',sign.publicIdPrefix);body.set('signature',sign.signature);
 const response=await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(sign.cloudName)}/image/upload`,{method:'POST',body});
 const result=await response.json();
 if(!response.ok||!result.public_id||!result.secure_url)throw new Error(result.error?.message||`Upload failed: ${file.name}`);
 return {public_id:result.public_id,secure_url:result.secure_url,original_filename:result.original_filename};
}
