import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Quote, GraduationCap, Briefcase, Award, ChevronLeft, ChevronRight } from 'lucide-react';


const stories = [
  {
    // 1
    name: "Akula Kalyani",
    education: "JNTUH Campus-ECE",
    fatherProfession: "Security guard",
    joinedYear: "2006",
    studied: "9th, 10th, Diploma, and B. Tech JNTUH",
    company: "Xilinx",
    designation: "Software Engineer 2",
    package: "20 LPA",
    siblings: "1 Elder brother physically handicapped",
    maritalStatus: "Married, Husband working as Software Engineer",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/1fcc1b20-9186-413b-9a4b-886a523f479f.png"
  },
  {
    // 2
    name: "AKULA MOUNIKA ",
    education: "9th, 10th, Diploma & B.Tech",
    fatherProfession: "Auto Driver",
    joinedYear: "2006",
    studied: "10th, Intermediate, and B.Tech",
    company: "Pega Systems India",
    designation: " Software Engineer 2",
    package: "12 LPA",
    siblings: "1 Younger Sister",
    maritalStatus: " Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/1fcc1b20-9186-413b-9a4b-886a523f479f.png"
  },
  {
    // 3
    name: "Ala Sravanthi",
    education: "B.Tech CBIT - ECE",
    fatherProfession: "Father is a  Tailor",
    joinedYear: "2006",
    studied: "10th, Intermediate, and B.Tech",
    company: "Bank Of America",
    designation: " Software Engineer 2",
    package: " 20 LPA",
    siblings: " 1 Elder brother physically handicapped",
    maritalStatus: "Married, Husband working as Software Engineer",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/c00362a3-09b7-436a-98b3-17dc39c75b8d.png"
  },
  {
    // 4
    name: "Ganna Swathi",
    education: "B.Tech CVSR - CIVIL",
    fatherProfession: "Deceased father was a daily wage worker",
    joinedYear: " : 2006",
    studied: "Schooling, Diploma, and B.Tech",
    company: "Rural Water Supply, Govt of Telangan",
    designation: "AE (Assistant Engineer)",
    package: " 10 LPA",
    siblings: " 1 Elder brother",
    maritalStatus: "Married, Husband working as Software Engineer",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/142b0c76-a832-4a6f-8c19-a1b29fe73cea.png"
  },
  {
    // 5
    name: "M. Swapna",
    education: "B.Tech CBIT - ECE",
    fatherProfession: "Deceased Father was a Daily wages worker",
    joinedYear: "2006",
    studied: "High School and B.Tech",
    company: "Capgemini",
    designation: " Software Engineer",
    package: "10 LPA",
    siblings: "1 Elder brother",
    maritalStatus: "Married, Husband working as Software Engineer",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/c115a263-8151-403c-b30a-db5d4b53066d.png"
  },
  {
    // 6
    name: "MUDHIGUNDA SANGEETHA",
    education: "9th, 10th, Diploma & B.Tech",
    fatherProfession: "Daily Wage Worker",
    joinedYear: "2005",
    studied: "High School and B.Tech",
    company: " @ TCS",
    designation: " UI DEVELOPER",
    package: "13 LPA",
    siblings: "1 Elder Brother & Younger Sister",
    maritalStatus: "Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/3e863ab0-9cae-4a87-a03b-66e01ac84e08.png"
  },
  {
    // 7
    name: "Sharanamma",
    education: "B.Tech DRK - ECE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, Intermediate, and B.Tech",
    company: "Self employed",
    designation: "",
    package: " 6 LPA",
    siblings: "  1 Younger brother",
    maritalStatus: " Married, Husband working in private company",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/94d5ba51-b1c0-437d-9326-78696373cb1b.png"
  },
  {
    // 8
    name: "PUJARI NAGALAXMI",
    education: "Engineering at VNR VJIET (ECE) JNTU",
    fatherProfession: "Daily Wage Worker",
    joinedYear: "2005",
    studied: "9th, 10th, Diploma & B.Tech",
    company: "SR.ENGG @ TCS",
    designation: "Sr. Engineer",
    package: " 12 LPA",
    siblings: " 2 Younger Sisters",
    maritalStatus: " Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/1755a7aa-a5e2-40d4-a258-90755ef90235.png"
  },
  {
    // 9
    name: "DOLA KUMARI",
    education: "Engineering at GRIET (CIVIL) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, Intermediate, and B.Tech",
    company: "Self employed",
    designation: "",
    package: "6.2 LPA",
    siblings: "  1 Younger brother",
    maritalStatus: " Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/ad730251-f416-4275-8974-5dad1743c350.png"
  },
  {
    // 10
    name: "P Chamanthi ",
    education: " IIIT Basara-ECE",
    fatherProfession: "Father is a Daily wages worker",
    joinedYear: "2007",
    studied: "10th, Intermediate, and B.Tech",
    company: "Pega Systems India",
    designation: " Software Engineer 2",
    package: "26 LPA",
    siblings: " 1 Younger sister and 1 Elder sister",
    maritalStatus: " Single",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/fc9af491-2428-4707-88dd-472d29281d4b.png"
  },
  {
    // 11
    name: "AKULA MOUNIKA",
    education: "CSE",
    fatherProfession: "Auto Driver",
    joinedYear: "2006",
    studied: "9th, 10th, Diploma & B.Tech",
    company: "SR.ENGG @ AMD",
    designation: "Sr. Engineer",
    package: "26 LPA",
    siblings: "1 Younger Sister",
    maritalStatus: " Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/deb65a8b-ae77-405c-815e-b53bd3b31c44/9b53cc40-08ef-4b88-b8ef-8d31e29c52ea.png"
  },
  {
    // 12
    name: "MD BHASHEERA",
    education: "Engineering at SNIST (ECE) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma, and B.Tech",
    company: "Self employed",
    designation: "",
    package: " 12 LPA",
    siblings: "1 Younger Brother & 1 Elder Sisterr",
    maritalStatus: "Single",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/a8590aec-6694-44da-84d6-ca90b19ac299.png"
  },
  {
    // 13
    name: "ALETI CHANDRASHEKAR",
    education: "Engineering at CMR (ECE) JNTU",
    fatherProfession: "Auto Driver",
    joinedYear: "2006",
    studied: "9th, 10th, Diploma & B.Tech",
    company: "SC @ PALO ALTONETWORKS ATSINGAPORE",
    designation: "Security Consultant",
    package: "45 LPA",
    siblings: "1 Elder Sister & 1 Younger Brother",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/5ad856bb-3b82-4871-9823-19f1455facd4.png"
  },
  {
    // 14
    name: "KONDAPALLY SWATHI",
    education: "Engineering at CMR (ECE)JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma, and B.Tech",
    company: "SW.ENGG @ CONTROL X",
    designation: "Software Engineer",
    package: " 6.5 LPA",
    siblings: " 1 Younger Brother & 1 Younger Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6d74a363-5220-40a8-b15c-bb4325b4944e.png"
  },
  {
    // 15
    name: "CHINMAMITI VANI",
    education: "Bellevue College of Nursing",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "9th, 10th, Inter Nursing",
    company: "Self employed",
    designation: "",
    package: "4.2 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/841e6330-ae90-4993-b69a-60c93eb4079c.png"
  },
  {
    // 16
    name: "SURYAVAMSHI VIJAYASHANTI",
    education: "Engineering at DRK (ECE) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "TEAM LEAD @ TCS",
    designation: "TEAM LEAD",
    package: " 12 LPA LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 17
    name: "KUMMARI BHARATHI",
    education: "Engineering at BVRIT (ECE) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2007",
    studied: "10th, diploma , and B.Tech",
    company: "WIPRO",
    designation: "QSR.ENGG",
    package: " 11 LPA",
    siblings: "1 Younger Brother & Sister",
    maritalStatus: " Single",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 18
    name: "REGATI DHANALAXMI",
    education: "EEngineering at GRIET (ECE) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2007",
    studied: "10th, diploma , and B.Tech",
    company: "VALUE LABS",
    designation: "SR.ENGG",
    package: "14 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 19
    name: "BRAMHAROUTU RAVIKIRAN",
    education: "Engineering at Vasavi (CSE) OU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2007",
    studied: "10th, diploma , and B.Tech",
    company: "VALUE LABS",
    designation: "ANALYST SCRIPT DEV",
    package: " 18 LPA",
    siblings: "1 Elder Brother & 1 Younger Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 20
    name: "DASARI HARINDER",
    education: "Engineering at GRIET (CSE) JNTU",
    fatherProfession: "Mason (Deceased)",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "WIPRO",
    designation: "SSE",
    package: "18 LPA",
    siblings: "2 Elder brothers, 1 Younger brother & sister",
    maritalStatus: " Single",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 21
   name: "NEELAM VEERASWAMY",
   education: "CSE",
   fatherProfession: "Daily Wage Worker",
   joinedYear: "2007",
   studied: "9th, 10th, Diploma & B.Tech & M.Tech",
   company: "EBIXCASH",
   designation: "SW. ENGG",
   package: "7 LPA",
   siblings: "1 Elder Brother & 3 Elder Sisters",
   maritalStatus: "Single",
   image: ""
  },
  {
    // 22
   name: "MAKKA RAJANI",
  education: "ECE",
  fatherProfession: "Driver",
  joinedYear: "2007",
  studied: "9th, 10th, Diploma & B.E",
  company: "S&P GLOBAL",
  designation: "QUALITY ENGG 2",
  package: "14 LPA",
  siblings: "1 Elder Sister & 1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 23
    name: "BANALA SHAILAJA",
  education: "CIVIL",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO INDIA",
  designation: "SR. ASSOCIATE",
  package: "7 LPA",
  siblings: "1 Elder Sister & 2 Elder Brothers",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 24
     name: "ADHIMULAM GOUTHAM",
  education: "CSE",
  fatherProfession: "Tailor",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "SR ENGG 3",
  package: "8 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 25
    name: "GADDE RAVICHANDRA",
  education: "ECE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "SILICON LABS",
  designation: "SQA ENGG 2",
  package: "18 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 26
   name: "BUDDALA KIRAN KUMAR",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma & B.E",
  company: "S&P GLOBAL",
  designation: "SR ENGG 2",
  package: "15 LPA",
  siblings: "2 Elder Brothers & Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 27
    name: "AVUTI ANNAPURNA",
  education: "CSE",
  fatherProfession: "Painter",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma and B.Tech",
  company: "TCS",
  designation: "SR. ENGG",
  package: "11.5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 28
    name: "ADHIMULAM RAMYA",
  education: "ECE",
  fatherProfession: "Tailor",
  joinedYear: "2008",
  studied: "9th, 10th, Diploma & B.E",
  company: "ACCENTURE",
  designation: "SR ENGG",
  package: "12 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 29
   name: "RAMA KRISHNA",
  education: "MECH",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2009",
  studied: "9th, 10th",
  company: "ACCENTURE",
  designation: "SR ENGG",
  package: "8 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 30
    name: "AKULA MEGHANA",
  education: "ECE",
  fatherProfession: "Driver",
  joinedYear: "2009",
  studied: "9th, 10th, Diploma & B.E",
  company: "CAPGEMINI",
  designation: "ASIC PD ENGG",
  package: "12 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 31
    name: "PITHANI NAGARAJU",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2009",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "CAPGEMINI",
  designation: "CONS",
  package: "9 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 32
    name: "V CHANDRASHAKER",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2009",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WEDO-IT PVT LTD",
  designation: "GRADUATE DEV",
  package: "5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 33
    name: "GADI CHANDRASHEKAR",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2009",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "INTRINSIC GLOBAL COMMUNICATIONS",
  designation: "GIS ENGG",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 34
  name: "SANABOYINA SWATHI",
  education: "CCP",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma",
  company: "DR. RAO'S SCIENCE",
  designation: "SR. EXECUTIVE",
  package: "4 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Married",
  image: ""

  },
  {
    // 35
    name: "MOHAMMED MEHRAJ",
  education: "CSE",
  fatherProfession: "Helper In The Pharmaceutical Company",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.E",
  company: "ACCENTURE",
  designation: "SW ENGG",
  package: "9 LPA",
  siblings: "1 Elder Brother & 1 Younger Brother",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 36
   name: "LOPENTI SHIVA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "INTRINSIC GLOBAL COMMUNICATIONS",
  designation: "GIS ENGINEER",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 37
   name: "SUNNAPU RAMESH",
  education: "MECH",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "SCITECH PATENT ART PVT. LTD.",
  designation: "SR PATENT ANALYST",
  package: "6.2 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 38
    name: "KUMMARI SRINIVAS",
  education: "IT",
  fatherProfession: "Fruit Vendor (Deceased)",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma, B.E & M.Tech",
  company: "LTIMINDTREE",
  designation: "MODULE LEAD-DATA ENGG",
  package: "12 LPA",
  siblings: "1 Elder Brother & 2 Elder Sisters",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 39
   name: "CHIRRA UMAMAHESWARI",
  education: "ECE",
  fatherProfession: "Centring Worker",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TEKGENCE INC",
  designation: "IT RECRUITER",
  package: "5 LPA",
  siblings: "2 Younger Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 40
    name: "BUDDANA NEELIMA SAI",
  education: "IT",
  fatherProfession: "Worker In BHEL",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.E",
  company: "EBIXCASH",
  designation: "QUALITY ANALYST",
  package: "4 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 41
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 42
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 43
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 44
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 45
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 46
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 47
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 48
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 49
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 50
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 51
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 52
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 53
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 54
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 55
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 56
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 57
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 58
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 59
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 60
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 61
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 62
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 63
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 64
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 65
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 66
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 67
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 68
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 69
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 70
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 71
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 72
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 73
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 74
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 75
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 76
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 77
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 78
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 79
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 80
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 81
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 82
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 83
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 84
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 85
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 86
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 87
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 88
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 89
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 90
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 91
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 92
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 93
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 94
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 95
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 96
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 97
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 98
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 99
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  },
  {
    // 100
    name: "DOLA PALGUNA",
    education: "Engineering at VNR VJIET (CIVIL) JNTUE",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "QS @ AVS CONSTRUCTIONS",
    designation: "Quantity Surveyor",
    package: " 7.6 LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/ab6540cd-1441-4b6e-ac1f-0fae25f0185c/6387d99f-143f-49ac-b272-9fe31bc093c5.png"
  }
];

