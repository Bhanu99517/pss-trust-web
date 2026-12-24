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
    } catch (error: any) {
      console.warn('Dynamic import failed, retrying module load...', error);
      try {
        await new Promise((resolve) => setTimeout(resolve, 800));
        return await factory();
      } catch (retryError) {
        const key = 'module_retry_' + window.location.pathname;
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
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

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Unhandled app error:', error, errorInfo);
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
                sessionStorage.clear();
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

import { supabase } from './supabaseClient';
import type { User } from '@supabase/supabase-js';

import { CHAIRMAN_EMAIL } from './config';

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

function AppContent() {
  const [registeredStudentId, setRegisteredStudentId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('registeredStudentId');
    } catch {
      return null;
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const chairmanEmail = CHAIRMAN_EMAIL;
  const navigate = useNavigate();

  useEffect(() => {
    try {
      if (registeredStudentId) {
        sessionStorage.setItem('registeredStudentId', registeredStudentId);
      } else {
        sessionStorage.removeItem('registeredStudentId');
      }
    } catch {
      // Storage can be disabled; keep the current in-memory registration state.
    }
  }, [registeredStudentId]);

  const { pathname } = useLocation();
  const route = normalizeRoute(pathname);
  const requiresAdminState = route === '/admin-login' ||
    route === '/chairman-dashboard' ||
    route === '/super-incharge-dashboard' ||
    route === '/incharge-dashboard' ||
    route === '/change-password';

  useEffect(() => {
    let mounted = true;
    let revision = 0;
    let currentIdentity: string | undefined;
    let receivedAuthEvent = false;
    let pendingLookup: number | undefined;

    function applySession(nextUser: User | null) {
      if (!mounted) return;
      const identity = nextUser ? nextUser.id + ':' + (nextUser.email ?? '') : '';
      setUser(nextUser);

      if (identity === currentIdentity) return;
      currentIdentity = identity;
      const requestRevision = ++revision;
      if (pendingLookup !== undefined) window.clearTimeout(pendingLookup);

      setUserRole(null);
      if (!nextUser) {
        setIsLoading(false);
        return;
      }

      const email = nextUser.email;
      if (email && email === chairmanEmail) {
        setUserRole('chairman');
        setIsLoading(false);
        return;
      }
      if (!email) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      // Defer queries until the auth callback has completed. Ignore stale results
      // if a user signs out or switches accounts during the role lookup.
      pendingLookup = window.setTimeout(async () => {
        try {
          const { data, error } = await supabase
            .from('incharges')
            .select('role')
            .eq('email', email)
            .single();

          if (error) throw error;
          if (!mounted || requestRevision !== revision) return;

          if (data?.role === 'branch_incharge' || data?.role === 'super_incharge') {
            setUserRole(data.role);
          } else {
            setUserRole(null);
          }
        } catch (error) {
          if (!mounted || requestRevision !== revision) return;
          console.error('Error fetching user role:', error);
          setUserRole(null);
        } finally {
          if (mounted && requestRevision === revision) setIsLoading(false);
        }
      }, 0);
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      receivedAuthEvent = true;
      applySession(session?.user ?? null);
    });

    void supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (!mounted || receivedAuthEvent) return;
      if (error) throw error;
      applySession(session?.user ?? null);
    }).catch((error) => {
      if (!mounted || receivedAuthEvent) return;
      console.error('Unable to restore the admin session:', error);
      applySession(null);
    });

    return () => {
      mounted = false;
      revision += 1;
      if (pendingLookup !== undefined) window.clearTimeout(pendingLookup);
      subscription.unsubscribe();
    };
  }, [chairmanEmail]);

  // Search crawlers and anonymous visitors must not wait for admin authentication.
  // Administrative routes still wait for the existing session and role to resolve.
  if (isLoading && requiresAdminState) {
    return (
      <div role="status" aria-live="polite" className="min-h-screen flex items-center justify-center bg-white">
        <span className="sr-only">Checking administrator session</span>
        <div aria-hidden="true" className="w-12 h-12 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={
        <div role="status" aria-live="polite" className="min-h-screen flex items-center justify-center bg-slate-50">
          <span className="sr-only">Loading page</span>
          <div aria-hidden="true" className="w-10 h-10 border-4 border-slate-200 border-t-teal-700 rounded-full animate-spin" />
        </div>
      }>
        <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
        <Route path="/about-us" element={<About />} />
        <Route path="/our-impact" element={<Impact />} />
        <Route path="/success-stories" element={<SuccessStories />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/contact-us" element={<Contact />} />
        <Route path="/privacy-policy"   element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/data-retention"   element={<DataRetention />} />
        <Route path="/cookie-policy"    element={<CookiePolicy />} />
        <Route path="/signup" element={
          <Signup 
            onBack={() => navigate('/')} 
            onSuccess={(id) => {
              setRegisteredStudentId(id);
              navigate('/face-registration');
            }} 
          />
        } />
        
        <Route path="/face-registration" element={
          registeredStudentId ? (
            <FaceRegistration 
              studentId={registeredStudentId}
              onSuccess={() => {
                setRegisteredStudentId(null);
                alert('Registration complete! You can now mark your attendance.');
                navigate('/');
              }}
            />
          ) : (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">Please sign up first to register your face.</p>
              <Link to="/signup" className="text-emerald-600 font-bold hover:underline">Go to Sign Up</Link>
            </div>
          )
        } />

        <Route path="/daily-attendance" element={<Attendance onBack={() => navigate('/')} />} />
        <Route path="/student-attendance" element={<StudentAttendance onBack={() => navigate('/')} />} />
        <Route path="/fee-application" element={<FeeApplication onBack={() => navigate('/')} />} />
        <Route path="/check-status" element={<CheckStatus onBack={() => navigate('/')} />} />
        
        <Route path="/admin-login" element={
          user && userRole ? (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">You are already logged in.</p>
              <button 
                onClick={() => {
                  if (userRole === 'chairman') navigate('/chairman-dashboard');
                  else if (userRole === 'super_incharge') navigate('/super-incharge-dashboard');
                  else navigate('/incharge-dashboard');
                }}
                className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all"
              >
                Go to Dashboard
              </button>
            </div>
          ) : user ? (
            <div className="p-12 text-center">
              <h1 className="text-xl font-bold mb-3">Unable to verify administrator access</h1>
              <p className="mb-4 text-slate-600">Please sign out and contact the trust administrator if your role could not be verified.</p>
              <button
                type="button"
                onClick={async () => {
                  await supabase.auth.signOut();
                }}
                className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <AdminLogin
              onBack={() => navigate('/')} 
            />
          )
        } />
        
        <Route path="/admin-otp" element={<AdminOtp />} />
        
        {/* Redirect old routes to new admin login */}
        <Route path="/chairman-login" element={<Navigate to="/admin-login" replace />} />
        <Route path="/incharge-login" element={<Navigate to="/admin-login" replace />} />
        <Route path="/chairman-otp" element={<Navigate to="/admin-login" replace />} />
        <Route path="/incharge-otp" element={<Navigate to="/admin-login" replace />} />
        
        <Route path="/chairman-dashboard" element={
          user && userRole === 'chairman' ? (
            <ChairmanDashboard 
              students={[] /* ChairmanDashboard loads its own student list. */} 
              onLogout={async () => {
                await supabase.auth.signOut();
                navigate('/');
              }} 
              onChangePassword={() => navigate('/change-password')}
            />
          ) : (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">Access denied. Please login as Chairman.</p>
              <Link to="/admin-login" className="text-slate-900 font-bold hover:underline">Admin Login</Link>
            </div>
          )
        } />

        <Route path="/super-incharge-dashboard" element={
          user && userRole === 'super_incharge' ? (
            <SuperInchargeDashboard 
              onLogout={async () => {
                await supabase.auth.signOut();
                navigate('/');
              }} 
              onChangePassword={() => navigate('/change-password')}
            />
          ) : (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">Access denied. Please login as Super Incharge.</p>
              <Link to="/admin-login" className="text-slate-900 font-bold hover:underline">Admin Login</Link>
            </div>
          )
        } />

        <Route path="/incharge-dashboard" element={
          user && userRole === 'branch_incharge' ? (
            <InchargeDashboard 
              onLogout={async () => {
                await supabase.auth.signOut();
                navigate('/');
              }} 
              onChangePassword={() => navigate('/change-password')}
            />
          ) : (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">Access denied. Please login as Incharge.</p>
              <Link to="/admin-login" className="text-emerald-600 font-bold hover:underline">Admin Login</Link>
            </div>
          )
        } />
        
        <Route path="/change-password" element={
          user && userRole ? (
            <ChangePassword 
              chairmanEmail={user?.email || chairmanEmail}
              userRole={userRole}
              onLogout={async () => {
                await supabase.auth.signOut();
                navigate('/');
              }}
              onBack={() => {
                if (userRole === 'chairman') {
                  navigate('/chairman-dashboard');
                } else if (userRole === 'super_incharge') {
                  navigate('/super-incharge-dashboard');
                } else {
                  navigate('/incharge-dashboard');
                }
              }} 
            />
          ) : (
            <div className="p-20 text-center">
              <p className="mb-4 text-slate-600">Access denied. Please login to access Settings.</p>
              <Link to="/admin-login" className="text-slate-900 font-bold hover:underline">Admin Login</Link>
            </div>
          )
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
