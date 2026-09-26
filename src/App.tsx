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
  Mail, 
  MapPin, 
  ChevronDown, 
  Menu, 
  X,
  ArrowRight,
  Facebook,
  Instagram,
  Linkedin,
  Youtube,
  Twitter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import Signup from './components/Signup';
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
import { User } from '@supabase/supabase-js';

import { CHAIRMAN_EMAIL } from './config';

const PSS_LOGO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg";
const CHAIRMAN_PHOTO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/09572fd3-89d2-44ec-a9ad-be7ef63729bf.jpg";

function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [activeSection, setActiveSection] = useState('home');

  useEffect(() => {
    const path = location.pathname.substring(1) || 'home';
    setActiveSection(path);
  }, [location]);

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

  const branches = [
    "BHEL", "Bollaram", "MYP", "MKR", "ECIL"
  ];

  const isDashboard = location.pathname.includes('dashboard') || 
                      location.pathname === '/change-password' || 
                      location.pathname === '/admin-login' || 
                      location.pathname === '/admin-otp';

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-slate-900 overflow-x-hidden">
      {/* Top Header Info Bar */}
      {!isDashboard && (
        <div className="hidden lg:flex justify-between items-center px-8 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <img src={PSS_LOGO} alt="PSS Logo" className="w-12 h-12 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
              <div>
                <h1 className="text-lg font-bold text-slate-800 leading-tight">Potukuchi Somasundara</h1>
                <p className="text-xs font-medium text-slate-500">Social Welfare & Charitable Trust</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <img src={CHAIRMAN_PHOTO} alt="Chairman" className="w-10 h-10 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
              <div>
                <p className="text-xs font-bold text-slate-800">Dr (H.C) P Srinivas</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider">CHAIRMAN</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-slate-200/50 px-4 py-2 rounded-lg">
              <Phone className="w-4 h-4 text-slate-600" />
              <span className="text-sm font-bold text-slate-700">9346206332</span>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Bar */}
      {!isDashboard && (
        <nav className="sticky top-0 z-50 bg-slate-900 text-white px-4 lg:px-8 py-3 shadow-lg">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            {/* Mobile Logo/Title */}
            <Link to="/" className="lg:hidden flex items-center gap-2">
              <img src={PSS_LOGO} alt="PSS Logo" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
              <span className="font-bold text-sm">PSS Trust</span>
            </Link>

            {/* Desktop Menu */}
            <div className="hidden lg:flex items-center gap-8">
              {navItems.map((item) => (
                <div key={item.id || 'home-link'} className="relative group">
                  {item.hasDropdown ? (
                    <button
                      className={`text-sm font-medium transition-colors flex items-center gap-1 hover:text-emerald-400 py-4 ${activeSection === item.id ? 'text-emerald-400' : 'text-slate-300'}`}
                    >
                      {item.label}
                      <ChevronDown className="w-3 h-3 transition-transform group-hover:rotate-180" />
                    </button>
                  ) : (
                    <Link
                      to={item.path!}
                      className={`text-sm font-medium transition-colors flex items-center gap-1 hover:text-emerald-400 py-4 ${activeSection === item.id ? 'text-emerald-400' : 'text-slate-300'}`}
                    >
                      {item.label}
                    </Link>
                  )}

                  {item.hasDropdown && (
                    <div className="absolute top-full left-0 w-56 bg-white rounded-xl shadow-2xl border border-slate-100 py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top scale-95 group-hover:scale-100 z-[100]">
                      {item.subItems?.map((sub, idx) => (
                        <Link 
                          key={idx}
                          to={sub.path}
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
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="lg:hidden fixed top-0 left-0 bottom-0 w-[280px] bg-slate-900 z-[110] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <img src={PSS_LOGO} alt="PSS Logo" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                  <span className="font-bold text-white">PSS Trust</span>
                </div>
                <button 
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
      <main className="flex-1">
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
                  alt="PSS Logo" 
                  className="w-12 h-12 rounded-full shadow-md border-2 border-white" 
                  referrerPolicy="no-referrer" 
                />
                <div className="flex flex-col">
                  <span className="text-slate-900 font-extrabold text-xl tracking-tight leading-none mb-1">PSS Trust</span>
                  <span className="text-xs text-slate-500 font-medium">
                    Build by{" "}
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
    return sessionStorage.getItem('registeredStudentId');
  });
  const [students, setStudents] = useState<any[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const chairmanEmail = CHAIRMAN_EMAIL;
  const navigate = useNavigate();

  useEffect(() => {
    if (registeredStudentId) {
      sessionStorage.setItem('registeredStudentId', registeredStudentId);
    } else {
      sessionStorage.removeItem('registeredStudentId');
    }
  }, [registeredStudentId]);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.email!);
      } else {
        setIsLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserRole(session.user.email!);
      } else {
        setUserRole(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserRole = async (email: string) => {
    if (email === chairmanEmail) {
      setUserRole('chairman');
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('incharges')
        .select('role')
        .eq('email', email)
        .single();

      if (error) throw error;
      setUserRole(data?.role || 'branch_incharge');
    } catch (error) {
      console.error('Error fetching user role:', error);
      setUserRole('branch_incharge');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchStudents();
    }
  }, [user]);

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStudents(data || []);
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="w-10 h-10 border-4 border-slate-200 border-t-teal-700 rounded-full animate-spin" />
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
          user ? (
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
              students={students} 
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
          user ? (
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
      <ScrollToTop />
      <AppContent />
    </Router>
  );
}
