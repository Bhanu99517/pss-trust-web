import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

// Keep the existing public photographs. No new image services are required.
const FOUNDER_PHOTO =
  'https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/09572fd3-89d2-44ec-a9ad-be7ef63729bf.jpg';

const AWARDS_PHOTO =
  'https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/b08fec56-fa7e-4dc4-bab2-4f50a7e48914.jpg';

const HISTORY_PHOTO =
  'https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c4e408a4-8713-4e73-a299-6f38a36cdbce.jpg';

const teams = [
  {
    acronym: 'SPT',
    name: 'Special Purpose Team',
    description:
      'Experienced professionals from IT, education, government and psychology help identify the needs of the trust, support outreach and expansion plans, and assist with funds and grant management.',
  },
  {
    acronym: 'GAT',
    name: 'General Administration Team',
    description:
      'Primarily made up of trust alumni and employees, this team coordinates general administration, branch operations, finance, projects and day-to-day training activities.',
  },
  {
    acronym: 'RAT',
    name: 'Regular Assistance Team',
    description:
      'Trust alumni provide mentoring and counselling and help maintain regular connections between students, schools, colleges and parents.',
  },
  {
    acronym: 'PET',
    name: 'PSS Trust Education Team',
    description:
      'Volunteers and employees support the trust’s academic programs, including foundational learning, general education, special education and regular institutional education.',
  },
  {
    acronym: 'PIT',
    name: 'PSS Trust IT Team',
    description:
      'The IT team supports the technology, communication and marketing requirements of the trust.',
  },
];

const awards = [
  {
    year: '2025',
    description: 'Sant Eshwer Samman – Best Social Service Award.',
  },
  {
    year: '2018',
    description:
      'Mana Nagaram program memento presented by K. Tarakarama Rao (KTR) at a program conducted by the Government of Telangana.',
  },
  {
    year: '2017',
    description: 'Doctorate awarded to P. Srinivas by Indian Virtual University, Bangalore.',
  },
  {
    description: 'Sravan Kumar Award presented by Sri Roshaiah, Governor of Tamil Nadu.',
  },
  {
    description: 'Best Service Award by the Cyberabad Police Commissionerate.',
  },
  {
    description: 'Barathiyam Award presented by Sri J. D. Laxmi Narayana.',
  },
  {
    description: 'Best Social Service Award presented by R. R. District Collector Sri Prem Chandra Reddy.',
  },
  {
    description: 'Woman & Girl Child Welfare Award presented by Smt. Sunitha Laxma Reddy.',
  },
  {
    description: 'NTR Charitable Trust Award presented by N. Chandra Babu Naidu.',
  },
];

const headingClass =
  'text-3xl sm:text-4xl lg:text-5xl font-bold text-[#046A6A] font-serif tracking-tight';

const bodyClass =
  'text-slate-600 text-sm sm:text-base lg:text-lg leading-relaxed';

const textLinkClass =
  'inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-teal-700 hover:text-teal-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700';

