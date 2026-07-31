import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, ArrowRight, ChevronLeft, ChevronRight, BookOpen, Image, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import LazyImage from '../components/LazyImage';

const About = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/aff82b67-7639-4645-833e-b9d51e5441e6.jpg";

const About_1 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/9015272e-26b9-46f8-ad31-b931f292a3d1.jpg";

const About_2 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/36fd1bc9-9df7-43ec-8686-90df6c5d31dc.jpg";

const About_3 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/93220445-fe4a-42c6-9cac-08abeb372b38.jpg";

const About_4 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/3e5bcc9c-59e6-44eb-9016-076f7cbfadfd.jpg";

const About_5 = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/739400e4-e418-4e8a-9c42-cddfa08d7544.jpg";

const stats = [
  { number: '1,100+', label: 'Children completed Secondary School', color: 'text-emerald-600' },
  { number: '800+', label: 'Diploma Engineers Educated & Employed', color: 'text-emerald-600' },
  { number: '180+', label: 'Graduate Engineers in Reputed Organizations', color: 'text-emerald-600' },
  { number: '85%', label: 'Are Girls – Educated & Employed', color: 'text-emerald-600' },
];

const supportServices = [
  "Education till the Graduation and Post Graduation",
  "One time meal, College fees, Exam fees, and Study materials",
  "Transportation Facility",
  "Provide Online and Offline Classes"
];

const aboutImages = [About, About_1, About_2, About_3, About_4, About_5];

