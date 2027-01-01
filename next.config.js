import { getEnv } from './server/env.js'

// On Vercel, fail the production build when settings are missing. The site then
// stays on the previous deployment instead of switching to a broken one.
if (process.env.VERCEL_ENV === 'production') getEnv()

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Stop the dev server from writing an AGENTS.md file into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
  },
  async headers() {
    // Next.js sets its own headers on its build files.
    return [{ source: '/((?!_next/).*)', headers: securityHeaders }]
  },
  async redirects() {
    return [{ source: '/search', destination: '/', permanent: true }]
  },
}

export default nextConfig
