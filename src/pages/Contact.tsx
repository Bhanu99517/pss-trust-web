import React, { useState } from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

// Preserve the original Google Maps embed and location link.
// No Google Maps API key, paid map SDK or additional backend is needed.
const MAP_EMBED_URL = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3805.0!2d78.3624744!3d17.495435!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb921461526cbd%3A0x4cb154861ed67af4!2sPSS+TRUST+MIYAPUR!5e0!3m2!1sen!2sin!4v1620000000000!5m2!1sen!2sin";
const MAP_LINK = "https://maps.google.com/?cid=5526291152780032756";

const phoneNumbers = [
  { number: '+91-9246106332', href: 'tel:+919246106332' },
  { number: '+91-9346206332', href: 'tel:+919346206332' },
];

const emailAddresses = [
  'chairman@psstrust.org',
  'info@psstrust.org',
  'potukuchitrust@gmail.com',
];

const studentLinks = [
  { label: 'Student registration', path: '/signup' },
  { label: 'Daily attendance', path: '/daily-attendance' },
  { label: 'Student attendance reports', path: '/student-attendance' },
  { label: 'Fee application', path: '/fee-application' },
  { label: 'Check application status', path: '/check-status' },
];

const contactLinkClass =
  'inline-block text-slate-700 font-medium break-words hover:text-teal-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700';

