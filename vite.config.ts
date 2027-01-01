import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Keep this domain aligned with index.html, sitemap.xml and vercel.json.
const SITE_URL = 'https://pss-trust.vercel.app';
const SITE_NAME = 'PSS Trust';
const SOCIAL_IMAGE = SITE_URL + '/images/PSS-Banner.png';

type SeoPage = {
  route: string;
  title: string;
  description: string;
  label: string;
  schemaType?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  indexable: boolean;
};

// These paths match the actual React Router routes in src/App.tsx.
// The homepage already has its own Organization/NGO and WebSite JSON-LD.
const PAGES: SeoPage[] = [
  {
    route: '/about-us',
    title: 'About PSS Trust | Student Welfare NGO in Hyderabad',
    description: 'Learn about PSS Trust, its history since 2003, educational mission, founder, teams and support for underprivileged students in Telangana.',
    label: 'About Us',
    schemaType: 'AboutPage',
    indexable: true,
  },
  {
    route: '/our-impact',
    title: 'Our Impact | Education & Student Support | PSS Trust',
    description: 'Explore the educational impact of PSS Trust, student achievements, diploma and engineering pathways, and welfare support services.',
    label: 'Our Impact',
    indexable: true,
  },
  {
    route: '/success-stories',
    title: 'Student Success Stories | PSS Trust Hyderabad',
    description: 'Read inspiring student success stories and discover how education, mentorship and career guidance help PSS Trust beneficiaries build their futures.',
    label: 'Success Stories',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  {
    route: '/gallery',
    title: 'Gallery | PSS Trust Education & Welfare Activities',
    description: 'Explore photographs of PSS Trust educational programs, student achievements, community outreach and welfare activities in Hyderabad.',
    label: 'Gallery',
    schemaType: 'CollectionPage',
    indexable: true,
  },
  {
    route: '/contact-us',
    title: 'Contact PSS Trust | Miyapur, Hyderabad, Telangana',
    description: 'Find the PSS Trust office in Miyapur, Hyderabad, along with contact phone numbers, email addresses and directions for general enquiries.',
    label: 'Contact Us',
    schemaType: 'ContactPage',
    indexable: true,
  },
  {
    route: '/privacy-policy',
    title: 'Privacy Policy | PSS Trust',
    description: 'Learn how PSS Trust describes the collection, use, protection and handling of information associated with its student portal.',
    label: 'Privacy Policy',
    indexable: true,
  },
  {
    route: '/terms-of-service',
    title: 'Terms of Service | PSS Trust',
    description: 'Read the terms of use and responsibilities for users of the PSS Trust website and student management portal.',
    label: 'Terms of Service',
    indexable: true,
  },
  {
    route: '/cookie-policy',
    title: 'Cookie Policy | PSS Trust',
    description: 'Read the PSS Trust website cookie policy and information about browser storage and related preferences.',
    label: 'Cookie Policy',
    indexable: true,
  },
  {
    route: '/data-retention',
    title: 'Data Retention Policy | PSS Trust',
    description: 'Read the data retention policy for the PSS Trust student portal and information about the retention of records.',
    label: 'Data Retention',
    indexable: true,
  },

  // Transactional and administrative screens must not be indexed.
  // noindex is a search directive, NOT an authorization or security control.
  ...[
    ['/signup', 'Student Registration'],
    ['/face-registration', 'Face Registration'],
    ['/daily-attendance', 'Daily Attendance'],
    ['/student-attendance', 'Student Attendance'],
    ['/fee-application', 'Fee Application'],
    ['/check-status', 'Application Status'],
    ['/admin-login', 'Admin Login'],
    ['/admin-otp', 'Admin Verification'],
    ['/chairman-login', 'Chairman Login'],
    ['/incharge-login', 'Incharge Login'],
    ['/chairman-otp', 'Chairman Verification'],
    ['/incharge-otp', 'Incharge Verification'],
    ['/chairman-dashboard', 'Chairman Dashboard'],
    ['/super-incharge-dashboard', 'Super Incharge Dashboard'],
    ['/incharge-dashboard', 'Branch Incharge Dashboard'],
    ['/change-password', 'Change Password'],
  ].map(([route, label]): SeoPage => ({
    route,
    label,
    title: label + ' | PSS Trust Student Portal',
    description: 'PSS Trust student management portal.',
    indexable: false,
  })),
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function appendToHead(html: string, markup: string): string {
  if (!/<\/head\s*>/i.test(html)) {
    throw new Error('Missing closing head tag in the built index.html.');
  }
  return html.replace(/<\/head\s*>/i, () => '    ' + markup + '\n  </head>');
}

function setMeta(
  html: string,
  attribute: 'name' | 'property',
  key: string,
  value: string,
): string {
  const pattern = new RegExp(
    '<meta\\b[^>]*\\b' +
      attribute +
      '\\s*=\\s*["\']' +
      escapeRegExp(key) +
      '["\'][^>]*>',
    'gi',
  );
  const tag =
    '<meta ' +
    attribute +
    '="' +
    escapeHtml(key) +
    '" content="' +
    escapeHtml(value) +
    '" />';

  // Reinsert one copy to avoid duplicate or conflicting metadata.
  return appendToHead(html.replace(pattern, ''), tag);
}

function setCanonical(html: string, url: string | null): string {
  const withoutCanonical = html.replace(
    /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/gi,
    '',
  );

  return url
    ? appendToHead(
        withoutCanonical,
        '<link rel="canonical" href="' + escapeHtml(url) + '" />',
      )
    : withoutCanonical;
}

function createRouteHtml(template: string, page: SeoPage): string {
  const pageUrl = SITE_URL + page.route;
  let html = template.replace(
    /<title\b[^>]*>[\s\S]*?<\/title>/gi,
    '',
  );
  html = appendToHead(html, '<title>' + escapeHtml(page.title) + '</title>');

  html = setMeta(html, 'name', 'description', page.description);
  html = setMeta(
    html,
    'name',
    'robots',
    page.indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow',
  );
  html = setCanonical(html, page.indexable ? pageUrl : null);

  html = setMeta(html, 'property', 'og:type', 'website');
  html = setMeta(html, 'property', 'og:url', pageUrl);
  html = setMeta(html, 'property', 'og:site_name', SITE_NAME);
  html = setMeta(html, 'property', 'og:title', page.title);
  html = setMeta(html, 'property', 'og:description', page.description);
  html = setMeta(html, 'property', 'og:image', SOCIAL_IMAGE);
  html = setMeta(html, 'name', 'twitter:title', page.title);
  html = setMeta(html, 'name', 'twitter:description', page.description);
  html = setMeta(html, 'name', 'twitter:image', SOCIAL_IMAGE);

  // Remove homepage-only NGO, WebSite and WebPage structured data from
  // secondary pages. Give each public page its own page identity.
  html = html.replace(
    /<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi,
    '',
  );

  if (page.indexable) {
    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': page.schemaType ?? 'WebPage',
          '@id': pageUrl + '#webpage',
          url: pageUrl,
          name: page.title,
          description: page.description,
          inLanguage: 'en-IN',
          isPartOf: { '@id': SITE_URL + '/#website' },
          about: { '@id': SITE_URL + '/#organization' },
          breadcrumb: { '@id': pageUrl + '#breadcrumb' },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': pageUrl + '#breadcrumb',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: SITE_NAME,
              item: SITE_URL + '/',
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: page.label,
              item: pageUrl,
            },
          ],
        },
      ],
    };

    const json = JSON.stringify(graph).replace(/</g, '\\u003c');
    html = appendToHead(
      html,
      '<script type="application/ld+json">' + json + '</script>',
    );
  }

  return html;
}

