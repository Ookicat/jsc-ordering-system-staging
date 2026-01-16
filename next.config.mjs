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
      {
        protocol: 'https',
        hostname: 'production-cdn.pharmacity.io',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'tiemphonui.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'mevacon.giaoduc.edu.vn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.tgdd.vn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'static.satek.vn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.lottemart.vn',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'hd1.hotdeal.vn',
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