export default function Home() {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % aboutImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + aboutImages.length) % aboutImages.length);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section id="home" className="relative pt-12 lg:pt-20 pb-20 lg:pb-32 px-6 lg:px-8 bg-slate-50 overflow-hidden" style={{ paddingTop: '30px', paddingLeft: '35px', paddingRight: '35px', paddingBottom: '45px' }}>
        <img
          src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/7173b553-2c48-4f0a-9338-6c5ee1e3814d/3bb4fa2b-b035-434f-b680-e519beab1a0c.png"
          alt="bg"
          className="w-full h-full object-cover"
        />
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[10px] lg:text-xs font-bold text-emerald-600 uppercase tracking-[0.3em] mb-4 lg:mb-6"
          >
            Empowering Students Since 2003
          </motion.p>
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-7xl font-serif font-bold text-slate-900 mb-6 lg:mb-8 leading-[1.2] lg:leading-[1.1]"
          >
            Every Student Deserves <br className="hidden lg:block" /> Quality Education
          </motion.h2>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-base lg:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed"
          >
            PSS (Potukuchi Somasundara Social Welfare & Charitable Trust) is an NGO dedicated to breaking financial barriers. mentorship, and the guidance they need to pursue higher education.
          </motion.p>
        </div>

        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-emerald-400 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-400 rounded-full blur-3xl"></div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="py-16 lg:py-24 px-6 lg:px-8 max-w-7xl mx-auto flex flex-col gap-12 lg:gap-16" style={{ paddingTop: '25px' }}>
        {/* What's New Program Card - Full Width */}
        <div id="whats-new-card" className="relative text-left w-full py-6 lg:py-8 px-0 sm:pl-[45px] sm:pr-[45px] mx-0">
          <h3 className="text-xl lg:text-3xl font-bold text-teal-800 tracking-tight mb-6 text-center">
            What's New – School + Shiksha Setu Program
          </h3>
          
          <ul className="space-y-4 text-sm lg:text-base text-slate-700 leading-relaxed list-none pl-0 text-justify">
            <li className="flex gap-2.5 items-start">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span>
                PSS Trust proudly marks <strong className="font-semibold text-slate-900">24 years of service</strong> in supporting underprivileged children through education and long-term career guidance. As a registered NGO (Reg. No: 95/2003), our work focuses on helping students—especially girls—complete their school education successfully and move toward higher studies or skill-based careers that lead to stable livelihoods.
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
            <h4 className="text-lg lg:text-2xl font-bold text-[#15803d] text-center italic tracking-tight font-sans">
              "Sant Eshwer Samman 2025 – Best Social Service Award"
            </h4>
            
            <div className="space-y-4 text-sm lg:text-base text-slate-700 leading-relaxed text-justify max-w-5xl mx-auto">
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
            </div>

            <div className="text-right pt-4 max-w-5xl mx-auto">
              <p className="font-bold text-slate-900 font-sans text-base lg:text-lg mb-0.5">– Potukuchi Srinivas</p>
              <p className="text-sm lg:text-base text-slate-500 font-medium italic">Chairman & Founder</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center px-0 sm:pl-[45px] sm:pr-[45px]">
          <div className="relative mt-8 lg:mt-0 group">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 relative aspect-[4/3]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentImageIndex}
                  src={aboutImages[currentImageIndex]}
                  alt={`PSS Trust Team ${currentImageIndex + 1}`}
                  initial={{ opacity: 0, x: 100 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                  className="absolute inset-0 w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </AnimatePresence>

              {/* Navigation Arrows */}
              <button 
                onClick={prevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-slate-900 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-white"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button 
                onClick={nextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/80 text-slate-900 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-white"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Indicators */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
                {aboutImages.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === currentImageIndex ? 'bg-emerald-600 w-4' : 'bg-white/50'
                    }`}
                    aria-label={`Go to image ${idx + 1}`}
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
                PSS Trust (NGO) <strong className="font-bold text-slate-900">“POTUKUCHI SOMASUNDARA SOCIAL WELFARE AND CHARITABLE TRUST , (Reg No: 95/2003)</strong> established in august 15, 2003. by Mr. Dr (H.C) P Srinivas on the name of his father P Somasundara Sastry( National award best Teacher awardee from AP)
              </p>
              <p>
                Children from many Below Poverty Line families, migrant workers and daily wagers who study in government schools face several challenges to continue their secondary school and college education. The growing economic and cultural gaps in the society do not allow them to rise above their conditions. Boys keep dropping off from schools and work on meagre wages and girls keep getting married at early ages. These conditions either continue or keep worsening for generations unless there is intervention by the Civil Societies.
              </p>
            </div>
          </div>
        </div>
      </section>




      {/* Student Prospects Section */}
      <section id="student" className="py-16 lg:py-24 px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-slate-900 mb-8 lg:mb-12">Student Prospects at the Trust</h2>
        
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 lg:p-12">
          <div className="grid lg:flex lg:flex-row gap-10 lg:gap-0">
            <div className="lg:w-[721.2px] lg:mr-[-130px]">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mb-6 lg:mb-8 text-center lg:text-left">
                8 Year Career Path for Technical Education
              </h3>
              <div className="flex flex-col sm:flex-row gap-6 lg:gap-8 items-center lg:items-start">
                <div className="w-full sm:w-1/2 bg-slate-50 rounded-xl p-3 lg:p-4 border border-slate-200 overflow-hidden min-h-[220px] flex items-center justify-center">
                  <LazyImage src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/3e32886a-6972-4c5d-a1e0-b718434e1850.png" alt="Career Path Diagram" className="w-full rounded-lg shadow-sm" />
                </div>
                <div className="w-full sm:w-1/2">
                  <ul className="space-y-3 lg:space-y-4 text-sm lg:text-base text-slate-700 font-medium lg:text-left">
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">9th Class</span> – Enrollment with Trust– Focus on Basics</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">10th Class</span> – Board exams and Polytechnic Entrance.</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span>Some students will also be selected for Vocational courses after the 10 class. These kids secure jobs after the completion of courses</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Diploma</span> – 3 years</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Placement</span></span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Engineering</span> – 3 years</span>
                    </li>
                    <li className="flex items-start gap-2 lg:gap-3">
                      <div className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full bg-slate-900 mt-2 shrink-0"></div>
                      <span><span className="font-bold">Placement</span></span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="lg:w-[370.2px] lg:pl-0 lg:ml-[151px]">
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
                    * All services are provided free of cost to eligible students from BPL families.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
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
                  Discover how our comprehensive support has empowered children from daily wager and BPL families to triumph over adversity. Read inspiring accounts of students who pursued technical educations, secured prestigious placements, and lifted their families into a dignified life of self-reliance.
                </p>

                {/* Example Showcase */}
                <div className="mt-4 mb-6 flex flex-col gap-3">
                  {/* Card 1: Akula Kalyani */}
                  <div className="bg-slate-50/80 hover:bg-indigo-50/25 border border-slate-100 hover:border-indigo-100/80 rounded-xl p-3.5 flex flex-col sm:flex-row gap-3 items-center sm:items-start transition-all duration-300 shadow-sm hover:shadow-md relative overflow-hidden group">
                    {/* Profile Image */}
                    <div className="h-16 w-auto rounded-xl overflow-hidden border border-indigo-100/50 shadow-sm shrink-0 relative bg-white flex items-center justify-center group-hover:scale-105 group-hover:border-indigo-400/80 transition-all duration-300">
                      <img 
                        src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c7b33b64-1168-4c6f-8d77-162c19d30813.png" 
                        alt="Akula Kalyani" 
                        className="h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-110"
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
                        alt="Ala Sravanthi" 
                        className="h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-110"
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
                  <span>View More Stories</span>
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
                  Walk through the captured moments of our educational seminars, community outreach events, classroom achievements, and distribution camps. View a vibrant visual chronicle of our activities, the smiles we nurture, and the active support system at our branches.
                </p>

                {/* Example Showcase */}
                <div className="mt-6 mb-8 grid grid-cols-3 gap-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/739400e4-e418-4e8a-9c42-cddfa08d7544.jpg" 
                      alt="Seminar Moment" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/aff82b67-7639-4645-833e-b9d51e5441e6.jpg" 
                      alt="Student Assembly" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/9015272e-26b9-46f8-ad31-b931f292a3d1.jpg" 
                      alt="Classroom Activity" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/36fd1bc9-9df7-43ec-8686-90df6c5d31dc.jpg" 
                      alt="Distribution Camp" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/93220445-fe4a-42c6-9cac-08abeb372b38.jpg" 
                      alt="Science Lab" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-100 shadow-sm bg-slate-50">
                    <LazyImage 
                      src="https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/3e5bcc9c-59e6-44eb-9016-076f7cbfadfd.jpg" 
                      alt="Student Achievement" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                </div>
              </div>
              <div>
                <Link 
                  to="/gallery" 
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-md shadow-teal-600/10 hover:shadow-lg hover:shadow-teal-600/20 active:translate-y-0.5 transition-all"
                >
                  <span>View More Gallery</span>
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
              />
            </div>
            
            {/* Certifications and details */}
            <div className="flex-1 w-full">
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#046A6A] tracking-tight mb-6 text-center md:text-left font-serif">
                Recognized and Certified by Government Authorities
              </h3>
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
                  <span>Darpan / Nithi Aayog Certificate</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
