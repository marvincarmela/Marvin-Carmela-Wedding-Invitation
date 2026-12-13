import type { Metadata } from 'next';
import './globals.css';
import './gallery-additions.css';
import './pink-watercolor-theme.css';
import './luxury-wedding-theme.css';
import './reference-match.css';
import './invitation-design.css';
import './design-refresh.css';
import './approved-wedding-design.css';
import './design-system.css';
import { NavigationHeartLoading } from '@/components/navigation-heart-loading';
import { WeddingAudioProvider } from '@/components/wedding-audio';
import { GlobalSong } from '@/components/global-song';
export const metadata: Metadata = { title:'Marvin & Carmela | The Wedding', description:'A private digital wedding invitation.' };
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body><WeddingAudioProvider><NavigationHeartLoading/>{children}<GlobalSong/></WeddingAudioProvider></body></html>;
}
