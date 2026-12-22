import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    agentUpgrade: false,
    useOffline: true,
    inlineCss: true,
  },
  partialPrefetching: true,
  reactCompiler: true,
  typedRoutes: true,
}

export default nextConfig
