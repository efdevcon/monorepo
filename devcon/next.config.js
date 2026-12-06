// const { withSentryConfig } = require('@sentry/nextjs')
const path = require('path')
// const withBundleAnalyzer = require('@next/bundle-analyzer')({
//   enabled: true || process.env.ANALYZE === 'true',
// });

const ticketingEnv = process.env.NEXT_PUBLIC_PRETIX_ENV || 'development'
console.log(`[ticketing] Environment: ${ticketingEnv}`)

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dev-only (this key has no effect outside `next dev`): lets the dev server's assets
  // + HMR websocket respond when accessed through a personal tunnel/reverse proxy whose
  // Host header isn't localhost — e.g. testing the Self verification flow, which needs a
  // public HTTPS origin. Without this, Next silently rejects those requests and the HMR
  // socket never connects, surfacing as an unexpected full page reload. Set your own
  // tunnel hostname(s) in .env.local (gitignored, comma-separated) — unset by default so
  // this doesn't affect anyone else's setup.
  allowedDevOrigins: process.env.DEV_TUNNEL_HOSTS
    ? process.env.DEV_TUNNEL_HOSTS.split(',').map(host => host.trim())
    : undefined,
  transpilePackages: ['lib'],
  // pnpm workspace root (one level up). Without this, Next's output file
  // tracing misses the hoisted `.pnpm` deps (react, viem, ...), so the Netlify
  // runtime falls back to per-request blob-store reads of those files
  // (readFileFallbackBlobStore) and exhausts file descriptors -> EMFILE. Tracing
  // from the workspace root bundles them onto the function's disk instead.
  outputFileTracingRoot: path.join(__dirname, '..'),
  reactStrictMode: true,
  staticPageGenerationTimeout: 300,
  images: {
    domains: [
      'speak.devcon.org',
      // Speaker avatars moved to our Supabase bucket (2026-08-25 mirror);
      // cfp.devcon.org covers the mirror's fail-open to the pretalx original.
      'mealmslwugsqqyoesrxd.supabase.co',
      'cfp.devcon.org',
      'avatars.githubusercontent.com',
      'camo.githubusercontent.com',
      'blog.ethereum.org',
      'img.youtube.com',
      'www.gravatar.com',
      'assets.tina.io',
      'cfp.ticketh.xyz',
    ],
    remotePatterns: [
      // Blog RSS enclosures live on ethereum.org's GCS bucket (fallback when
      // the Supabase mirror in services/blog-images.ts is unavailable).
      // Scoped to the bucket path so we don't optimize arbitrary GCS objects.
      { protocol: 'https', hostname: 'storage.googleapis.com', pathname: '/ethereum-hackmd/**' },
      // Our own mirrored images (blog-images, rtd-event-images buckets).
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      // Devcon 8 photo gallery (/photos) — images served from the dc8-photos repo.
      { protocol: 'https', hostname: 'raw.githubusercontent.com', pathname: '/efdevcon/dc8-photos/**' },
    ],
  },
  i18n: {
    locales: ['default', 'en', 'hi', 'mr'],
    defaultLocale: 'default',
    localeDetection: false,
  },
  trailingSlash: true,
  serverExternalPackages: ['@selfxyz/qrcode', 'sharp'],
  experimental: {
    optimizePackageImports: [
      'viem',
      'openai',
      'lucide-react',
      'framer-motion',
    ],
  },
  webpack: (config, { buildId, webpack }) => {
    return {
      ...config,
      plugins: [
        ...config.plugins,
        new webpack.DefinePlugin({
          'process.env.CONFIG_BUILD_ID': JSON.stringify(buildId),
        }),
      ],
      module: {
        ...config.module,
        rules: [
          {
            test: /\.svg$/,
            include: /images/,
            issuer: { not: /\.(css|scss|sass)$/ },
            use: [
              {
                loader: '@svgr/webpack',
                options: {
                  svgoConfig: {
                    plugins: [
                      {
                        name: 'preset-default',
                        params: {
                          overrides: {
                            removeViewBox: false,
                            cleanupIDs: false, // Critical to have this, otherwise svgs can start affecting each other
                          },
                        },
                      },
                    ],
                  },
                },
              },
            ],
          },
          // Separate config for icon loading
          {
            test: /\.svg$/,
            include: /assets.icons/,
            issuer: { not: /\.(css|scss|sass)$/ },
            use: [
              {
                loader: '@svgr/webpack',
                options: {
                  icon: true,
                  svgProps: {
                    className: 'icon',
                  },
                  svgoConfig: {
                    plugins: [
                      {
                        name: 'preset-default',
                        params: {
                          overrides: {
                            removeViewBox: false,
                          },
                        },
                      },
                    ],
                  },
                },
              },
            ],
          },
          {
            test: /\.(glsl|vs|fs|vert|frag)$/,
            exclude: /node_modules/,
            use: ['raw-loader', 'glslify-loader'],
          },
          ...config.module.rules,
        ],
      },
    }
  },
  async rewrites() {
    return [
      {
        source: '/robots.txt',
        destination: '/api/robots',
      },
      {
        source: '/sitemap.xml',
        destination: '/api/sitemap',
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
    ]
  },
  async redirects() {
    return [
      {
        source: '/grants',
        destination: 'https://esp.ethereum.foundation/devcon-grants',
        permanent: true,
      },
      {
        source: '/surveypoap',
        destination: 'https://www.poap.delivery/devcon-vi-attendee-feedback-survey',
        permanent: true,
      },
      {
        source: '/devcon-0',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-0/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-1',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-1/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-2',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-2/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-3',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-3/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-4',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-4/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-5',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/devcon-5/details',
        destination: '/past-events',
        permanent: true,
      },
      {
        source: '/agenda',
        destination: '/en/program',
        permanent: true,
      },
      {
        source: '/lightning-speakers',
        destination: '/en/program',
        permanent: true,
      },
      {
        source: '/workshops-and-breakouts',
        destination: '/en/program',
        permanent: true,
      },
      {
        source: '/call-for-participation',
        destination: '/en/applications',
        permanent: true,
      },
      {
        source: '/speakers',
        destination: '/en/applications',
        permanent: true,
      },
      {
        source: '/speakers-guide',
        destination: 'https://ef-events.notion.site/Speakers-Devcon-Wiki-127638cdc41580619bb4f8dd7f735e52',
        permanent: true,
      },
      {
        source: '/reserve',
        destination:
          'https://ef-events.notion.site/Public-Devcon-Meeting-Rooms-and-Discussion-Corners-Booking-System-11c638cdc41580318344cf7736c02f92?pvs=4',
        permanent: true,
      },
      {
        source: '/schedule',
        destination: 'https://app.devcon.org/schedule',
        permanent: true,
      },
      {
        source: '/vi',
        destination: '/',
        permanent: true,
      },
      {
        source: '/zh',
        destination: '/',
        permanent: true,
      },
    ]
  },
  env: {
    RECOIL_DUPLICATE_ATOM_KEY_CHECKING_ENABLED: 'false',
  },
  turbopack: {
    rules: {
      '**/images/**/*.svg': {
        loaders: [
          {
            loader: '@svgr/webpack',
            options: {
              svgoConfig: {
                plugins: [
                  {
                    name: 'preset-default',
                    params: {
                      overrides: {
                        removeViewBox: false,
                        cleanupIDs: false, // svgo 2 (bundled with @svgr/webpack 6) spells it cleanupIDs
                      },
                    },
                  },
                ],
              },
            },
          },
        ],
        as: '*.js',
      },
      '**/icons/**/*.svg': {
        loaders: [
          {
            loader: '@svgr/webpack',
            options: {
              icon: true,
              svgProps: {
                className: 'icon',
              },
              svgoConfig: {
                plugins: [
                  {
                    name: 'preset-default',
                    params: {
                      overrides: {
                        removeViewBox: false,
                      },
                    },
                  },
                ],
              },
            },
          },
        ],
        as: '*.js',
      },
      '*.svg': {
        loaders: ['@svgr/webpack'],
        as: '*.js',
      },
    },
  },
}

module.exports = nextConfig

// module.exports = withSentryConfig(nextConfig, {
//   silent: true, // Suppresses all Sentry logs
// })
