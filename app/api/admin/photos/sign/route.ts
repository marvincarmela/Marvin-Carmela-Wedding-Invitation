import {NextRequest,NextResponse} from 'next/server';
import {createHash} from 'node:crypto';
import {requireAdmin} from '@/lib/security';
import {isConfigured} from '@/lib/config';
const targets=['gallery','dress','ceremony','reception','program'];
export async function POST(req:NextRequest){
 if(!isConfigured()||!await requireAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});
 const cloudName=process.env.CLOUDINARY_CLOUD_NAME,apiKey=process.env.CLOUDINARY_API_KEY,secret=process.env.CLOUDINARY_API_SECRET;
 if(!cloudName||!apiKey||!secret)return NextResponse.json({error:'Cloudinary is not configured'},{status:503});
 let target='gallery';try{const body=await req.json();target=body?.target||'gallery'}catch{}
 if(!targets.includes(target))return NextResponse.json({error:'Unsupported upload category'},{status:400});
 const timestamp=Math.floor(Date.now()/1000);
 const assetFolder=`marvin-carmela/${target}`;
 const publicIdPrefix=assetFolder;
 // The configured Cloudinary account uses dynamic folder mode. Sign every upload parameter.
 const signature=createHash('sha1').update(`asset_folder=${assetFolder}&public_id_prefix=${publicIdPrefix}&timestamp=${timestamp}${secret}`).digest('hex');
 return NextResponse.json({cloudName,apiKey,assetFolder,publicIdPrefix,timestamp,signature},{headers:{'Cache-Control':'no-store'}});
}
