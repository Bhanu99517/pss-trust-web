/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link, 
  useNavigate, 
  useLocation,
  Outlet,
  Navigate
} from 'react-router-dom';
import { 
  Phone, 
  ChevronDown, 
  Menu, 
  X,
  ArrowRight,
  Facebook,
  Linkedin,
  Youtube
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import Home from './pages/Home';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch {
      console.warn('Dynamic import failed; retrying module load.');
      try {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return await factory();
      } catch (retryError) {
        const key = 'module_retry_' + window.location.pathname;
        try {
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, '1');
            window.location.reload();
          }
        } catch {
          // Storage may be unavailable. The error boundary still offers retry.
        }
        throw retryError;
      }
    }
  });
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: any }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(_error: unknown, _errorInfo: React.ErrorInfo) {
    // Avoid logging component errors that could include private student data.
    console.error('Unhandled application error.');
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-4 border border-slate-100">
            <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-slate-900">Something went wrong</h2>
            <p className="text-sm text-slate-500">
              A module or component failed to load. Please click below to refresh the page.
            </p>
            <button
              onClick={() => {
                try { sessionStorage.removeItem('module_retry_' + window.location.pathname); } catch { /* optional storage */ }
                window.location.reload();
              }}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer"
            >
              Refresh Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const Signup = lazyWithRetry(() => import('./components/Signup'));
const FaceRegistration = lazyWithRetry(() => import('./components/FaceRegistration'));
const Attendance = lazyWithRetry(() => import('./components/Attendance'));
const AdminLogin = lazyWithRetry(() => import('./components/AdminLogin'));
const AdminOtp = lazyWithRetry(() => import('./components/AdminOtp'));
const ChairmanDashboard = lazyWithRetry(() => import('./components/ChairmanDashboard'));
const SuperInchargeDashboard = lazyWithRetry(() => import('./components/SuperInchargeDashboard'));
const InchargeDashboard = lazyWithRetry(() => import('./components/InchargeDashboard'));
const FeeApplication = lazyWithRetry(() => import('./components/FeeApplication'));
const CheckStatus = lazyWithRetry(() => import('./components/CheckStatus'));
const StudentAttendance = lazyWithRetry(() => import('./components/StudentAttendance'));
const ChangePassword = lazyWithRetry(() => import('./components/ChangePassword'));

const About = lazyWithRetry(() => import('./pages/About'));
const Impact = lazyWithRetry(() => import('./pages/Impact'));
const Contact = lazyWithRetry(() => import('./pages/Contact'));
const Gallery = lazyWithRetry(() => import('./pages/Gallery'));
const SuccessStories = lazyWithRetry(() => import('./pages/SuccessStories'));

const PrivacyPolicy = lazyWithRetry(() => import('./components/policies/PrivacyPolicy'));
const TermsOfService = lazyWithRetry(() => import('./components/policies/TermsOfService'));
const DataRetention = lazyWithRetry(() => import('./components/policies/DataRetention'));
const CookiePolicy = lazyWithRetry(() => import('./components/policies/CookiePolicy'));

const PSS_LOGO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg";
const CHAIRMAN_PHOTO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/09572fd3-89d2-44ec-a9ad-be7ef63729bf.jpg";

// Keep metadata synchronized with index.html, vite.config.ts, sitemap.xml and vercel.json.
// The deployed HTML already contains SEO tags. This component updates the same tags
// after client-side navigation, including back/forward navigation.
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

const PAGES: SeoPage[] = [
  {
    route: '/',
    title: "PSS Trust | Education & Student Welfare NGO in Hyderabad",
    description: "PSS Trust (Potukuchi Somasundara Social Welfare & Charitable Trust) supports underprivileged students through education, mentoring and career guidance in Hyderabad.",
    label: 'Home',
    indexable: true,
  },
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

const HOME_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "NGO",
      "@id": "https://pss-trust.vercel.app/#organization",
      "name": "PSS Trust",
      "legalName": "Potukuchi Somasundara Social Welfare and Charitable Trust",
      "alternateName": "Potukuchi Somasundara Social Welfare & Charitable Trust",
      "url": "https://pss-trust.vercel.app/",
      "description": "A non-profit organization supporting underprivileged students through education, academic assistance, mentoring and career guidance.",
      "foundingDate": "2003-08-15",
      "identifier": {
        "@type": "PropertyValue",
        "propertyID": "Trust registration number",
        "value": "95/2003"
      },
      "logo": {
        "@type": "ImageObject",
        "url": "https://pss-trust.vercel.app/icon-512.png",
        "width": 512,
        "height": 512
      },
      "image": "https://pss-trust.vercel.app/images/PSS-Banner.png",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "#2530/79, Watertank, Mathrusree Nagar, Miyapur",
        "addressLocality": "Hyderabad",
        "addressRegion": "Telangana",
        "postalCode": "500049",
        "addressCountry": "IN"
      },
      "email": "info@psstrust.org",
      "telephone": "+91-9346206332",
      "areaServed": {
        "@type": "State",
        "name": "Telangana"
      },
      "sameAs": [
        "https://www.facebook.com/people/PssTrust/100080242307255/",
        "https://in.linkedin.com/company/potukuchi-somasundara-social-welfare-and-charitable-trust",
        "https://www.youtube.com/@psstrust"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://pss-trust.vercel.app/#website",
      "url": "https://pss-trust.vercel.app/",
      "name": "PSS Trust",
      "alternateName": "Potukuchi Somasundara Social Welfare and Charitable Trust",
      "inLanguage": "en-IN",
      "publisher": {
        "@id": "https://pss-trust.vercel.app/#organization"
      }
    },
    {
      "@type": "WebPage",
      "@id": "https://pss-trust.vercel.app/#webpage",
      "url": "https://pss-trust.vercel.app/",
      "name": "PSS Trust | Education & Student Welfare NGO in Hyderabad",
      "description": "PSS Trust provides educational support, mentoring and career guidance for underprivileged students in Hyderabad, Telangana.",
      "isPartOf": {
        "@id": "https://pss-trust.vercel.app/#website"
      },
      "about": {
        "@id": "https://pss-trust.vercel.app/#organization"
      },
      "inLanguage": "en-IN"
    }
  ]
};