// Route titles, canonical links, descriptions and ContactPage JSON-LD
// are managed by App.tsx and the build-time Vite SEO plugin.
export default function Contact() {
  const [showMap, setShowMap] = useState(false);

  return (
    <article className="py-12 sm:py-16 lg:py-24 bg-white px-5 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <header className="mb-10 lg:mb-14">
        <h1
          id="contact-heading"
          className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 mb-4 tracking-tight"
        >
          Contact PSS Trust
        </h1>

        <p className="max-w-4xl text-base lg:text-lg text-slate-600 leading-relaxed">
          Contact Potukuchi Somasundara Social Welfare &amp; Charitable Trust
          (PSS Trust) in Miyapur, Hyderabad, Telangana, for enquiries about
          student welfare, educational assistance, mentoring, volunteering
          and ways to support the trust’s work.
        </p>
      </header>

      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
        {/* Contact information is immediately visible and usable without a map. */}
        <section aria-labelledby="contact-details-heading" className="min-w-0">
          <h2
            id="contact-details-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 mb-7 lg:mb-10"
          >
            PSS Trust Contact Details
          </h2>

          <div className="space-y-8 lg:space-y-10">
            <div className="flex gap-4 lg:gap-5 items-start">
              <div
                aria-hidden="true"
                className="w-11 h-11 lg:w-12 lg:h-12 bg-slate-100 rounded-xl flex items-center justify-center shrink-0"
              >
                <Phone className="w-5 h-5 lg:w-6 lg:h-6 text-slate-900" />
              </div>

              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-slate-900 mb-3">
                  Phone
                </h3>
                <ul className="space-y-2 text-base lg:text-lg list-none p-0">
                  {phoneNumbers.map((phone) => (
                    <li key={phone.href}>
                      <a href={phone.href} className={contactLinkClass}>
                        {phone.number}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-4 lg:gap-5 items-start">
              <div
                aria-hidden="true"
                className="w-11 h-11 lg:w-12 lg:h-12 bg-slate-100 rounded-xl flex items-center justify-center shrink-0"
              >
                <Mail className="w-5 h-5 lg:w-6 lg:h-6 text-slate-900" />
              </div>

              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-slate-900 mb-3">
                  Email
                </h3>
                <ul className="space-y-2 text-base lg:text-lg list-none p-0">
                  {emailAddresses.map((email) => (
                    <li key={email}>
                      <a
                        href={'mailto:' + email}
                        className={contactLinkClass + ' [overflow-wrap:anywhere]'}
                      >
                        {email}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex gap-4 lg:gap-5 items-start">
              <div
                aria-hidden="true"
                className="w-11 h-11 lg:w-12 lg:h-12 bg-slate-100 rounded-xl flex items-center justify-center shrink-0"
              >
                <MapPin className="w-5 h-5 lg:w-6 lg:h-6 text-slate-900" />
              </div>

              <div className="min-w-0">
                <h3 className="text-lg lg:text-xl font-bold text-slate-900 mb-3">
                  Office Address
                </h3>
                <address className="not-italic space-y-1 text-base lg:text-lg text-slate-600 leading-relaxed">
                  <p className="font-bold text-slate-900">
                    PSS Trust
                  </p>
                  <p>#2530/79, Watertank, Mathrusree Nagar,</p>
                  <p>Miyapur, Hyderabad, Telangana 500049, India</p>
                </address>
                <p className="mt-3 text-sm text-slate-500 leading-relaxed">
                  Please contact the trust to confirm availability before visiting the office.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Directions are available without loading third-party map resources.
            The interactive embed loads only when the visitor requests it. */}
        <section aria-labelledby="directions-heading" className="min-w-0">
          <h2
            id="directions-heading"
            className="text-2xl sm:text-3xl font-bold text-slate-900 mb-5"
          >
            Find PSS Trust in Miyapur
          </h2>

          <div className="rounded-2xl sm:rounded-3xl bg-slate-100 border border-slate-200 shadow-sm overflow-hidden">
            <div id="pss-interactive-map" className="relative w-full min-h-[280px] sm:min-h-[300px] aspect-[4/3] sm:aspect-video">
              {showMap ? (
                <iframe
                  src={MAP_EMBED_URL}
                  title="Google Maps location of PSS Trust in Miyapur, Hyderabad, Telangana"
                  className="absolute inset-0 w-full h-full border-0"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-5 sm:p-6 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-4">
                    <MapPin aria-hidden="true" className="w-7 h-7 text-teal-700" />
                  </div>

                  <p className="text-lg sm:text-xl font-bold text-slate-900">
                    PSS Trust Office
                  </p>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-xs">
                    Miyapur, Hyderabad, Telangana 500049
                  </p>

                  <p className="mt-4 text-sm text-slate-500 max-w-xs leading-relaxed">
                    Load the interactive map below to view the location, or open Google Maps for directions.
                  </p>
                </div>
              )}
            </div>

            {/* The direct directions link remains available even if the iframe is blocked. */}
            <div className="bg-white px-5 py-4 border-t border-slate-200 flex flex-wrap gap-3 items-center justify-between">
              <a
                href={MAP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-teal-700 hover:text-teal-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                Open in Google Maps
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                aria-controls="pss-interactive-map"
                aria-expanded={showMap}
                onClick={() => setShowMap((visible) => !visible)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {showMap ? 'Hide map' : 'Load interactive map'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Useful public links prevent unnecessary support enquiries. */}
      <section
        aria-labelledby="student-help-heading"
        className="mt-14 lg:mt-20 border-t border-slate-200 pt-10 lg:pt-12"
      >
        <h2
          id="student-help-heading"
          className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3"
        >
          Student Portal and Educational Support
        </h2>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl mb-6">
          For registration, attendance and fee application enquiries, use the
          relevant student portal service. Explore the trust’s educational
          programs to learn more about student welfare support.
        </p>

        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 list-none p-0">
          {studentLinks.map((item) => (
            <li key={item.path}>
              <Link
                to={item.path}
                className="flex items-center justify-between gap-3 h-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 p-4 text-sm sm:text-base font-semibold text-slate-800 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
              >
                {item.label}
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}

          <li>
            <Link
              to="/our-impact"
              className="flex items-center justify-between gap-3 h-full rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 p-4 text-sm sm:text-base font-semibold text-slate-800 hover:text-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700"
            >
              Educational programs and support
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        </ul>

        <p className="mt-6 text-sm text-slate-600 leading-relaxed">
          Learn more about the organization’s history and mission on the{' '}
          <Link to="/about-us" className="font-semibold text-teal-700 hover:underline">
            About PSS Trust
          </Link>{' '}
          page.
        </p>
      </section>
    </article>
  );
}