// Produces a separate final HTML document for every known route.
// It uses Vite's already-built index.html so hashed JS/CSS references,
// the app root, and the PWA registration are preserved.
function routeSeoPlugin(): Plugin {
  return {
    name: 'pss-trust-route-seo',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const homepage = bundle['index.html'];

        if (!homepage || homepage.type !== 'asset') {
          this.error('PSS Trust SEO: the built index.html could not be found.');
          return;
        }

        const template =
          typeof homepage.source === 'string'
            ? homepage.source
            : Buffer.from(homepage.source).toString('utf8');

        for (const page of PAGES) {
          const fileName = page.route.slice(1) + '.html';

          if (bundle[fileName]) {
            this.error('PSS Trust SEO: output file already exists: ' + fileName);
          }

          this.emitFile({
            type: 'asset',
            fileName,
            source: createRouteHtml(template, page),
          });
        }

        console.info(
          '[PSS Trust SEO] Generated ' + PAGES.length + ' route-specific HTML files.',
        );
      },
    },
  };
}

const mobileScreenshots = [
  'Home Page',
  'About Us Page',
  'Our Impact Page',
  'Gallery Page',
  'Contact Us Page',
  'Student Registration',
  'Daily Attendance',
  'Fee Application',
  'Attendance Report',
  'Application Status',
].map((label, index) => ({
  src: index === 0
    ? '/screenshot-mobile.png'
    : '/screenshot-mobile-' + (index + 1) + '.png',
  sizes: '720x1600',
  type: 'image/png',
  form_factor: 'narrow' as const,
  label,
}));

