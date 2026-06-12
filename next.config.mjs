/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Generated frames live in Convex storage (and fal CDN before mirroring);
    // we render with plain <img> so no remotePatterns are required, but keep
    // this block here in case <Image> is adopted later.
    remotePatterns: [
      { protocol: "https", hostname: "**.convex.cloud" },
      { protocol: "https", hostname: "**.fal.media" },
    ],
  },
};

export default nextConfig;
