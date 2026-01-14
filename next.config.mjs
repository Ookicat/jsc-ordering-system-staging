/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'img.vietqr.io',
        pathname: '/**',
      },
    ],
  },
  
  async redirects() {
    return [
      {
        source: '/',
        destination: '/menu',
        permanent: true, // Use 'true' for 308 (SEO friendly) or 'false' for 307 (temporary)
      },
    ];
  },
};

export default nextConfig;