const PAGE_BY_ROUTE = new Map(PAGES.map((page) => [page.route, page]));
const PUBLIC_ROBOTS = 'index, follow, max-image-preview:large';
const PRIVATE_ROBOTS = 'noindex, nofollow';

function normalizeRoute(pathname: string): string {
  return pathname.replace(/\/+$/, '').toLowerCase() || '/';
}

function setHeadMeta(attribute: 'name' | 'property', key: string, value: string) {
  const matches = document.head.querySelectorAll<HTMLMetaElement>(
    'meta[' + attribute + '="' + key + '"]',
  );
  const meta = matches[0] ?? document.createElement('meta');
  meta.setAttribute(attribute, key);
  meta.content = value;
  if (!meta.isConnected) document.head.appendChild(meta);
  Array.from(matches).slice(1).forEach((duplicate) => duplicate.remove());
}

function setCanonical(url: string | null) {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]');
  if (!url) {
    links.forEach((link) => link.remove());
    return;
  }
  const link = links[0] ?? document.createElement('link');
  link.rel = 'canonical';
  link.href = url;
  if (!link.isConnected) document.head.appendChild(link);
  Array.from(links).slice(1).forEach((duplicate) => duplicate.remove());
}

// Find the graph generated by our HTML template/build plugin without deleting
// unrelated structured data that may be added by individual pages later.
function isSiteSeoScript(script: HTMLScriptElement): boolean {
  if (script.id === 'pss-route-seo') return true;
  try {
    const data = JSON.parse(script.textContent || '{}');
    return Array.isArray(data['@graph']) && data['@graph'].some(
      (node: { '@id'?: string }) =>
        typeof node?.['@id'] === 'string' &&
        node['@id'].startsWith(SITE_URL + '/') &&
        node['@id'].endsWith('#webpage'),
    );
  } catch {
    return false;
  }
}

function setPageStructuredData(page: SeoPage | undefined, url: string) {
  const scripts = Array.from(
    document.head.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]'),
  ).filter(isSiteSeoScript);

  if (!page?.indexable) {
    scripts.forEach((script) => script.remove());
    return;
  }

  const graph = page.route === '/'
    ? HOME_SCHEMA
    : {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': page.schemaType ?? 'WebPage',
          '@id': url + '#webpage',
          url,
          name: page.title,
          description: page.description,
          inLanguage: 'en-IN',
          isPartOf: { '@id': SITE_URL + '/#website' },
          about: { '@id': SITE_URL + '/#organization' },
          breadcrumb: { '@id': url + '#breadcrumb' },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': url + '#breadcrumb',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: SITE_NAME, item: SITE_URL + '/' },
            { '@type': 'ListItem', position: 2, name: page.label, item: url },
          ],
        },
      ],
    };

  const script = scripts[0] ?? document.createElement('script');
  script.id = 'pss-route-seo';
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(graph);
  if (!script.isConnected) document.head.appendChild(script);
  scripts.slice(1).forEach((duplicate) => duplicate.remove());
}

