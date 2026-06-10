import React from 'react';

const FOUNDER_PHOTO = "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/09572fd3-89d2-44ec-a9ad-be7ef63729bf.jpg";

export default function About() {
  return (
    <div className="bg-white py-12 sm:py-16 px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Vision Section */}
      <div className="mb-12">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#046A6A] mb-6 font-serif">Vision</h2>
        <div className="space-y-4 text-slate-600 text-sm sm:text-base lg:text-lg leading-relaxed text-justify">
          <p>
            To empower youth with skills, knowledge and qualifications required for decent employment.
          </p>
          <p>
            The vision and the Mission of the PSS Trust is to transform the BPL families who remain as beneficiaries of the Government subsidies to dignified tax paying civilians through education and employment
          </p>
        </div>
      </div>

      {/* About Us Section */}
      <div className="mt-12 sm:mt-16">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#046A6A] mb-8 font-serif">About Us</h2>
        
        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Bullet Points & Caption */}
          <div 
            className="md:col-span-7 flex flex-col justify-between space-y-8"
            style={{ height: '298.675px' }}
          >
            <ul className="space-y-6 text-slate-600 text-sm sm:text-base lg:text-lg text-left list-none pl-0">
              <li className="flex gap-3 items-start">
                <span className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  <strong className="font-bold text-slate-800">PSS Trust</strong> is a non-profit organization that aims the empowerment of children below poverty line.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <span className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  This includes imparting quality education, food, healthcare, and skills necessary to transform them into responsible citizens.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <span className="text-emerald-600 text-xl font-bold shrink-0">•</span>
                <span>
                  The trust has been running for the last 17+ years under the leadership of the Founder, Chairman Dr. (H.C) P. Srinivas.
                </span>
              </li>
            </ul>

            <div className="text-center md:text-right">
              <p className="font-bold text-slate-900 text-base sm:text-lg lg:text-xl font-sans inline-block">
                Founder, Chairman and Trustee Dr.(H.C) Srinivas,
              </p>
            </div>
          </div>

          {/* Right Column: Founder's Photo */}
          <div className="md:col-span-5 flex justify-center">
            <div className="relative group max-w-md w-full">
              <div 
                className="bg-white p-2 rounded shadow-2xl border border-slate-200"
                style={{ marginTop: '-70px' }}
              >
                <img 
                  src={FOUNDER_PHOTO} 
                  alt="Founder, Chairman and Trustee Dr.(H.C) Srinivas" 
                  className="w-full h-auto object-cover rounded"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PSS Teams Section */}
      <div className="mt-16 sm:mt-24 border-t border-slate-100 pt-16">
        <div className="text-center max-w-4xl mx-auto mb-12 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0a183d] mb-6 font-sans">
            PSS Teams
          </h2>
          <p className="text-slate-500 text-sm sm:text-base lg:text-lg italic leading-relaxed text-center px-4">
            PSS Trust believes and fulfills its dream through collaborative team consisting of volunteers and permanent staff , all performing specific roles. Trust has dedicated full time Founder Director who has the overall responsibility of the Trust and he is assisted by active advisory members
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-8 items-start">
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h3 className="text-3xl lg:text-4xl font-semibold text-[#046A6A] mb-4 tracking-tight">
              SPT
            </h3>
            <p className="text-sm sm:text-base lg:text-xs xl:text-sm text-slate-600 leading-relaxed max-w-2xl text-justify">
              Special Purpose Team comprised of experienced professionals from IT, Education, Government and Psychology. Its objective is to understand, elicit and facilitate overall requirements of the Trust, its outreach programs and expansion plans. Helps the trust in funds and grant management.
            </p>
          </div>

          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h3 className="text-3xl lg:text-4xl font-semibold text-[#046A6A] mb-4 tracking-tight">
              GAT
            </h3>
            <p className="text-sm sm:text-base lg:text-xs xl:text-sm text-slate-600 leading-relaxed max-w-2xl text-justify">
              General Administration Team comprises majorly the members from Trust Alumni and employees. This team is responsible for general administrations, branch operations, finance and all other coordination purposes. GAT team is responsible for the day to day operation of projects, trainings.
            </p>
          </div>

          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h3 className="text-3xl lg:text-4xl font-semibold text-[#046A6A] mb-4 tracking-tight">
              RAT
            </h3>
            <p className="text-sm sm:text-base lg:text-xs xl:text-sm text-slate-600 leading-relaxed max-w-2xl text-justify">
              Regular Assistance Team comprises members of Trust Alumni and responsible for mentoring, counselling and supports student regular school, college connect and parent connect initiatives.
            </p>
          </div>

          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h3 className="text-3xl lg:text-4xl font-semibold text-[#046A6A] mb-4 tracking-tight">
              PET
            </h3>
            <p className="text-sm sm:text-base lg:text-xs xl:text-sm text-slate-600 leading-relaxed max-w-2xl text-justify">
              PSS Trust Education Team has volunteers and employees who are responsible for academic programs of the trust. General education, Foundation, special education, regular institutional education.
            </p>
          </div>

          <div className="flex flex-col items-center lg:items-start text-center lg:text-left">
            <h3 className="text-3xl lg:text-4xl font-semibold text-[#046A6A] mb-4 tracking-tight">
              PIT
            </h3>
            <p className="text-sm sm:text-base lg:text-xs xl:text-sm text-slate-600 leading-relaxed max-w-2xl text-justify">
              PSS Trust IT team responsible for marketing, and other IT requirements of the Trust.
            </p>
          </div>
        </div>
      </div>

      {/* Awards & Recognition Section */}
      <div className="mt-16 sm:mt-24 border-t border-slate-100 pt-16">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#046A6A] mb-8 lg:mb-12 font-serif text-left">
          Awards and Recognition
        </h2>

        <div className="grid md:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Awards bullet list */}
          <div className="md:col-span-6">
            <ul className="text-slate-600 text-xs sm:text-sm leading-relaxed text-left list-none pl-0">
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  <strong className="font-semibold text-slate-800">2018</strong> – Mana nagaram program memento presented by K. Tarakarama Rao(KTR) conducted by Govt. of Telangana.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  <strong className="font-semibold text-slate-800">2017</strong> – Doctorate to P.Srinivas by Indian Virtual University, Bangalore.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  Sravan Kumar Award Presented by Sri Roshaiah, Governor of Tamilnadu.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  Best Service Award by Cyberabad Police Commissionerat.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  Barathiyam Award presented by Sri J.D.Laxmi narayana.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  Best social service award by R.R.Dist collector Sri. Prem Chandra reddy.
                </span>
              </li>
              <li className="flex gap-3 items-start mb-[5px]">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  Woman & girl child welfare award by Smt. Sunitha Laxma Reddy.
                </span>
              </li>
              <li className="flex gap-3 items-start">
                <span className="text-[#046A6A] text-xl font-bold shrink-0">•</span>
                <span>
                  NTR Charitable trust award by N.Chandra Babu Naidu.
                </span>
              </li>
            </ul>
          </div>

          {/* Right Column: Awards Photo */}
          <div className="md:col-span-6 flex justify-center">
            <div className="relative w-full max-w-lg">
              <div className="bg-white p-2 rounded shadow-2xl border border-slate-200">
                <img 
                  src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/b08fec56-fa7e-4dc4-bab2-4f50a7e48914.jpg" 
                  alt="PSS Trust Awards and Recognition Ceremony" 
                  className="w-full h-auto object-cover rounded"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* History in brief Section */}
      <div className="mt-16 sm:mt-24 border-t border-slate-100 pt-16">
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#046A6A] mb-3 font-serif text-center">
          History in brief
        </h2>
        
        <p className="text-[#046A6A] text-sm sm:text-base lg:text-lg font-bold text-center mb-8 lg:mb-12 max-w-4xl mx-auto uppercase tracking-wide">
          POTUKUCHI SOMASUNDARA SOCIAL WELFARE AND CHARITABLE TRUST (Reg No: 95/2003)
        </p>

        <div className="text-justify text-slate-600 text-sm sm:text-base leading-relaxed">
          {/* Floating Image Photo on the Right */}
          <div className="md:float-right md:ml-8 md:mb-6 w-full md:w-[40%] flex justify-center mb-6 md:mb-2">
            <div className="relative w-full max-w-md">
              <div className="bg-white p-2 rounded shadow-2xl border border-slate-200">
                <img 
                  src="https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c4e408a4-8713-4e73-a299-6f38a36cdbce.jpg" 
                  alt="National Awards For Teachers 1990 New Delhi - Sri Potukuchi Somasundara Sastry receiving the award from President of India" 
                  className="w-full h-auto object-cover rounded"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>

          {/* Flowing History Paragraphs */}
          <div className="space-y-6">
            <p>
              The Trust was established on <strong className="font-semibold text-slate-800">15th August 2003</strong> in the memory of <strong className="font-semibold text-slate-800">Sri Potukuchi Somasundara Satry</strong> who is the recipient of the <strong className="font-semibold text-slate-800">State Level Best Teacher Award</strong>. The father of the Chairman, <strong className="font-semibold text-slate-800">Sri Potukuchi Sreenivas</strong>.
            </p>
            <p>
              Children from many BPL families, migrant workers and daily wagers who study in government schools face several challenges to continue their secondary school and college education. The growing economic and cultural gaps in the society do not allow them to rise above their conditions. Boys keep dropping off from schools and work on meagre wages and girls keep getting married at early ages. These conditions either continue or keep worsening for generations unless there is intervention by the Civil Societies.
            </p>
            <p>
              At PSS trust we believe in challenging this status quo. Since last 13 years has been providing intervention programs to support their education, job placements and provide appropriate opportunities.
            </p>
            <p>
              Students after school could arrive a the Trust study centers, learn and get the support from Teachers that the Trust provides, dine and get home around 9 pm. Girl children get the transportation provided by the Trust. This give peace of mind to their parents. Eventually the Trust has taken the responsibility of their entire educational needs. Each student get admitted into the Trust in 9th Standard and will be give strong reinforcement of foundational skills, and prepare for 10th class board exams the next year. Besides 10 exams they will also prepare for Polytechnic entrance examination. Students who get the ranks will join Diploma courses in various colleges. During the 3 years of Diploma they continue to reach the trust every day after the college and do a self or peer study and their doubts will get clarified by older students, alumni, volunteers and also appointed teachers. As they complete their Diploma courses most of them get placement through the network of the Trust and some students appear for ECET examinations and go for Higher Education. The Trust assist their academic and other related needs till they successfully complete graduate engineering. These fresh graduate engineers will be trained for placement by industry experts from MNC volunteers and secure placements in corporate companies. So far there are 90 graduate engineers are working in various corporate companies in Hyderabad.
            </p>
            <p>
              Since these higher education are challenging in terms of skills, finances, cultural, family backgrounds, the Trust takes the responsibility of every aspect of these years. Trust will ensure to provide necessary counseling to parents and students and regularly mentor them all through these years until they start to live on their own.
            </p>
          </div>
          <div className="clear-both"></div>
        </div>
      </div>
    </div>
  );
}
