import 'server-only';
import {createHash} from 'node:crypto';

export type WeddingMediaTarget = 'dress'|'ceremony'|'reception'|'gallery'|'program';
const parentFolder='marvin-carmela';

/** Validate that newly uploaded media belongs to the configured Cloudinary account and expected folder. */
export function validWeddingMedia(target:WeddingMediaTarget, value:unknown):value is {public_id:string;secure_url:string}{
 if(!value||typeof value!=='object')return false;
 const {public_id,secure_url}=value as Record<string,unknown>;
 const cloud=process.env.CLOUDINARY_CLOUD_NAME;
 if(!cloud||typeof public_id!=='string'||typeof secure_url!=='string')return false;
 if(!public_id.startsWith(`${parentFolder}/${target}/`)||public_id.length>250)return false;
 try{
  const url=new URL(secure_url);
  return url.protocol==='https:'&&url.hostname==='res.cloudinary.com'&&
   url.pathname.startsWith(`/${cloud}/image/upload/`)&&
   url.pathname.includes(`/${parentFolder}/${target}/`)&&secure_url.length<=1500;
 }catch{return false;}
}

/** For pre-migration V3 records only. Prefer stored public_id for new uploads. */
export function legacyPublicId(urlValue:string|null|undefined,target:WeddingMediaTarget):string|null{
 if(!urlValue||!process.env.CLOUDINARY_CLOUD_NAME)return null;
 try{
  const url=new URL(urlValue);
  if(url.protocol!=='https:'||url.hostname!=='res.cloudinary.com'||
     !url.pathname.startsWith(`/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`))return null;
  const marker=`/${parentFolder}/${target}/`;
  const at=url.pathname.indexOf(marker);
  if(at<0)return null;
  const tail=decodeURIComponent(url.pathname.slice(at+1));
  const id=tail.replace(/\.[a-zA-Z0-9]+$/,'');
  return id.startsWith(`${parentFolder}/${target}/`)&&id.length<=250?id:null;
 }catch{return null;}
}

/** Only delete wedding-owned public IDs; sign Cloudinary destroy call entirely on the server. */
export async function destroyWeddingMedia(publicId:string,target:WeddingMediaTarget):Promise<{ok:boolean;error?:string}>{
 if(!publicId.startsWith(`${parentFolder}/${target}/`))return {ok:false,error:'Media is outside the permitted album.'};
 const cloud=process.env.CLOUDINARY_CLOUD_NAME,key=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
 if(!cloud||!key||!secret)return {ok:false,error:'Cloudinary API credentials are missing.'};
 const timestamp=Math.floor(Date.now()/1000);
 const signature=createHash('sha1').update(`invalidate=true&public_id=${publicId}&timestamp=${timestamp}${secret}`).digest('hex');
 const params=new URLSearchParams({public_id:publicId,invalidate:'true',timestamp:String(timestamp),api_key:key,signature});
 try{
  const res=await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/image/destroy`,{method:'POST',body:params,cache:'no-store'});
  const data=await res.json().catch(()=>({}));
  if(res.ok&&(data.result==='ok'||data.result==='not found'))return {ok:true};
  return {ok:false,error:'Cloudinary could not remove the old image.'};
 }catch{return {ok:false,error:'Unable to reach Cloudinary to delete the old image.'};}
}