export default defineConfig({
  // The active portal uses same-origin APIs. Keep legacy Supabase variables
  // and email addresses out of browser bundles, including on misconfigured builds.
  envPrefix: 'VITE_PSS_PAD_OBSERVE',
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: 'autoUpdate',

      manifest: {
        id: '/',
        name: 'PSS Trust Student Portal',
        short_name: 'PSS Trust',
        description: 'Student management portal for PSS Trust NGO',
        theme_color: '#1a1a2e',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        orientation: 'portrait',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          ...mobileScreenshots,
          {
            src: '/screenshot-desktop.png',
            sizes: '1905x1036',
            type: 'image/png',
            form_factor: 'wide',
            label: 'PSS Trust Student Portal',
          },
        ],
      },

      workbox: {
        // Cache the app shell, not the entire photo library on install.
        globPatterns: [
          '**/*.{js,css,html,ico,woff,woff2}',
          'icon-192.png',
          'icon-512.png',
          'images/PSS-Banner.png',
        ],
        // Signup must load the form matching the current registration API.
        globIgnores: ['**/models/**', '**/mediapipe/**', '**/signup.html'],
        cleanupOutdatedCaches: true,

        // Known routes use their own precached .html files or the network.
        // The homepage fallback must not replace route-specific SEO pages.
        navigateFallback: '/index.html',
        navigateFallbackAllowlist: [/^\/(?:\?.*)?$/],

        runtimeCaching: [
          {
            // Only cache images in the site's static public image folders.
            urlPattern: ({ url, request, sameOrigin }) =>
              sameOrigin &&
              request.destination === 'image' &&
              (
                url.pathname.startsWith('/images/') ||
                url.pathname.startsWith('/PSS%20success%20stories/')
              ),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pss-public-local-images-v2',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Only the existing public marketing-image folders.
            // Never cache Supabase REST, Auth, OTP or private student data.
            urlPattern: ({ url, request }) =>
              request.destination === 'image' &&
              url.origin === 'https://wojpyqvcargyffkyxfln.supabase.co' &&
              (
                url.pathname.startsWith(
                  '/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/',
                ) ||
                url.pathname.startsWith(
                  '/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/',
                )
              ),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pss-public-gallery-images-v2',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),

    routeSeoPlugin(),
  ],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },

  optimizeDeps: {
    exclude: ['face-api.js'],
  },

  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
  },
});