const STORIES_PER_PAGE = 15;

export default function SuccessStories() {
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const totalPages = Math.ceil(stories.length / STORIES_PER_PAGE);
  const startIndex = (currentPage - 1) * STORIES_PER_PAGE;
  const currentStories = stories.slice(startIndex, startIndex + STORIES_PER_PAGE);

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => timer && clearTimeout(timer);
  }, [currentPage]);

  const handlePrev = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-white py-16 lg:py-24 px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-5xl font-bold text-teal-900 mb-8">Success Stories</h1>
          <div className="flex items-center justify-center gap-4">
            <div className="h-1 w-16 bg-orange-400 rounded-full"></div>
            <GraduationCap className="w-8 h-8 text-slate-900" />
            <div className="h-1 w-16 bg-orange-400 rounded-full"></div>
          </div>
        </div>

        <div className="space-y-8">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 p-6 lg:p-10 w-full sm:w-full select-none"
              >
                <div className="flex flex-col lg:flex-row items-center lg:items-center gap-8 lg:gap-12 animate-pulse">
                  {/* Left Column Image Skeleton */}
                  <div className="w-full max-w-[320px] aspect-square bg-slate-200 rounded-2xl shrink-0"></div>

                  {/* Right Column Content Skeleton */}
                  <div className="flex-1 w-full space-y-6">
                    <div className="h-8 bg-slate-200 rounded w-2/3 mb-6"></div>

                    <div className="space-y-3">
                      {Array.from({ length: 8 }).map((_, itemIdx) => (
                        <div key={itemIdx} className="flex gap-4">
                          <div className="w-[135px] md:w-[160px] lg:w-[175px] h-4 bg-slate-200 rounded shrink-0"></div>
                          <div className="w-[10px] h-4 bg-slate-200 rounded shrink-0"></div>
                          <div className="flex-1 h-4 bg-slate-100 rounded"></div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            currentStories.map((story, idx) => (
              <motion.div
                key={startIndex + idx}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                className="bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 p-6 lg:p-10 w-full sm:w-full pl-6 sm:pl-6 lg:p-10 mx-auto sm:mx-0"
              >
                <div className="flex flex-col lg:flex-row items-center lg:items-center gap-8 lg:gap-12">
                  <div className="relative w-full max-w-[320px] aspect-square shrink-0">
                    <img
                      src={story.image}
                      alt={story.name}
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="flex-1 w-full">
                    <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-teal-900 mb-6 border-b border-slate-100 pb-4">
                      {story.name} ({story.education})
                    </h2>

                    <div className="flex flex-col gap-3 text-slate-800 mt-[-25px]">
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Father's Profession</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.fatherProfession}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Joined in Trust</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.joinedYear}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <img />{/* Keep alignment tags */}
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Studied</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.studied}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Currently Working at</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.company}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Designation</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.designation}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Package per Annum</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.package}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Siblings</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.siblings}</span>
                      </div>
                      <div className="flex items-start text-xs md:text-sm lg:text-base">
                        <span className="w-[135px] md:w-[160px] lg:w-[175px] font-medium shrink-0">• Marital Status</span>
                        <span className="w-[10px] shrink-0">:</span>
                        <span className="flex-1">{story.maritalStatus}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-6 mt-12 mb-8">
            <button
              onClick={handlePrev}
              disabled={currentPage === 1}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-md
                ${currentPage === 1
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-teal-700 text-white hover:bg-teal-800 active:scale-95'
                }`}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            <span className="text-slate-600 font-medium text-sm">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={handleNext}
              disabled={currentPage === totalPages}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all shadow-md
                ${currentPage === totalPages
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-teal-700 text-white hover:bg-teal-800 active:scale-95'
                }`}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 bg-indigo-900 rounded-3xl p-8 lg:p-16 text-center text-white shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-1/4 -left-20 w-96 h-96 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-400 rounded-full blur-3xl"></div>
          </div>

          <div className="relative z-10">
            <GraduationCap className="w-16 h-16 mx-auto mb-6 text-emerald-400" />
            <h2 className="text-2xl lg:text-4xl font-bold mb-6">Join Our Mission of Transformation</h2>
            <p className="text-indigo-100 max-w-2xl mx-auto mb-10 text-lg">
              Every success story is a testament to the power of collective support. Help us create more stories like these.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button className="px-8 py-4 bg-white text-indigo-900 font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg">
                Support a Student
              </button>
              <button className="px-8 py-4 bg-indigo-700 text-white font-bold rounded-xl hover:bg-indigo-600 transition-all border border-indigo-500">
                Learn More
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