// Route metadata, canonical URLs and page-level JSON-LD are managed by App.tsx
// and the Vite build-time SEO plugin. Do not duplicate those tags here.
export default function About() {
  return (
    <article className="bg-white py-12 sm:py-16 px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Organization identity and quick facts */}
      <header className="mb-12 sm:mb-16">
        <h1 className={headingClass + ' mb-6'}>
          About PSS Trust
        </h1>

        <p className={bodyClass + ' max-w-5xl'}>
          <strong className="font-semibold text-slate-800">
            Potukuchi Somasundara Social Welfare &amp; Charitable Trust (PSS Trust)
          </strong>{' '}
          is a registered non-profit organization based in Miyapur, Hyderabad,
          Telangana, India. Established in 2003, PSS Trust supports underprivileged
          children and young people through education, academic assistance,
          mentoring, skills development and career guidance.
        </p>

        <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-5 py-4">
            <dt className="text-sm font-medium text-slate-500">Established</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              <time dateTime="2003-08-15">15 August 2003</time>
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-5 py-4">
            <dt className="text-sm font-medium text-slate-500">
              Trust registration number
            </dt>
            <dd className="mt-1 font-semibold text-slate-900">95/2003</dd>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 px-5 py-4">
            <dt className="text-sm font-medium text-slate-500">
              Office location
            </dt>
            <dd className="mt-1 font-semibold text-slate-900">
              Miyapur, Hyderabad, Telangana
            </dd>
          </div>
        </dl>
      </header>

      {/* Vision and Mission */}
      <section aria-labelledby="vision-heading" className="mb-12 sm:mb-16">
        <h2 id="vision-heading" className={headingClass + ' mb-6'}>
          Vision and Mission
        </h2>

        <div className={bodyClass + ' space-y-4 max-w-5xl'}>
          <p>
            Our vision is to empower young people with the skills, knowledge and
            qualifications needed for decent employment and an independent future.
          </p>

          <p>
            Our mission is to help children from Below Poverty Line (BPL)
            families access quality education and employment opportunities.
            Through education, mentoring and long-term support, the trust aims to
            help families overcome financial barriers, reduce dependence on
            government subsidies and build dignified, economically independent lives.
          </p>
        </div>
      </section>

      {/* About the organization and its founder */}
      <section aria-labelledby="leadership-heading" className="mt-12 sm:mt-16">
        <h2 id="leadership-heading" className={headingClass + ' mb-8'}>
          Our Work and Leadership
        </h2>

        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="md:col-span-7 space-y-6 min-w-0">
            <ul className={bodyClass + ' space-y-5 list-none pl-0'}>
              <li className="flex gap-3 items-start">
                <span aria-hidden="true" className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  PSS Trust works to empower children from economically disadvantaged
                  families through education and long-term student welfare support.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <span aria-hidden="true" className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  Its educational welfare efforts include academic guidance, food,
                  healthcare support and the skills students need to become
                  responsible and independent citizens.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <span aria-hidden="true" className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  The trust has been working since 2003 under the leadership of its
                  founder, chairman and trustee,{' '}
                  <strong className="font-semibold text-slate-800">
                    Dr. (H.C.) P. Srinivas
                  </strong>
                  .
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/our-impact" className={textLinkClass}>
                Explore our educational impact
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link to="/success-stories" className={textLinkClass}>
                Read student success stories
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <figure className="md:col-span-5 w-full max-w-md mx-auto">
            <div className="bg-white p-2 rounded shadow-xl border border-slate-200">
              <img
                src={FOUNDER_PHOTO}
                alt="Dr. (H.C.) P. Srinivas, Founder, Chairman and Trustee of PSS Trust"
                className="w-full h-auto object-cover rounded"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
            <figcaption className="mt-4 text-center font-semibold text-slate-800 text-sm sm:text-base lg:text-lg">
              Dr. (H.C.) P. Srinivas
              <span className="block mt-1 text-sm font-normal text-slate-500">
                Founder, Chairman and Trustee
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* PSS Teams */}
      <section
        aria-labelledby="teams-heading"
        className="mt-16 sm:mt-24 border-t border-slate-100 pt-16"
      >
        <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-14">
          <h2
            id="teams-heading"
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0a183d] mb-6 font-sans"
          >
            PSS Trust Teams
          </h2>
          <p className={bodyClass}>
            PSS Trust works through a collaborative team of volunteers,
            permanent staff and alumni. The full-time founder-director oversees
            the trust’s activities and is assisted by active advisory members
            and teams responsible for its different programs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-8 lg:gap-10 items-start">
          {teams.map((team) => (
            <div key={team.acronym} className="min-w-0">
              <h3 className="text-2xl sm:text-3xl font-semibold text-[#046A6A] mb-2 tracking-tight">
                {team.acronym}
                <span className="block text-sm sm:text-base font-semibold text-slate-800 mt-2">
                  {team.name}
                </span>
              </h3>
              <p className="text-sm sm:text-base xl:text-sm text-slate-600 leading-relaxed">
                {team.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Awards & Recognition */}
      <section
        aria-labelledby="awards-heading"
        className="mt-16 sm:mt-24 border-t border-slate-100 pt-16"
      >
        <h2 id="awards-heading" className={headingClass + ' mb-8 lg:mb-12'}>
          Awards and Recognition
        </h2>

        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="md:col-span-6">
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
              The trust and its leadership have received recognition for their social
              welfare and educational work, including the following awards.
            </p>

            <ul className="space-y-3 text-slate-600 text-sm sm:text-base leading-relaxed list-none pl-0">
              {awards.map((award) => (
                <li key={award.description} className="flex gap-3 items-start">
                  <span aria-hidden="true" className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                  <span>
                    {award.year && (
                      <>
                        <time dateTime={award.year} className="font-semibold text-slate-800">
                          {award.year}
                        </time>
                        {' – '}
                      </>
                    )}
                    {award.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <figure className="md:col-span-6 w-full max-w-lg mx-auto">
            <div className="bg-white p-2 rounded shadow-xl border border-slate-200">
              <img
                src={AWARDS_PHOTO}
                alt="PSS Trust awards and recognition ceremony"
                className="w-full h-auto object-cover rounded"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
            <figcaption className="mt-3 text-center text-sm text-slate-500">
              Awards and recognition for the trust’s social service work.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* History in brief */}
      <section
        aria-labelledby="history-heading"
        className="mt-16 sm:mt-24 border-t border-slate-100 pt-16"
      >
        <h2
          id="history-heading"
          className={headingClass + ' mb-3 text-center'}
        >
          History of PSS Trust
        </h2>

        <p className="text-[#046A6A] text-sm sm:text-base lg:text-lg font-bold text-center mb-8 lg:mb-12 max-w-4xl mx-auto uppercase tracking-wide">
          Potukuchi Somasundara Social Welfare and Charitable Trust (Reg. No. 95/2003)
        </p>

        <div className="text-slate-600 text-sm sm:text-base leading-relaxed flow-root">
          <figure className="md:float-right md:ml-8 w-full md:w-[40%] max-w-md mx-auto mb-6">
            <div className="bg-white p-2 rounded shadow-xl border border-slate-200">
              <img
                src={HISTORY_PHOTO}
                alt="Sri Potukuchi Somasundara Sastry receiving a National Award for Teachers in New Delhi in 1990"
                className="w-full h-auto object-cover rounded"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </div>
            <figcaption className="mt-3 text-center text-sm text-slate-500 leading-relaxed">
              National Awards for Teachers, New Delhi, 1990 — Sri Potukuchi
              Somasundara Sastry receiving the award from the President of India.
            </figcaption>
          </figure>

          <div className="space-y-6">
            <p>
              PSS Trust was established on{' '}
              <time dateTime="2003-08-15" className="font-semibold text-slate-800">
                15 August 2003
              </time>{' '}
              in memory of{' '}
              <strong className="font-semibold text-slate-800">
                Sri Potukuchi Somasundara Sastry
              </strong>
              , an award-winning teacher and recipient of the State Level Best
              Teacher Award. He was the father of the trust’s chairman,
              Dr. (H.C.) P. Srinivas.
            </p>

            <p>
              Children from BPL families, migrant-worker households and families
              of daily wage earners often face significant financial and social
              challenges in continuing their secondary school and college
              education. Economic hardship can lead to school dropout, low-paid
              employment and early marriage. Without continued educational support,
              these disadvantages can persist across generations.
            </p>

            <p>
              Since 2003, PSS Trust has worked to address these barriers through
              intervention programs that support education, career development
              and access to suitable employment opportunities.
            </p>

            <h3 className="text-xl sm:text-2xl font-bold text-[#046A6A]">
              From school education to higher studies and employment
            </h3>

            <p>
              The trust’s study centres provide a place for students to learn,
              clarify questions with teachers, receive a meal and continue their
              studies after school. Transportation support for girls helps
              families address concerns about safe travel.
            </p>

            <p>
              Through its educational pathway, students can join the trust in
              Class 9 and receive reinforcement of foundational skills before
              preparing for the Class 10 board examinations and polytechnic
              entrance examinations. Students who qualify can continue into
              diploma courses in different colleges.
            </p>

            <p>
              During their diploma studies, students can continue self-study and
              peer learning at the trust’s study centres. Senior students, alumni,
              volunteers and teachers help them understand their subjects and
              progress academically.
            </p>

            <p>
              After completing diploma courses, students may pursue employment
              opportunities or appear for the Engineering Common Entrance Test
              (ECET) to continue their higher education. The trust assists
              eligible students with academic and related needs through engineering
              studies. Industry professionals and volunteers provide career
              mentoring and placement preparation, helping graduates pursue
              opportunities in corporate organizations.
            </p>

            <p>
              Higher education can be challenging due to financial constraints,
              skill gaps and family circumstances. PSS Trust works closely with
              students and their parents, offering counselling and regular
              mentoring throughout these years to support their transition toward
              independent lives.
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/our-impact" className={textLinkClass}>
                Learn about student support services
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link to="/gallery" className={textLinkClass}>
                View the trust’s activities
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Public contact information and next steps */}
      <section
        aria-labelledby="contact-heading"
        className="mt-16 sm:mt-24 border-t border-slate-100 pt-12"
      >
        <h2 id="contact-heading" className={headingClass + ' mb-6'}>
          Get in Touch with PSS Trust
        </h2>

        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 sm:p-8 grid lg:grid-cols-2 gap-6 lg:gap-10 items-start">
          <div>
            <p className={bodyClass}>
              Contact the trust to learn more about its educational programs,
              student eligibility, volunteering and opportunities to support its work.
            </p>
            <address className="mt-5 not-italic text-sm sm:text-base text-slate-700 leading-relaxed">
              <strong className="text-slate-900">PSS Trust office</strong>
              <br />
              #2530/79, Watertank, Mathrusree Nagar,
              <br />
              Miyapur, Hyderabad, Telangana 500049, India
            </address>
          </div>
          <div className="space-y-3 text-sm sm:text-base text-slate-700">
            <p>
              <span className="font-semibold text-slate-900">Phone: </span>
              <a href="tel:+919346206332" className="text-teal-700 hover:underline">
                +91 93462 06332
              </a>
            </p>
            <p>
              <span className="font-semibold text-slate-900">Email: </span>
              <a href="mailto:info@psstrust.org" className="text-teal-700 hover:underline break-all">
                info@psstrust.org
              </a>
            </p>
            <Link
              to="/contact-us"
              className="mt-3 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Contact PSS Trust
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </article>
  );
}
