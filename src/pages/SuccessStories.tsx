import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Quote, GraduationCap, Briefcase, Award, ChevronLeft, ChevronRight } from 'lucide-react';
import LazyImage from '../components/LazyImage';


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
  name: "MALKAPURAM SONI",
  education: "IT",
  fatherProfession: "Sales Man",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.E",
  company: "ACCENTURE",
  designation: "SALESFORCE DEV",
  package: "9 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 42
  name: "BHUKYA JYOTHI",
  education: "IT",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2010",
  studied: "9th, 10th, Diploma & B.E",
  company: "COZENTUS TECH (P) LTD",
  designation: "SR OFFICER - OP",
  package: "8 LPA",
  siblings: "1 Younger Brother & Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 43
  name: "SNS MALLESHWARI",
  education: "ECE",
  fatherProfession: "Ward Boy In Hospital",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "SYSTEM ENGG",
  package: "8.2 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 44
  name: "MANGALI SWAPNA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.E",
  company: "SEVEN MILES",
  designation: "JR ASSOCIATE ENGG",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Married, Husband Working As Software Engg",
  image: ""
  },
  {
    // 45
  name: "MALLEPU BHARGAVI",
  education: "ECE",
  fatherProfession: "Worker In BHEL (Deceased)",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "PEOPLETECH",
  designation: "SR ENGG",
  package: "3 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 46
  name: "BAIRI NIKITHA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO",
  designation: "GIS ENGG",
  package: "4 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 47
  name: "MENTE VASANTHA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "AUTOMATION TESTER",
  package: "3.5 LPA",
  siblings: "2 Younger Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 48
   name: "PAPAKANTI MOUNIKA",
  education: "MECH",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIX",
  designation: "SR DEVELOPER",
  package: "3.8 LPA",
  siblings: "2 Younger Brothers",
  maritalStatus: "Single",
  image: ""
  
    
  },
  {
    // 49
  name: "S BHARATH KUMAR",
  education: "ECE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIXCASH",
  designation: "JR DEVELOPER",
  package: "3.8 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 50
  name: "KOLLA SAI KUMAR",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech & MBA",
  company: "QUIKTRAK",
  designation: "PRODUCTION TECH SUPPORT",
  package: "8 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 51
  name: "NALLANA HARISH",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIXCASH",
  designation: "SR QUALITY ANALYST",
  package: "4.5 LPA",
  siblings: "2 Elder Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 52
  name: "BOMMASANI KURMAIAH",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "KMS CUTS",
  designation: "FOUNDER",
  package: "10 LPA",
  siblings: "1 Younger Brother & Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 53
  name: "M SHIVA SHANKAR",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "KLAUS IT SOLUTIONS PVT LTD",
  designation: "TEST ENGG",
  package: "6 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 54
  name: "SK NOUSHEEN",
  education: "CSE",
  fatherProfession: "Tailor",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "NAVAYUGA INFOTECH PVT LTD",
  designation: "SW ENGG",
  package: "4 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 55
    name: "GUNDEBOINA GEETHA",
  education: "CSE",
  fatherProfession: "Tailor",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ACCENTURE",
  designation: "SW ENGG",
  package: "6 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 56
   name: "GARIGE AMULYA",
  education: "CSE",
  fatherProfession: "Tailor",
  joinedYear: "2011",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "PROLIFICS INC",
  designation: "IT RECRUITER",
  package: "6 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 57
 name: "DEVARABADRA GAYITRI",
  education: "CSE",
  fatherProfession: "Tailor",
  joinedYear: "2012",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "QUIXY",
  designation: "SW ENGG",
  package: "7 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 58
  name: "SK RAFATHUNNISA",
  education: "B PHARM",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2012",
  studied: "9th, 10th, Diploma & B.Pharmacy",
  company: "KIMS HOSPITAL",
  designation: "RECEPTIONIST",
  package: "8 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 59
  name: "PICHETI SAI",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2012",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "PEOPLETECH",
  designation: "JR ENGG",
  package: "7 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 60
   name: "PAVANKUMAR",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2012",
  studied: "9th, 10th, Vocational, Diploma & B.Tech",
  company: "INFOSYS",
  designation: "SYSTEMS ENGINEER",
  package: "6 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 61
  name: "YERRA PAVAN KALYAN",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2012",
  studied: "9th, 10th, Vocational, Diploma & B.Tech",
  company: "INDUS BANK LIMITED",
  designation: "SW ENGG",
  package: "6 LPA",
  siblings: "1 Elder Brother & 1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 62
  name: "LANKA SOWMYA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2012",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIXCASH",
  designation: "MANUAL TESTER",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 63
  name: "KONGARA NAGAMANI",
  education: "IT",
  fatherProfession: "Watchmen",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "RICE BUSINESS",
  designation: "SELF EMPLOYED",
  package: "3 LPA",
  siblings: "2 Elder Brothers",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 64
  name: "POLICE PATEL SWAROOPA",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ZENSAR",
  designation: "SW ENGG",
  package: "3.6 LPA",
  siblings: "2 Younger Sisters",
  maritalStatus: "Married",
  image: ""
  },
  {
    // 65
  name: "UTA SURYAKALA",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO",
  designation: "PROJECT ENGG",
  package: "3.8 LPA",
  siblings: "1 Elder Brother & 1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 66
  name: "MEDISHETTY BABY",
  education: "IT",
  fatherProfession: "Security Guard",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "HEXAWARE TECHNOLOGIES",
  designation: "ASSOCIATE ENGG",
  package: "4 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 67
    name: "SNS PRIYANKA",
  education: "CIVIL",
  fatherProfession: "Ward Boy In Hospital",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIXCASH",
  designation: "SW ENGG",
  package: "6 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 68
  name: "BURIDI NALANDESHWARI",
  education: "ECE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ADP",
  designation: "TECHNICAL MEMBER",
  package: "6 LPA",
  siblings: "1 Elder Sister & 1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 69
   name: "DEVARABADRA UMADEVI",
  education: "ECE",
  fatherProfession: "Tailor",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIXCASH",
  designation: "MANUAL TESTER",
  package: "4.2 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  
  },
  {
    // 70
  name: "YADAVELLI MOUNIKADEVI",
  education: "EEE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIX CASH",
  designation: "SW ENGG",
  package: "3.5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 71
  name: "JALLIPOTLA MAHESH",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "REDDYS LAB",
  designation: "SUPERVISOR",
  package: "4 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 72
  name: "M VIJAYA LAKSHMI",
  education: "ECE",
  fatherProfession: "Daily Wages Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "HCL",
  designation: "TECH ARCHITECT",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 73
  name: "DARSHI POORNA",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIX",
  designation: "SW ENGG",
  package: "5 LPA",
  siblings: "1 Elder Sister & 1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 74
  name: "KARTHALA SURESH",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "COGNIZANT TECHNOLOGY",
  designation: "PROCESS EXECUTIVE",
  package: "4 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 75
    name: "KOTA PAVAN",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO",
  designation: "TECHNICAL MEMBER",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 76
  name: "DASARI SATYAVATHI",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "VIRTUE SW TECH PVT LTD",
  designation: "JR ENGG",
  package: "4.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Married, Husband Working As Supervisor In Textile Industry",
  image: ""
  },
  {
    // 77
    name: "SYED HASEENA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "COGNIZANT TECHNOLOGY",
  designation: "PROCESS EXECUTIVE",
  package: "6 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 78
  name: "GANDHAMALA REVATHI",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO",
  designation: "PROJECT ENGG",
  package: "8 LPA",
  siblings: "2 Elder Sisters & 1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 79
    name: "DOLA PALGUNA",
    name: "KILLE RAJITHA",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "INFO TECH",
  designation: "SW ENGG",
  package: "4.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 80
  name: "THADI MAHESH",
  education: "BEM",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Inter & Degree",
  company: "MAX FASHION",
  designation: "SR. SALES EXECUTIVE",
  package: "3.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 81
  name: "PONDARA LOKNATH",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "SOFTWARE ENGINEER",
  package: "5 LPA",
  siblings: "2 Elder Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 82
  name: "MALLEPU NAVEEN",
  education: "IT",
  fatherProfession: "Contract Labour (Deceased)",
  joinedYear: "2013",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "EBIX",
  designation: "TECHNICAL MEMBER",
  package: "4.5 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 83
  name: "KONTHAM CHAITANYA",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "ASSOCIATE SYSTEM ENGG",
  package: "3.3 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 84
  name: "RAYIBILLI DEEPIKA",
  education: "IT",
  fatherProfession: "Mason",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ADP",
  designation: "TECHNICAL MEMBER",
  package: "6 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  
  },
  {
    // 85
  name: "PASUPULETI KEERTHANA",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "ASSOCIATE SYSTEM ENGG",
  package: "4.5 LPA",
  siblings: "1 Elder Brother & Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 86
  name: "GURIMDAPALLI RAMYA SREE",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "KYC ANALYST",
  package: "5.5 LPA",
  siblings: "1 Younger Brother & Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 87
  name: "KOONA SRILEKHA",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ADP",
  designation: "TECHNICAL MEMBER",
  package: "6 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 88
  name: "P LINGESHWAR RAO",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "BRICKS MANUFACTURE COMPANY",
  designation: "SELF EMPLOYED",
  package: "3 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 89
  name: "ALAKUNTA RAM",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "BRICKS MANUFACTURE COMPANY",
  designation: "SELF EMPLOYED",
  package: "3 LPA",
  siblings: "2 Younger Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 90
  name: "M JEETHESH KUMAR",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "KUMKUMA EVENTS",
  designation: "EVENT MANAGER",
  package: "3 LPA",
  siblings: "2 Younger Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 91
  name: "ARJUN MAHESH",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "WIPRO",
  designation: "TECHNICAL MEMBER",
  package: "3 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 92
  name: "NAGAM ANIL KUMAR",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "3.6 LPA",
  siblings: "1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 93
   name: "BURLA SAI RAM",
  education: "CSE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "OPEN TEXT",
  designation: "JR ENGG",
  package: "3 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: "" 
  },
  {
    // 94
  name: "MALAVATH SWAPNA BAI",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ADP",
  designation: "SW ENGG",
  package: "6 LPA",
  siblings: "1 Younger Brother & 1 Elder Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 95
  name: "SHEELAM RAMADEVI",
  education: "IT",
  fatherProfession: "Watchmen",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "KYC ANALYST",
  package: "5.5 LPA",
  siblings: "1 Elder Sister & 1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 96
  name: "KUMBLAM DEVIKA",
  education: "ECE",
  fatherProfession: "Watchmen",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "5 LPA",
  siblings: "1 Younger Sister & 1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 97
  name: "KURAPATI PRAKASH",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2014",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "DLF",
  designation: "CUSTOMER SUPPORT",
  package: "4 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 98
  name: "G LAXMI KALYAN",
  education: "CSE",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "VISION TECH",
  designation: "JR.SR ENGG",
  package: "2.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 99
  name: "SYED SANIYA",
  education: "MECH",
  fatherProfession: "Auto Driver",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "SANDVIK",
  designation: "MECH ENGG",
  package: "2.4 LPA",
  siblings: "2 Younger Sisters & 1 Younger Brother",
  maritalStatus: "Single",
  },
  {
    // 100
  name: "MEESALA SANDHYA",
  education: "IT",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ACCENTURE",
  designation: "ASSOCIATE SE",
  package: "4.5 LPA",
  siblings: "2 Elder Brothers",
  maritalStatus: "Single",
  image: ""
  },
  {
    // 101
  name: "KAREDI SUCHITHRA",
  education: "ETM",
  fatherProfession: "Gardener",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "FLIPKART",
  designation: "BUSINESS ANALYST",
  package: "16.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
{
    // 102
   name: "RAMAVATH VENNELA",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "HYUNDAI",
  designation: "BUSINESS ANALYST",
  package: "4.5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 103
  name: "AKINENIPALLY VENNELA",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "QUALIZEAL",
  designation: "ASSOCIATE SE",
  package: "4.5 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Married, Husband Working As Bank Employee",
  image: ""
  },
{
    // 104
  name: "BAKKA CHANDRAKALA",
  education: "AIML",
  fatherProfession: "Daily Wage Worker (Deceased)",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ACCENTURE",
  designation: "APPLICATION DEVELOPER",
  package: "4.6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
{
    // 105
   name: "AFREEN BAGUM",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "VASISTA GROUP",
  designation: "ASSOCIATE SE",
  package: "2.5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 106
  name: "KUMBLAM GANGOTHRI",
  education: "ECE",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "LLOYD TECHNOLOGY",
  designation: "SOFTWARE ENGG",
  package: "6 LPA",
  siblings: "1 Younger Brother and Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 107
  name: "VALLEPU SUSHMA",
  education: "IT",
  fatherProfession: "Daily Wage Worker",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "6 LPA",
  siblings: "1 Younger Brother",
  maritalStatus: "Single",
  image: ""
  },
{
    // 108
  name: "THARUN KUMAR",
  education: "CSE",
  fatherProfession: "Watchman",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "SAI BALAJI INFRA INDIA PVT LTD",
  designation: "AUDIT TRAINER",
  package: "3 LPA",
  siblings: "1 Younger Brother and 1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 109
  name: "PEMMANPUDI SAI RAM",
  education: "CSE",
  fatherProfession: "Watchman",
  joinedYear: "2016",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "6 LPA",
  siblings: "1 Younger Brother and 1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 110
  name: "A BALA KRISHNA",
  education: "CSO",
  fatherProfession: "Watchman",
  joinedYear: "2016",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "6 LPA",
  siblings: "1 Elder Brother, One Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 111
  name: "BAKKA KRISHNATEJA",
  education: "CSB",
  fatherProfession: "Supervisor",
  joinedYear: "2016",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "UBS",
  designation: "CORPORATE ACTION SPECIALIST",
  package: "6 LPA",
  siblings: "1 Elder Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 112
  name: "VARIGOTHAM VAMSHI",
  education: "CSE",
  fatherProfession: "Watchman",
  joinedYear: "2016",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "SAI BALAJI INFRA INDIA PVT LTD",
  designation: "SITE ENGINEER",
  package: "3 LPA",
  siblings: "1 Younger Brother and 1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 113
  name: "MATEPARTHI HEMAMALINI",
  education: "CSE",
  fatherProfession: "Shop Keeper",
  joinedYear: "2016",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "INFOSYS",
  designation: "SPECIALIST PROGRAMMER",
  package: "9 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 114
  name: "BURIDI NEELAKANTAM",
  education: "CSE",
  fatherProfession: "Expired",
  joinedYear: "2015",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "TCS",
  designation: "ASSISTANT SYSTEM ENGINEER",
  package: "3.5 LPA",
  siblings: "2 Elder Sisters",
  maritalStatus: "Single",
  image: ""
  },
{
    // 115
  name: "KAKINADA LEELA",
  education: "CSE",
  fatherProfession: "Carpenter",
  joinedYear: "2017",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "CAPGEMINI",
  designation: "SOFTWARE ENGINEER",
  package: "4.5 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 116
  name: "R.JAY VINAY KUMAR",
  education: "MECH",
  fatherProfession: "Expired",
  joinedYear: "2022",
  studied: "9th, 10th, Diploma",
  company: "BLUE STAR",
  designation: "ASSISTANT SYSTEM ENGINEER",
  package: "4.17 LPA",
  siblings: "1 Younger Sister",
  maritalStatus: "Single",
  image: ""
  },
{
    // 117
  name: "TISHA GUNDAIAHGARI",
  education: "ECE",
  fatherProfession: "Expired",
  joinedYear: "2017",
  studied: "9th, 10th, Diploma & B.Tech",
  company: "ADVANCED SYSTEM IN PACKAGE TECHNOLOGIES PVT. LTD",
  designation: "JR. DESIGN ENGINEER",
  package: "4 LPA",
  siblings: "1 Young Brother",
  maritalStatus: "Single",
  image: ""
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
                    <LazyImage
                      src={story.image}
                      alt={story.name}
                      className="w-full h-full object-contain"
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
