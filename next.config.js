/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep image optimization disabled if needed
  images: {
    unoptimized: true,
  },
  
  // Your webpack config for browser compatibility
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;