function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const route = normalizeRoute(pathname);
    const page = PAGE_BY_ROUTE.get(route);
    const url = SITE_URL + route;
    const title = page?.title ?? 'Page Not Found | PSS Trust';
    const description = page?.description ?? 'The requested page is not available on the PSS Trust website.';
    const indexable = page?.indexable === true;

    document.title = title;
    setHeadMeta('name', 'description', description);
    setHeadMeta('name', 'robots', indexable ? PUBLIC_ROBOTS : PRIVATE_ROBOTS);
    setCanonical(indexable ? url : null);

    setHeadMeta('property', 'og:type', 'website');
    setHeadMeta('property', 'og:site_name', SITE_NAME);
    setHeadMeta('property', 'og:locale', 'en_IN');
    setHeadMeta('property', 'og:url', url);
    setHeadMeta('property', 'og:title', title);
    setHeadMeta('property', 'og:description', description);
    setHeadMeta('property', 'og:image', SOCIAL_IMAGE);
    setHeadMeta('name', 'twitter:card', 'summary_large_image');
    setHeadMeta('name', 'twitter:title', title);
    setHeadMeta('name', 'twitter:description', route === '/'
      ? "Education, mentoring and career guidance for underprivileged students, supported by PSS Trust in Hyderabad, Telangana."
      : description);
    setHeadMeta('name', 'twitter:image', SOCIAL_IMAGE);
    setPageStructuredData(page, url);
  }, [pathname]);

  return null;
}

function NotFound() {
  return (
    <div className="px-6 py-20 text-center">
      <h1 className="text-3xl font-bold text-slate-900 mb-4">Page not found</h1>
      <p className="text-slate-600 mb-6">The page you requested could not be found.</p>
      <Link to="/" className="inline-flex px-5 py-3 rounded-lg bg-teal-700 text-white font-semibold hover:bg-teal-800">
        Return to PSS Trust Home
      </Link>
    </div>
  );
}

