import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The red "The Wedding of Marvin & Carmela / Begin Invitation" welcome screen was removed: the site opens straight on the envelope.
  // /envelope itself sends a signed-in guest to /home and a returning guest (cookie mc_invitation_seen) to /pin.
  async redirects() {
    return [{ source: '/', destination: '/envelope', permanent: false }];
  },
};
export default nextConfig;
