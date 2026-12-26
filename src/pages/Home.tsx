import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { CheckCircle2, ArrowRight, ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';

const About = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/aff82b67-7639-4645-833e-b9d51e5441e6.jpg";

const About_1 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/9015272e-26b9-46f8-ad31-b931f292a3d1.jpg";

const About_2 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/36fd1bc9-9df7-43ec-8686-90df6c5d31dc.jpg";

const About_3 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/93220445-fe4a-42c6-9cac-08abeb372b38.jpg";

const About_4 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/3e5bcc9c-59e6-44eb-9016-076f7cbfadfd.jpg";

const About_5 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/739400e4-e418-4e8a-9c42-cddfa08d7544.jpg";

const pledgePoster = '/images/promise-to-practice.webp';

const supportServices = [
  'Educational support through graduation and postgraduate studies',
  'Meals, college fees, examination fees and study materials',
  'Transportation facilities',
  'Online and offline classes',
];

// Descriptions correspond to the same photographs already used in the gallery.
const aboutImages = [
  { src: About, alt: 'PSS Trust student assembly' },
  { src: About_1, alt: 'PSS Trust classroom activity' },
  { src: About_2, alt: 'PSS Trust distribution camp' },
  { src: About_3, alt: 'PSS Trust science laboratory' },
  { src: About_4, alt: 'PSS Trust student achievement' },
  { src: About_5, alt: 'PSS Trust seminar' },
];

export default function Home() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isCarouselVisible, setIsCarouselVisible] = useState(false);
  const [isCarouselFocused, setIsCarouselFocused] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  // The homepage mounts after the browser's initial fragment navigation.
  useEffect(() => {
    if (window.location.hash !== '#student-pledge') return;
    const frame = requestAnimationFrame(() => document.getElementById('student-pledge')?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, []);

  // Avoid rotating and fetching photographs while the carousel is off-screen.
  useEffect(() => {
    const element = carouselRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsCarouselVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsCarouselVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (
      !isCarouselVisible ||
      isCarouselPaused ||
      isCarouselFocused ||
      prefersReducedMotion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [isCarouselVisible, isCarouselPaused, isCarouselFocused, prefersReducedMotion]);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + aboutImages.length) % aboutImages.length);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section id="home" aria-labelledby="home-heading" className="relative pt-12 lg:pt-20 pb-20 lg:pb-32 px-6 lg:px-8 bg-slate-50 overflow-hidden" style={{ paddingTop: '30px', paddingLeft: '35px', paddingRight: '35px', paddingBottom: '45px' }}>
        <img
          src="/images/PSS-Banner.png"
          alt="Potukuchi Somasundara Social Welfare and Charitable Trust (PSS Trust) banner"
          width={1854}
          height={848}
          loading="eager"
          fetchPriority="high"
          className="w-full h-auto object-contain"
        />
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <p className="text-[10px] lg:text-xs font-bold text-emerald-600 uppercase tracking-[0.3em] mb-4 lg:mb-6">
            Empowering Students Since 2003
          </p>
          <h1
            id="home-heading"
            className="text-3xl sm:text-4xl lg:text-7xl font-serif font-bold text-slate-900 mb-6 lg:mb-8 leading-[1.2] lg:leading-[1.1]"
          >
            PSS Trust: Quality Education <br className="hidden lg:block" /> for Every Student
          </h1>
          <p className="text-base lg:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            <strong className="font-semibold text-slate-800">Potukuchi Somasundara Social Welfare &amp; Charitable Trust (PSS Trust)</strong> is a registered non-profit organization in Miyapur, Hyderabad, Telangana. Since 2003, we have supported underprivileged students through education, academic assistance, mentoring and career guidance, helping them pursue higher studies and employment opportunities.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/about-us"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-teal-700 text-white font-semibold text-sm hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Learn About PSS Trust
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/our-impact"
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Explore Our Impact
            </Link>
          </div>
        </div>

        {/* Decorative background elements */}
        <div aria-hidden="true" className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-emerald-400 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-400 rounded-full blur-3xl"></div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="py-16 lg:py-24 px-6 lg:px-8 max-w-7xl mx-auto flex flex-col gap-12 lg:gap-16" style={{ paddingTop: '25px' }}>
        {/* What's New Program Card - Full Width */}
        <div id="whats-new-card" className="relative text-left w-full py-6 lg:py-8 px-0 sm:pl-[45px] sm:pr-[45px] mx-0">
          <h2 id="shiksha-setu-heading" className="text-xl lg:text-3xl font-bold text-teal-800 tracking-tight mb-6 text-center">
            School + Shiksha Setu Program
          </h2>

          <ul className="space-y-4 text-sm lg:text-base text-slate-700 leading-relaxed list-none pl-0 text-justify">
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                Since its establishment in 2003, PSS Trust has supported underprivileged children through education and long-term career guidance. As a registered NGO (Reg. No: 95/2003), our work focuses on helping students—especially girls—complete their school education successfully and move toward higher studies or skill-based careers that lead to stable livelihoods.
              </span>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                To strengthen this mission, we have launched the <strong className="font-semibold text-teal-900">PSS Trust – School + Shiksha Setu Program</strong> for <span className="font-semibold text-teal-950 underline decoration-teal-500/50">9th and 10th-grade students</span> studying in government schools. This program is designed to improve academic performance, reduce dropouts, and guide students in making informed decisions about their future.
              </span>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                Under this initiative, students receive <strong className="font-semibold text-slate-900">daily homework assistance and academic support</strong> to reinforce what they learn in school. Trained volunteers work closely with students to clarify doubts, improve understanding, and build confidence in key subjects. All activities are carried out under the guidance of school authorities to ensure quality and consistency.
              </span>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                In addition to academic support, the program provides <strong className="font-semibold text-slate-950">career guidance and counseling</strong>. Students are encouraged to explore technical and vocational pathways such as polytechnic courses after their SSC exams. PSS Trust also supports eligible students with <strong className="font-semibold text-slate-900">entrance exam guidance, study materials, coaching assistance, and mentoring</strong> to help them continue their education without financial burden.
              </span>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                The program further supports students beyond school by offering <strong className="font-semibold text-slate-900">continued academic guidance, skill development, and placement-oriented support</strong>, helping them progress toward engineering education or suitable employment opportunities.
              </span>
            </li>
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                Through the PSS Program, PSS Trust continues its commitment to creating <strong className="font-semibold text-slate-900">equal educational opportunities and building brighter futures</strong> for children from underserved communities.
              </span>
            </li>
          </ul>

          {/* Divider */}
          <hr className="my-10 lg:my-12 border-slate-200" />

          {/* Award Section */}
          <div className="space-y-6">
            <h2 className="text-lg lg:text-2xl font-bold text-[#15803d] text-center italic tracking-tight font-sans">
              "Sant Eshwer Samman 2025 – Best Social Service Award"
            </h2>

            <blockquote className="space-y-4 text-sm lg:text-base text-slate-700 leading-relaxed text-justify max-w-5xl mx-auto">
              <p>
                I am truly humbled and deeply grateful to receive the <strong className="font-semibold text-rose-600">"Sant Eshwer Samman 2025 – Best Social Service Award"</strong> for our work in empowering BPL (Below Poverty Line) children through education and support.
              </p>

              <p className="italic font-medium text-slate-800 border-l-2 border-teal-500 pl-4 py-1 text-left">
                This honor belongs not just to me, but to every single person who believed in our mission — our dedicated volunteers, kind-hearted donors, passionate mentors, and the countless well-wishers who have walked this journey with us.
              </p>

              <p>
                When I founded PSS Trust, My vision was simple yet powerful — no child should be denied the right to education because of their circumstances. Today, seeing hundreds of young lives shine brighter is a reminder that compassion can transform communities.
              </p>

              <p>
                This award is a milestone, not a destination. It fuels our commitment to reach more children, open more doors of opportunity, and build a future where every child can dream fearlessly and achieve boundlessly.
              </p>

              <p>
                I extend my heartfelt gratitude to everyone who has supported us. Together, we are not just offering help — we are igniting hope.
              </p>
            </blockquote>

            <div className="text-right pt-4 max-w-5xl mx-auto">
              <p className="font-bold text-slate-900 font-sans text-base lg:text-lg mb-0.5">– Potukuchi Srinivas</p>
              <p className="text-sm lg:text-base text-slate-500 font-medium italic">Chairman & Founder</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center px-0 sm:pl-[45px] sm:pr-[45px]">
          <div className="relative mt-8 lg:mt-0 group">
            <div
              ref={carouselRef}
              role="region"
              aria-label="PSS Trust activity photographs"
              onFocusCapture={() => setIsCarouselFocused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setIsCarouselFocused(false);
                }
              }}
              className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 relative aspect-[4/3]"
            >
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentImageIndex}
                  src={aboutImages[currentImageIndex].src}
                  alt={aboutImages[currentImageIndex].alt}
                  loading="lazy"
                  decoding="async"
                  initial={prefersReducedMotion ? false : { opacity: 0, x: 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: prefersReducedMotion ? 0 : -100 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: 'easeInOut' }}
                  className="absolute inset-0 w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>

              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setIsCarouselPaused((paused) => !paused)}
                  aria-label={isCarouselPaused ? 'Play photo slideshow' : 'Pause photo slideshow'}
                  aria-pressed={isCarouselPaused}
                  className="absolute top-3 right-3 z-20 rounded-full bg-white/90 text-slate-900 shadow-lg p-2 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                >
                  {isCarouselPaused
                    ? <Play className="w-4 h-4" aria-hidden="true" />
                    : <Pause className="w-4 h-4" aria-hidden="true" />}
                </button>
              )}

              {/* Navigation Arrows */}
              <button
                type="button"
                onClick={prevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-slate-900 shadow-lg opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity z-20 hover:bg-white"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-slate-900 shadow-lg opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity z-20 hover:bg-white"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Indicators */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                {aboutImages.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === currentImageIndex ? 'bg-emerald-600 w-4' : 'bg-white/50'
                    }`}
                    aria-label={`Go to image ${idx + 1}`}
                    aria-current={idx === currentImageIndex ? 'true' : undefined}
                  />
                ))}
              </div>
            </div>
            {/* Decorative dots */}
            <div className="hidden lg:block absolute -bottom-6 -right-6 w-24 h-24 bg-indigo-100 rounded-full -z-10">
            </div>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-indigo-900 mb-6 lg:mb-8">About PSS Trust</h2>

            <div className="space-y-4 lg:space-y-6 text-sm lg:text-base text-slate-600 leading-relaxed text-justify">
              <p>
                <strong className="font-bold text-slate-900">PSS Trust — Potukuchi Somasundara Social Welfare and Charitable Trust</strong> (Registration No. 95/2003) was established on 15 August 2003 by Dr. (H.C.) P. Srinivas in memory of his father, P. Somasundara Sastry, an award-winning teacher from Andhra Pradesh.
              </p>
              <p>
                Children from Below Poverty Line (BPL) families, migrant-worker households and families of daily wage earners often face financial and social barriers to continuing their secondary and higher education. PSS Trust works to reduce those barriers through academic support, mentoring and career guidance, with particular attention to students who might otherwise leave school early.
              </p>
            </div>
            <Link
              to="/about-us"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-900 hover:underline"
            >
              Learn more about the trust and its mission
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Student Prospects Section */}
      <section id="student" aria-labelledby="student-heading" className="py-16 lg:py-24 px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 id="student-heading" className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-slate-900 mb-8 lg:mb-12">Student Education and Career Support</h2>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 lg:p-12">
          <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-10 lg:gap-12">
            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mb-6 lg:mb-8 text-center lg:text-left">
                8-Year Career Path for Technical Education
              </h3>
              <div className="flex flex-col sm:flex-row gap-6 lg:gap-8 items-center lg:items-start">
                <div className="w-full sm:w-1/2 bg-slate-50 rounded-xl p-3 lg:p-4 border border-slate-200 overflow-hidden min-h-[220px] flex items-center justify-center">
                  <img
                    src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/3e32886a-6972-4c5d-a1e0-b718434e1850.png"
                    alt="PSS Trust technical education career pathway from secondary school to diploma, engineering and employment"
                    className="w-full rounded-lg shadow-sm"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="w-full sm:w-1/2">
                  <ul className="space-y-3 lg:space-y-4 text-sm lg:text-base text-slate-700 font-medium lg:text-left">
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Class 9</span> – Enrollment with the Trust and foundation learning</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Class 10</span> – Board examinations and polytechnic entrance preparation</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span>Selected students may pursue vocational courses after Class 10, with support toward employment after completing their training.</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Diploma</span> – 3 years</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Placement support</span></span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Engineering</span> – 3 years</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Placement support</span></span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mb-6 lg:mb-8 text-center lg:text-left">
                Our Support Services
              </h3>
              <div className="bg-slate-50 rounded-2xl p-6 lg:p-8 border border-slate-100">
                <ul className="space-y-4 lg:space-y-6">
                  {supportServices.map((service, idx) => (
                    <li key={idx} className="flex items-start gap-3 lg:gap-4">
                      <CheckCircle2 className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-600 shrink-0" />
                      <span className="text-sm lg:text-base text-slate-700 font-medium">{service}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 pt-6 border-t border-slate-200">
                  <p className="text-xs lg:text-sm text-slate-500 italic">
                    All services are provided free of cost to eligible students from BPL families.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section id="student-pledge" aria-labelledby="pledge-heading" className="mx-auto mt-12 max-w-2xl scroll-mt-24 lg:mt-20">
          <h3 id="pledge-heading" className="mb-6 text-center font-serif text-2xl font-bold text-slate-900 sm:text-3xl">
            Student Pledge
          </h3>
          <a
            href={pledgePoster}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-xl text-center text-sm font-semibold text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
          >
            <img
              src={pledgePoster}
              alt="Promise To Practice, the ten commitments of PSS Trust students"
              width={1131}
              height={1600}
              loading="lazy"
              decoding="async"
              className="h-auto w-full cursor-zoom-in rounded-xl border border-slate-200 shadow-sm"
            />
            <span className="inline-flex items-center gap-2 py-3 group-hover:underline">
              Open full-size poster
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">in a new tab</span>
            </span>
          </a>
          <details className="mt-2 border-y border-slate-200">
            <summary className="cursor-pointer py-4 font-semibold text-slate-800">Read the pledge as text</summary>
            <p className="mb-3 font-semibold text-slate-900">I Promise that</p>
            <ol className="list-decimal space-y-3 pb-6 pl-6 leading-relaxed text-slate-700 marker:font-semibold marker:text-teal-700">
              <li>I Have joined the trust to increase my subject knowledge and to acquire the qualities of a good citizen.</li>
              <li>I will keep my environment clean both in the trust and in the house and shall not waste trust materials such as food, paper water etc.</li>
              <li>I shall not involve in any bad activities that injures the feelings of my fellow beings.</li>
              <li>I treat girls of the trust as my own sisters and the boys as my own brothers.</li>
              <li>I will attend regularly without late and all the meetings and functions of the trust and will perform any job given by the trust chairman.</li>
              <li>I will not give false excuses for my absence and I do not take trust as a shelter place.</li>
              <li>I don't utilize more than half an hour for my rest and recreation purpose.</li>
              <li>I respect my parents and elders of my family and faculty members of the trust.</li>
              <li>I will inform my parents and trust chairman of my whereabouts in case I am not in both places.</li>
              <li>I shall be ever grateful for the services rendered by the trust to me and continue to participate in trust activities in future.</li>
            </ol>
          </details>
        </section>
      </section>

      {/* Shortcuts to Success Stories & Gallery */}
      <section className="py-16 lg:py-20 bg-slate-50 px-6 lg:px-8 border-t border-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-12 lg:mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-slate-900 mb-4">
              Transforming Lives & Nurturing Dreams
            </h2>
            <p className="text-sm lg:text-base text-slate-500 font-medium">
              Explore the real stories of resilience and browse through the memorable moments of the lives we touch.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            {/* Success Stories Card */}
            <div
              className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 lg:p-10 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                  Success Stories
                </h3>
                <p className="text-sm lg:text-base text-slate-600 leading-relaxed mb-6 text-justify">
                  Discover the journeys of PSS Trust students who pursued technical education and built careers with support from the Trust. Their experiences illustrate the importance of access to education, mentoring and career guidance.
                </p>

                {/* Example Showcase */}
                <div className="mt-4 mb-6 flex flex-col gap-3">
                  {/* Card 1: Akula Kalyani */}
                  <div className="bg-slate-50/80 hover:bg-indigo-50/25 border border-slate-100 hover:border-indigo-100/80 rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-center sm:items-start transition-all duration-300 shadow-sm hover:shadow-md relative overflow-hidden group">
                    {/* Profile Image */}
                    <div className="h-16 w-auto rounded-xl overflow-hidden border border-indigo-100/50 shadow-sm shrink-0 relative bg-white flex items-center justify-center group-hover:scale-105 group-hover:border-indigo-400/80 transition-all duration-300">
                      <img
                        src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c7b33b64-1168-4c6f-8d77-162c19d30813.png"
                        alt="Akula Kalyani, featured PSS Trust success story"
                        width={502}
                        height={682}
                        className="h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Content */}
                    <div className="space-y-1 pr-0 sm:pr-8 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h4 className="font-extrabold text-slate-900 text-sm tracking-tight group-hover:text-indigo-600 transition-colors duration-200">
                          Akula Kalyani
                        </h4>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 shrink-0">
                          20 LPA
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          Software Engineer 2 @ Xilinx
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Ala Sravanthi */}
                  <div className="bg-slate-50/80 hover:bg-indigo-50/25 border border-slate-100 hover:border-indigo-100/80 rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-center sm:items-start transition-all duration-300 shadow-sm hover:shadow-md relative overflow-hidden group">
                    {/* Profile Image */}
                    <div className="h-16 w-auto rounded-xl overflow-hidden border border-indigo-100/50 shadow-sm shrink-0 relative bg-white flex items-center justify-center group-hover:scale-105 group-hover:border-indigo-400/80 transition-all duration-300">
                      <img
                        src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/89b265d8-84a4-4bf9-ae69-7c148c262fb2.png"
                        alt="Ala Sravanthi, featured PSS Trust success story"
                        width={534}
                        height={732}
                        className="h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Content */}
                    <div className="space-y-1 pr-0 sm:pr-8 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h4 className="font-extrabold text-slate-900 text-sm tracking-tight group-hover:text-indigo-600 transition-colors duration-200">
                          Ala Sravanthi
                        </h4>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 shrink-0">
                          20 LPA
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          Software Engineer 2 @ Bank of America
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <Link
                  to="/success-stories"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/10 hover:shadow-lg hover:shadow-indigo-600/20 active:translate-y-0.5 transition-all"
                >
                  <span>View Student Success Stories</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Gallery Card */}
            <div
              className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 lg:p-10 flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                  Our Gallery
                </h3>
                <p className="text-sm lg:text-base text-slate-600 leading-relaxed mb-6 text-justify">
                  Explore PSS Trust photographs of educational seminars, classroom activities, community outreach, distribution camps and student achievements at our branches.
                </p>

                {/* Example Showcase */}
                <div className="mt-6 mb-8 grid grid-cols-3 gap-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/739400e4-e418-4e8a-9c42-cddfa08d7544.jpg"
                      alt="PSS Trust seminar moment"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/aff82b67-7639-4645-833e-b9d51e5441e6.jpg"
                      alt="PSS Trust student assembly"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/9015272e-26b9-46f8-ad31-b931f292a3d1.jpg"
                      alt="PSS Trust classroom activity"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/36fd1bc9-9df7-43ec-8686-90df6c5d31dc.jpg"
                      alt="PSS Trust distribution camp"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/93220445-fe4a-42c6-9cac-08abeb372b38.jpg"
                      alt="PSS Trust science lab"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <img
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/3e5bcc9c-59e6-44eb-9016-076f7cbfadfd.jpg"
                      alt="PSS Trust student achievement"
                      className="w-full h-full object-cover"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>
              <div>
                <Link
                  to="/gallery"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-md shadow-teal-600/10 hover:shadow-lg hover:shadow-teal-600/20 active:translate-y-0.5 transition-all"
                >
                  <span>View PSS Trust Gallery</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Government Recognitions & Certifications */}
      <section className="py-16 lg:py-20 bg-white px-6 lg:px-8 border-t border-slate-100">
        <div className="max-w-5xl mx-auto">
          <div className="bg-slate-50 rounded-3xl border border-slate-200 shadow-md p-8 lg:p-12 flex flex-col md:flex-row items-center gap-10 lg:gap-16">
            {/* Government Seal Image */}
            <div className="shrink-0 flex items-center justify-center">
              <img
                src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/eb9a1a85-8c7a-48f0-9ee7-2c7d96c7e74a.jpg"
                alt="Government Recognition Seal"
                className="object-contain hover:scale-105 transition-transform duration-300"
                style={{ width: '215px', height: '200px', padding: '0px', margin: '0px' }}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
              />
            </div>

            {/* Certifications and details */}
            <div className="flex-1 w-full">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#046A6A] tracking-tight mb-6 text-center md:text-left font-serif">
                Recognized and Certified by Government Authorities
              </h2>
              <ul className="space-y-4 text-sm sm:text-base lg:text-lg text-slate-700 font-semibold list-none pl-0 text-left">
                <li className="flex gap-4 items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                    <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span>FCRA Certificate</span>
                </li>
                <li className="flex gap-4 items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                    <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span>80G Certificate</span>
                </li>
                <li className="flex gap-4 items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                    <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span>12A Certificate</span>
                </li>
                <li className="flex gap-4 items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                    <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span>Ministry of Corporate Affairs (MCA) / CSR1</span>
                </li>
                <li className="flex gap-4 items-center">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 shrink-0">
                    <svg className="w-5 h-5 fill-emerald-600" viewBox="0 0 24 24">
                      <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
                    </svg>
                  </span>
                  <span>NGO Darpan / NITI Aayog Certificate</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Useful public information for students, parents and supporters. */}
      <section
        id="frequently-asked-questions"
        aria-labelledby="faq-heading"
        className="py-16 lg:py-20 bg-slate-50 px-6 lg:px-8 border-t border-slate-100"
      >
        <div className="max-w-5xl mx-auto">
          <h2 id="faq-heading" className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-slate-900 text-center mb-8 lg:mb-10">
            Frequently Asked Questions
          </h2>

          <div className="grid sm:grid-cols-2 gap-5 lg:gap-6">
            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <h3 className="font-bold text-lg text-slate-900 mb-2">Who does PSS Trust support?</h3>
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                PSS Trust supports underprivileged students, particularly students from Below Poverty Line (BPL) families. Its School + Shiksha Setu Program provides academic and career guidance for Class 9 and Class 10 students in government schools. For current eligibility requirements, contact the Trust.
              </p>
            </article>

            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <h3 className="font-bold text-lg text-slate-900 mb-2">What educational support is available?</h3>
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                Eligible students receive support with education, study materials, fees, meals, classes, mentoring and career pathways, including technical and vocational education. Read more about the Trust's educational work on the{' '}
                <Link to="/our-impact" className="font-semibold text-teal-700 hover:underline">Our Impact page</Link>.
              </p>
            </article>

            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <h3 className="font-bold text-lg text-slate-900 mb-2">How do students use the PSS Trust Student Portal?</h3>
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                Students can use the portal for{' '}
                <Link to="/signup" className="font-semibold text-teal-700 hover:underline">registration</Link>,{' '}
                <Link to="/daily-attendance" className="font-semibold text-teal-700 hover:underline">daily attendance</Link>,{' '}
                <Link to="/student-attendance" className="font-semibold text-teal-700 hover:underline">attendance reports</Link>,{' '}
                <Link to="/fee-application" className="font-semibold text-teal-700 hover:underline">fee applications</Link>{' '}
                and{' '}
                <Link to="/check-status" className="font-semibold text-teal-700 hover:underline">application status</Link>.
                {' '}Contact the Trust for registration and verification guidance.
              </p>
            </article>

            <article className="rounded-2xl bg-white border border-slate-200 p-6">
              <h3 className="font-bold text-lg text-slate-900 mb-2">Where is PSS Trust located?</h3>
              <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                The PSS Trust office is at #2530/79, Watertank, Mathrusree Nagar, Miyapur, Hyderabad, Telangana 500049, India.
              </p>
              <p className="mt-3 text-sm lg:text-base text-slate-600 leading-relaxed">
                Phone:{' '}
                <a href="tel:+919346206332" className="font-semibold text-teal-700 hover:underline">+91 93462 06332</a>
                <br />
                Email:{' '}
                <a href="mailto:info@psstrust.org" className="font-semibold text-teal-700 hover:underline">info@psstrust.org</a>
              </p>
              <Link to="/contact-us" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
                Contact PSS Trust
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