function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const route = normalizeRoute(location.pathname);
  const activeSection = route.slice(1);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);

  const navItems = [
    { id: '', label: 'Home', path: '/' },
    { id: 'about-us', label: 'About Us', path: '/about-us' },
    { id: 'our-impact', label: 'Our Impact', path: '/our-impact' },
    { id: 'success-stories', label: 'Success Stories', path: '/success-stories' },
    { id: 'gallery', label: 'Gallery', path: '/gallery' },
    { id: 'contact-us', label: 'Contact Us', path: '/contact-us' },
    { 
      id: 'student', 
      label: 'Student', 
      hasDropdown: true,
      subItems: [
        { label: 'Daily Attendance', path: '/daily-attendance' },
        { label: 'Student Attendance', path: '/student-attendance' },
        { label: 'Fee Application', path: '/fee-application' },
        { label: 'Check Application Status', path: '/check-status' }
      ]
    },
  ];

  const isDashboard = route.includes('dashboard') ||
                      route === '/change-password' ||
                      route === '/admin-login' ||
                      route === '/admin-otp';

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-slate-900 overflow-x-hidden">
      {!isDashboard && (
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-white focus:px-4 focus:py-3 focus:rounded-lg focus:text-slate-900">
          Skip to main content
        </a>
      )}
      {/* Top Header Info Bar */}
      {!isDashboard && (
        <header className="hidden lg:flex justify-between items-center px-8 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <img src={PSS_LOGO} alt="PSS Trust logo" className="w-12 h-12 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
              <div>
                <p className="text-lg font-bold text-slate-800 leading-tight">Potukuchi Somasundara</p>
                <p className="text-xs font-medium text-slate-500">Social Welfare & Charitable Trust</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <img src={CHAIRMAN_PHOTO} alt="Dr. (H.C.) P. Srinivas, Chairman of PSS Trust" className="w-10 h-10 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
              <div>
                <p className="text-xs font-bold text-slate-800">Dr (H.C) P Srinivas</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">CHAIRMAN</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-200/50 px-4 py-2 rounded-lg">
              <Phone className="w-4 h-4 text-slate-600" />
              <a href="tel:+919346206332" className="text-sm font-bold text-slate-700 hover:underline">9346206332</a>
            </div>
          </div>
        </header>
      )}

      {/* Navigation Bar */}
      {!isDashboard && (
        <nav aria-label="Main navigation" className="sticky top-0 z-50 bg-slate-900 text-white px-4 lg:px-8 py-3 shadow-lg">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            {/* Mobile Logo/Title */}
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <img src={PSS_LOGO} alt="PSS Trust logo" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
              <span className="font-bold text-sm">PSS Trust</span>
            </Link>

            {/* Desktop Menu */}
            <div className="hidden lg:flex items-center gap-8">
              {navItems.map((item) => (
                <div key={item.id || 'home-link'} className="relative group">
                  {item.hasDropdown ? (
                    <button
                      type="button"
                      className={`text-sm font-medium transition-colors flex items-center gap-1 hover:text-emerald-400 py-4 ${activeSection === item.id ? 'text-emerald-400' : 'text-slate-300'}`}
                    >
                      {item.label}
                      <ChevronDown className="w-3 h-3 transition-transform group-hover:rotate-180" />
                    </button>
                  ) : (
                    <Link
                      to={item.path!}
                      aria-current={activeSection === item.id ? 'page' : undefined}
                      className={`text-sm font-medium transition-colors flex items-center gap-1 hover:text-emerald-400 py-4 ${activeSection === item.id ? 'text-emerald-400' : 'text-slate-300'}`}
                    >
                      {item.label}
                    </Link>
                  )}

                  {item.hasDropdown && (
                    <div className="absolute top-full left-0 w-56 bg-white rounded-xl shadow-2xl border border-slate-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all transform origin-top scale-95 group-hover:scale-100 group-focus-within:scale-100 z-[100]">
                      {item.subItems?.map((sub, idx) => (
                        <Link 
                          key={idx}
                          to={sub.path}
                          aria-current={route === sub.path ? 'page' : undefined}
                          className="w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-3 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <Link 
                to="/admin-login"
                className="hidden sm:block px-4 py-1.5 text-xs font-bold bg-white text-slate-900 rounded-md hover:bg-slate-100 transition-colors"
              >
                Admin Login
              </Link>
              <Link 
                to="/signup"
                className="px-4 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-md hover:bg-emerald-500 transition-colors"
              >
                Sign Up
              </Link>
              <button
                type="button"
                aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-navigation"
                className="lg:hidden p-1 text-slate-300 hover:text-white"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </nav>
      )}

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMenuOpen(false)}
              className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            />
            
            {/* Drawer */}
            <motion.div
              id="mobile-navigation"
              role="navigation"
              aria-label="Mobile navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed top-0 left-0 bottom-0 w-[280px] bg-slate-900 z-[110] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <img src={PSS_LOGO} alt="PSS Trust logo" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                  <span className="font-bold text-white">PSS Trust</span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setIsMenuOpen(false)}
                  className="p-2 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex flex-col gap-2">
                  {navItems.map((item) => (
                    <div key={item.id || 'home-link-mobile'}>
                      {item.hasDropdown ? (
                        <div className="text-left text-base font-medium py-3 px-4 rounded-xl text-slate-300 flex items-center justify-between">
                          {item.label}
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      ) : (
                        <Link
                          to={item.path!}
                          aria-current={activeSection === item.id ? 'page' : undefined}
                          onClick={() => setIsMenuOpen(false)}
                          className={`text-left text-base font-medium py-3 px-4 rounded-xl transition-all flex items-center justify-between group w-full ${
                            activeSection === item.id 
                              ? 'bg-emerald-600/10 text-emerald-400' 
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          {item.label}
                          <ArrowRight className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${activeSection === item.id ? 'opacity-100' : 'opacity-0'}`} />
                        </Link>
                      )}
                      
                      {item.hasDropdown && (
                        <div className="ml-4 mt-2 flex flex-col gap-1 border-l border-slate-800 pl-4">
                          {item.subItems?.map((sub, idx) => (
                            <Link 
                              key={idx} 
                              to={sub.path}
                          aria-current={route === sub.path ? 'page' : undefined}
                              onClick={() => setIsMenuOpen(false)}
                              className="text-left py-2 text-sm flex items-center gap-3 text-slate-400 hover:text-white"
                            >
                              {sub.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 border-t border-slate-800 space-y-4">
                <Link 
                  to="/admin-login"
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full py-3 text-center text-sm font-bold bg-white text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Admin Login
                </Link>
                <Link 
                  to="/signup"
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full py-3 text-center text-sm font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-500 transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      {/* Footer / Bottom Info Section */}
      {!isDashboard && (
        <footer className="bg-white py-12 px-6 lg:px-8 text-slate-600 border-t border-slate-100">
          <div className="max-w-7xl mx-auto flex flex-col gap-8">
            
            {/* Top Section: Identity + Social */}
            <div className="flex flex-col gap-6 md:pl-12 lg:pl-24 xl:pl-32 items-start transition-all duration-300">
              <div className="flex items-center gap-4">
                <img 
                  src={PSS_LOGO} 
                  alt="PSS Trust logo"
                  loading="lazy"
                  decoding="async"
                  className="w-12 h-12 rounded-full shadow-md border-2 border-white" 
                  referrerPolicy="no-referrer" 
                />
                <div className="flex flex-col">
                  <span className="text-slate-900 font-extrabold text-xl tracking-tight leading-none mb-1">PSS Trust</span>
                  <span className="text-xs text-slate-500 font-medium">
                    Built by{" "}
                    <a 
                      href="https://whynotwe.vercel.app" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-black text-sm tracking-tight hover:opacity-80 transition-opacity inline-flex items-baseline ml-0.5"
                    >
                      <span style={{ color: '#00B8D9' }}>Wh</span>
                      <span style={{ color: '#8EA87D' }}>y</span>
                      <span style={{ color: '#FF6C00' }}>N</span>
                      <span style={{ color: '#FF584A' }}>o</span>
                      <span style={{ color: '#FF497A' }}>t</span>
                      <span style={{ color: '#FF38A2' }}>W</span>
                      <span style={{ color: '#BE3BF2' }}>e</span>
                      <span style={{ color: '#BE3BF2' }}>.</span>
                    </a>
                  </span>
                </div>
              </div>

              {/* Social Icons - Left Aligned with the Branding */}
              <div className="flex items-center gap-3">
                <a 
                  href="https://www.facebook.com/people/PssTrust/100080242307255/" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all duration-300"
                  aria-label="Facebook"
                >
                  <Facebook className="w-5 h-5" />
                </a>
                <a 
                  href="https://in.linkedin.com/company/potukuchi-somasundara-social-welfare-and-charitable-trust#" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-blue-50 hover:text-blue-700 transition-all duration-300"
                  aria-label="LinkedIn"
                >
                  <Linkedin className="w-5 h-5" />
                </a>
                <a 
                  href="https://www.youtube.com/@psstrust" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all duration-300"
                  aria-label="YouTube"
                >
                  <Youtube className="w-5 h-5" />
                </a>
              </div>
            </div>

            {/* Bottom Section: Links + Copyright */}
            <div className="pt-8 border-t border-slate-100 flex flex-col gap-6 items-center">
              
              {/* Legal Links - Centered */}
              <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 w-full">
                <Link to="/privacy-policy" className="text-[10px] sm:text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors uppercase tracking-widest">
                  Privacy Policy
                </Link>
                <Link to="/terms-of-service" className="text-[10px] sm:text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors uppercase tracking-widest">
                  Terms of Service
                </Link>
                <Link to="/cookie-policy" className="text-[10px] sm:text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors uppercase tracking-widest">
                  Cookie Policy
                </Link>
                <Link to="/data-retention" className="text-[10px] sm:text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors uppercase tracking-widest">
                  Data Retention
                </Link>
              </div>

              {/* Copyright - Centered */}
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-bold uppercase tracking-[0.15em] leading-relaxed text-center">
                © {new Date().getFullYear()} Potukuchi Somasundara Social Welfare & Charitable Trust
              </p>
            </div>

          </div>
        </footer>
      )}
    </div>
  );
}

/**
 * The portal authenticates exclusively through the cookie-backed server API.
 * A frontend guard is a UI boundary, not a substitute for server authorization.
 * Keep older data-bearing components unmounted until their APIs AND UI have
 * been migrated, exercised on staging, and their legacy endpoints retired.
 * Public pages and the SEO implementation above do not depend on authentication.
 */
type StaffRole = 'chairman' | 'super_incharge' | 'branch_incharge';
type PortalRole = StaffRole | 'student';
type PortalUser = {
  id: string;
  principalId: string;
  email: string;
  role: PortalRole;
  studentId: string | null;
};
type VerifiedSession = { user: PortalUser; expiresAt: number };
type PortalState =
  | { kind: 'checking' }
  | { kind: 'anonymous' }
  | { kind: 'verified'; session: VerifiedSession }
  | { kind: 'unavailable' }
  | { kind: 'signing-out' }
  | { kind: 'logout-unconfirmed' };

const STAFF_ROLES: readonly StaffRole[] = ['chairman', 'super_incharge', 'branch_incharge'];
const ALL_PORTAL_ROLES: readonly PortalRole[] = [...STAFF_ROLES, 'student'];
const STAFF_HOME: Record<StaffRole, string> = {
  chairman: '/chairman-dashboard',
  super_incharge: '/super-incharge-dashboard',
  branch_incharge: '/incharge-dashboard',
};

// UI readiness flags, NOT authorization flags. Only add routes here after the
// corresponding implementation is migrated and audited. There is no fallback
// to the old Supabase browser auth or publicly trusted signup codes.
const MIGRATED_PORTAL_ROUTES: ReadonlySet<string> = new Set([
  '/face-registration',
  // /signup (approved student OTP / staff-assisted onboarding)
  // /chairman-dashboard
  // /super-incharge-dashboard
  // /incharge-dashboard
  // /change-password
  // /daily-attendance
  // /student-attendance
  // /fee-application
  // /check-status
]);

const SESSION_REFRESH_INTERVAL_MS = 60_000;
const AUTH_REQUEST_TIMEOUT_MS = 20_000;
const MAX_SESSION_LIFETIME_MS = 30 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStaffRole(value: unknown): value is StaffRole {
  return value === 'chairman' || value === 'super_incharge' || value === 'branch_incharge';
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function parseVerifiedSession(value: unknown): VerifiedSession | null {
  if (!isRecord(value) || value.success !== true || value.authenticated !== true ||
      !isRecord(value.user) ||
      typeof value.expiresAt !== 'number' || !Number.isSafeInteger(value.expiresAt)) return null;
  const now = Date.now();
  // Absolute session expiry is checked again by every server-side API.
  if (value.expiresAt <= now || value.expiresAt > now + MAX_SESSION_LIFETIME_MS + 60_000) return null;
  const { id, principalId, email, role, studentId } = value.user;
  if (!isUuid(id) || !isUuid(principalId) || id.toLowerCase() !== principalId.toLowerCase() ||
      typeof email !== 'string' || !email || email.length > 254 ||
      (role !== 'student' && !isStaffRole(role)) ||
      (role === 'student' ? !isUuid(studentId) : studentId !== null)) return null;

  return {
    user: {
      id: principalId.toLowerCase(),
      principalId: principalId.toLowerCase(),
      email,
      role,
      studentId: role === 'student' ? (studentId as string).toLowerCase() : null,
    },
    expiresAt: value.expiresAt,
  };
}

async function portalAuth(action: 'session' | 'logout', signal: AbortSignal): Promise<unknown> {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    body: JSON.stringify({ action }),
    signal,
  });
  if (!response.ok) throw new Error('Authentication service unavailable');
  return await response.json() as unknown;
}

function PageLoading({ label = 'Loading page' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="min-h-screen flex items-center justify-center bg-slate-50">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="w-10 h-10 border-4 border-slate-200 border-t-teal-700 rounded-full animate-spin" />
    </div>
  );
}

function PortalMessage({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="min-h-[55vh] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-sm p-8 text-center space-y-5">
        <img src={PSS_LOGO} alt="PSS Trust" className="w-16 h-16 rounded-full mx-auto" referrerPolicy="no-referrer" />
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
        {children && <div className="flex flex-wrap justify-center items-center gap-3">{children}</div>}
        <Link to="/" className="inline-block text-sm font-semibold text-emerald-700 hover:underline">Return to PSS Trust Home</Link>
      </div>
    </section>
  );
}

const PORTAL_BUTTON = 'inline-flex items-center justify-center px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';

function MigrationPending({ title, onLogout }: { title: string; onLogout?: () => void }) {
  return (
    <PortalMessage title={title} message="This service is temporarily unavailable while its secure data-access system is being upgraded. Please contact PSS Trust staff for assistance.">
      <Link to="/contact-us" className={PORTAL_BUTTON}>Contact PSS Trust</Link>
      {onLogout && <button type="button" onClick={onLogout} className="px-4 py-3 rounded-xl text-sm font-semibold border border-slate-200">Sign out</button>}
    </PortalMessage>
  );
}

/**
 * Mount only inside portal routes. A fresh mount or refresh checks the
 * server session before any protected component is rendered.
 *
 * No token, role, or student identity is restored from browser storage.
 * All actions still need independently scoped server-side authorization.
 */
function SessionGate({
  allowAnonymous = false,
  roles = ALL_PORTAL_ROLES,
  loginPath = '/admin-login',
  children,
}: {
  allowAnonymous?: boolean;
  roles?: readonly PortalRole[];
  loginPath?: '/admin-login' | '/signup';
  children: (session: VerifiedSession | null, logout: () => void) => React.ReactNode;
}) {
  const navigate = useNavigate();
  const [state, setState] = useState<PortalState>({ kind: 'checking' });
  const mounted = React.useRef(false);
  const request = React.useRef<AbortController | null>(null);
  const logoutRequested = React.useRef(false);

  const refresh = React.useCallback(async (blocking = false) => {
    if (!mounted.current || logoutRequested.current || request.current) return;
    if (blocking) setState({ kind: 'checking' });
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
    try {
      const result = await portalAuth('session', controller.signal);
      if (!mounted.current || request.current !== controller || logoutRequested.current) return;
      if (isRecord(result) && result.success === true && result.authenticated === false) {
        setState({ kind: 'anonymous' });
        return;
      }
      const session = parseVerifiedSession(result);
      setState(session ? { kind: 'verified', session } : { kind: 'unavailable' });
    } catch {
      if (mounted.current && request.current === controller && !logoutRequested.current) {
        // On a failed refresh, unmount protected views rather than trust an
        // old role or misrepresent an outage as a confirmed logout.
        setState({ kind: 'unavailable' });
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh(true);
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') void refresh(false);
    };
    const pageshow = (event: PageTransitionEvent) => {
      if (event.persisted) void refresh(true);
    };
    const offline = () => {
      if (logoutRequested.current) return;
      request.current?.abort();
      request.current = null;
      setState({ kind: 'unavailable' });
    };
    const timer = window.setInterval(refreshVisible, SESSION_REFRESH_INTERVAL_MS);
    window.addEventListener('focus', refreshVisible);
    window.addEventListener('online', refreshVisible);
    window.addEventListener('offline', offline);
    window.addEventListener('pageshow', pageshow);
    document.addEventListener('visibilitychange', refreshVisible);

    return () => {
      mounted.current = false;
      request.current?.abort();
      request.current = null;
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshVisible);
      window.removeEventListener('online', refreshVisible);
      window.removeEventListener('offline', offline);
      window.removeEventListener('pageshow', pageshow);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [refresh]);

  const expiresAt = state.kind === 'verified' ? state.session.expiresAt : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const expire = () => {
      // Don't let an older response restore an expired local view.
      if (logoutRequested.current) return;
      request.current?.abort();
      request.current = null;
      setState({ kind: 'checking' });
      void refresh(true);
    };
    const remaining = expiresAt - Date.now();
    if (remaining <= 0) {
      expire();
      return;
    }
    const timer = window.setTimeout(expire, remaining);
    return () => window.clearTimeout(timer);
  }, [expiresAt, refresh]);

  const signOut = React.useCallback(async () => {
    if (!mounted.current || (logoutRequested.current && request.current)) return;
    // Immediately remove the protected view and invalidate pending lookups.
    logoutRequested.current = true;
    request.current?.abort();
    request.current = null;
    setState({ kind: 'signing-out' });
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
    try {
      const result = await portalAuth('logout', controller.signal);
      if (!mounted.current || request.current !== controller) return;
      if (!isRecord(result) || result.success !== true) throw new Error('Logout unconfirmed');
      setState({ kind: 'anonymous' });
      navigate('/', { replace: true });
    } catch {
      if (mounted.current && request.current === controller) {
        setState({ kind: 'logout-unconfirmed' });
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }, [navigate]);

  const logout = () => { void signOut(); };

  if (state.kind === 'checking') return <PageLoading label="Checking verified session" />;
  if (state.kind === 'signing-out') return <PageLoading label="Signing out" />;
  if (state.kind === 'logout-unconfirmed') {
    return (
      <PortalMessage title="Sign-out not confirmed" message="The secured view is closed, but the server has not confirmed session revocation. Retry signing out, especially on a shared device.">
        <button type="button" className={PORTAL_BUTTON} onClick={logout}>Retry sign-out</button>
      </PortalMessage>
    );
  }
  if (state.kind === 'unavailable') {
    return (
      <PortalMessage title="Authentication unavailable" message="We could not verify your session. Please retry after checking your connection. No protected information is shown.">
        <button type="button" className={PORTAL_BUTTON} onClick={() => void refresh(true)}>Retry</button>
        <button type="button" className="px-4 py-3 rounded-xl text-sm font-semibold border border-slate-200" onClick={logout}>Sign out</button>
      </PortalMessage>
    );
  }
  if (state.kind === 'anonymous') {
    if (allowAnonymous) return <>{children(null, logout)}</>;
    return (
      <PortalMessage title="Sign-in required" message="Please sign in with an independently approved PSS Trust account.">
        <Link className={PORTAL_BUTTON} to={loginPath}>{loginPath === '/signup' ? 'Student sign-in' : 'Admin Login'}</Link>
      </PortalMessage>
    );
  }

  const { session } = state;
  if (session.expiresAt <= Date.now()) return <PageLoading label="Session expired; checking again" />;
  if (!roles.includes(session.user.role)) {
    const home = isStaffRole(session.user.role) ? STAFF_HOME[session.user.role] : '/signup';
    return (
      <PortalMessage title="Access denied" message="Your verified account does not have the required role for this page.">
        <Link to={home} className={PORTAL_BUTTON}>Go to your portal</Link>
        <button type="button" onClick={logout} className="px-4 py-3 rounded-xl text-sm font-semibold border border-slate-200">Sign out</button>
      </PortalMessage>
    );
  }

  // Reset every child when the server changes account/role. No old account's
  // component state may carry over into another account's dashboard.
  const identityKey = session.user.principalId + ':' + session.user.role + ':' + (session.user.studentId ?? '');
  return <React.Fragment key={identityKey}>{children(session, logout)}</React.Fragment>;
}

function MigratedRoute({
  route, title, onLogout, children,
}: {
  route: string;
  title: string;
  onLogout?: () => void;
  children: React.ReactNode;
}) {
  if (!MIGRATED_PORTAL_ROUTES.has(route)) return <MigrationPending title={title} onLogout={onLogout} />;
  return <>{children}</>;
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Remove only the old, untrusted enrollment and password state.
    // The previous browser-written ID is no longer an identity source.
    try {
      sessionStorage.removeItem('_tmp_pwd');
      sessionStorage.removeItem('registeredStudentId');
    } catch {
      // Web Storage is optional; new authentication is cookie based.
    }
  }, []);

  const gateKey = location.key + ':' + normalizeRoute(location.pathname);
  const backHome = () => navigate('/');
  const openPassword = () => navigate('/change-password');

  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about-us" element={<About />} />
            <Route path="/our-impact" element={<Impact />} />
            <Route path="/success-stories" element={<SuccessStories />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/contact-us" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/data-retention" element={<DataRetention />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />

            {/* After Signup.tsx is replaced, this callback intentionally ignores
                any student ID from the UI and forces fresh server verification. */}
            <Route path="/signup" element={
              <MigratedRoute route="/signup" title="Student sign-in and registration">
                <Signup onBack={backHome} onSuccess={() => window.location.replace('/face-registration')} />
              </MigratedRoute>
            } />

            <Route path="/face-registration" element={
              <SessionGate key={gateKey} roles={['student']} loginPath="/signup">
                {(session, logout) => session?.user.studentId ? (
                  <MigratedRoute route="/face-registration" title="Face enrollment" onLogout={logout}>
                    <div>
                      <div className="flex justify-end px-4 py-2">
                        <button type="button" onClick={logout} className="text-sm font-semibold text-slate-600 hover:underline">Sign out</button>
                      </div>
                      <FaceRegistration
                        studentId={session.user.studentId}
                        onSuccess={() => navigate('/', { replace: true })}
                        onCancel={backHome}
                        onAlternative={() => navigate('/contact-us')}
                      />
                    </div>
                  </MigratedRoute>
                ) : <PortalMessage title="Enrollment unavailable" message="An approved student account is required." />}
              </SessionGate>
            } />

            <Route path="/daily-attendance" element={
              <SessionGate key={gateKey} roles={ALL_PORTAL_ROLES} loginPath="/signup">
                {(_session, logout) => (
                  <MigratedRoute route="/daily-attendance" title="Daily attendance" onLogout={logout}>
                    <Attendance onBack={backHome} />
                  </MigratedRoute>
                )}
              </SessionGate>
            } />
            <Route path="/student-attendance" element={
              <SessionGate key={gateKey} roles={ALL_PORTAL_ROLES} loginPath="/signup">
                {(_session, logout) => (
                  <MigratedRoute route="/student-attendance" title="Student attendance" onLogout={logout}>
                    <StudentAttendance onBack={backHome} />
                  </MigratedRoute>
                )}
              </SessionGate>
            } />
            {/* Applicant identity and eligibility must be enforced by the
                replacement application APIs before either route is reopened. */}
            <Route path="/fee-application" element={
              <MigratedRoute route="/fee-application" title="Fee application">
                <FeeApplication onBack={backHome} />
              </MigratedRoute>
            } />
            <Route path="/check-status" element={
              <MigratedRoute route="/check-status" title="Application status">
                <CheckStatus onBack={backHome} />
              </MigratedRoute>
            } />

            <Route path="/admin-login" element={
              <SessionGate key={gateKey} allowAnonymous roles={STAFF_ROLES}>
                {(session, logout) => session && isStaffRole(session.user.role) ? (
                  <PortalMessage title="You are signed in" message="Continue to the dashboard assigned to your verified account.">
                    <Link to={STAFF_HOME[session.user.role]} className={PORTAL_BUTTON}>Go to Dashboard</Link>
                    <button type="button" onClick={logout} className="px-4 py-3 rounded-xl text-sm font-semibold border border-slate-200">Sign out</button>
                  </PortalMessage>
                ) : <AdminLogin onBack={backHome} />}
              </SessionGate>
            } />

            {/* The pending OTP cookie is not a verified session. The OTP page
                performs verification itself and reloads the protected route. */}
            <Route path="/admin-otp" element={<AdminOtp />} />
            <Route path="/chairman-login" element={<Navigate to="/admin-login" replace />} />
            <Route path="/incharge-login" element={<Navigate to="/admin-login" replace />} />
            <Route path="/chairman-otp" element={<Navigate to="/admin-login" replace />} />
            <Route path="/incharge-otp" element={<Navigate to="/admin-login" replace />} />

            <Route path="/chairman-dashboard" element={
              <SessionGate key={gateKey} roles={['chairman']}>
                {(_session, logout) => (
                  <MigratedRoute route="/chairman-dashboard" title="Chairman dashboard" onLogout={logout}>
                    <ChairmanDashboard students={[]} onLogout={logout} onChangePassword={openPassword} />
                  </MigratedRoute>
                )}
              </SessionGate>
            } />
            <Route path="/super-incharge-dashboard" element={
              <SessionGate key={gateKey} roles={['super_incharge']}>
                {(_session, logout) => (
                  <MigratedRoute route="/super-incharge-dashboard" title="Super Incharge dashboard" onLogout={logout}>
                    <SuperInchargeDashboard onLogout={logout} onChangePassword={openPassword} />
                  </MigratedRoute>
                )}
              </SessionGate>
            } />
            <Route path="/incharge-dashboard" element={
              <SessionGate key={gateKey} roles={['branch_incharge']}>
                {(_session, logout) => (
                  <MigratedRoute route="/incharge-dashboard" title="Branch Incharge dashboard" onLogout={logout}>
                    <InchargeDashboard onLogout={logout} onChangePassword={openPassword} />
                  </MigratedRoute>
                )}
              </SessionGate>
            } />
            <Route path="/change-password" element={
              <SessionGate key={gateKey} roles={STAFF_ROLES}>
                {(session, logout) => session && isStaffRole(session.user.role) ? (
                  <MigratedRoute route="/change-password" title="Change password" onLogout={logout}>
                    <ChangePassword
                      chairmanEmail={session.user.email}
                      userRole={session.user.role}
                      onLogout={logout}
                      onBack={() => navigate(STAFF_HOME[session.user.role as StaffRole])}
                    />
                  </MigratedRoute>
                ) : <PortalMessage title="Access denied" message="A verified staff account is required." />}
              </SessionGate>
            } />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <Router>
      <RouteSeo />
      <ScrollToTop />
      <AppContent />
    </Router>
  );
}
