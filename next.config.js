/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { serverActions: { allowedOrigins: ['localhost:3000'] } },
  images: { domains: ['localhost'] },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
}
module.exports = nextConfig
