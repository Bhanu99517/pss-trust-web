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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c7b33b64-1168-4c6f-8d77-162c19d30813.png"
  },
  {
    // 2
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/89b265d8-84a4-4bf9-ae69-7c148c262fb2.png"
  },
  {
    // 3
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/e9dd1103-e502-4deb-b19e-0e405d6acdd6.png"
  },
  {
    // 4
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/7bf8428e-8385-4f54-aedd-54499630b07a.png"
  },
  {
    // 5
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/e65fc31a-8067-4406-ab33-accccdea9c01.png"
  },
  {
    // 6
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/ea6f3222-9bb9-49c5-acd6-45b9271fe78a.png"
  },
  {
    // 7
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/b7cbb634-04a6-41a4-906e-2f6a27be8059.png"
  },
  {
    // 8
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/1f3791a5-2f4c-4dc4-9caa-7e35471a0302.png"
  },
  {
    // 9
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/0b878449-b493-4557-b8a9-f0acf474c398.png"
  },
  {
    // 10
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/1c15ca4a-ebda-467d-87fb-5169a370992a.png"
  },
  {
    // 11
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/3f61487b-442d-4378-af54-2824a179c576.png"
  },
  {
    // 12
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/5745b555-4acc-4e30-b017-56b03007f1b4.png"
  },
  {
    // 13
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/92b79fcd-db9e-402f-8647-806c8cb8d7f5.png"
  },
  {
    // 14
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/d7438eea-8c92-4b85-8167-f55df708f61d.png"
  },
  {
    // 15
     name: "DOLA PALGUNA",
    education: "Engineering at DRK (ECE) JNTU",
    fatherProfession: "Father' is a Daily wage worker",
    joinedYear: "2006",
    studied: "10th, diploma , and B.Tech",
    company: "AVS CONSTRUCTIONS",
    designation: "TQS",
    package: " 7.6LPA",
    siblings: "1 Elder Sister",
    maritalStatus: " Married",
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/2a60fb70-a47e-4828-9237-6e6e13177fd6.png"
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c5c2a18d-3792-4d39-9374-1a7a5ed9ac33.png"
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/30f6e363-78de-46fe-aaf6-a842fa1d2639.png"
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/08b7ea7e-ef51-4042-b434-7af53754c2c6.png"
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/ed3bf5d5-f534-4ff2-a577-baaac9ad6ab9.png"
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
    image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/46e07af8-6af1-4b6d-9ce5-aa1c85e077da.png"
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
   image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c3912864-3531-46fd-b039-b81ad06d5785.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/f694d2c9-9756-45f8-a311-40b56dbc76e7.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/9a631393-b0e0-4a71-8fdd-f1ac6cb84adb.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/26624290-1182-4adf-8d21-9b9a005575fe.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/a17c529d-efc8-4115-9b08-a030538c68d3.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/a84a44b8-bd44-4635-9e2d-e2af1fa3a876.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/6847b481-eeba-443a-aff0-3b17ab101d39.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/f87913b3-50c1-4b9e-965c-c1da58211ed5.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/5c46b257-f210-4d91-87f7-3a5528decaf7.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/c3bc4be0-843f-4b0a-aa99-dcc5cfc86be8.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/75aaba8c-5fd0-4fc8-9387-af03a4d8d86f.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/fc121bb8-93b5-4b2a-b0e9-33c1d6cc2f69.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/fd8dfa60-211f-4a06-bcb6-4244498fffd4.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/01a63647-1914-472d-bb9b-71c1d1828802.png"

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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/64556e86-3647-44ab-86b6-368d955a61b7.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/8c008f7c-bef3-4f16-9791-6b0d127a843c.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/fae7d63f-e25b-406d-acfc-2ad98201cd05.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/263bb3c7-1882-49c7-937e-0f5d6fbafe53.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/f5ed6369-bbe3-4e96-b115-6cb1b1a72605.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/9d3e0c78-4927-422b-bf64-c8a4e1f01037.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/4b62180f-bc2c-4a8d-9252-18fad900899f.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/50216fe7-cf63-496d-b451-1c00f014ad85.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/8b6e53cf-b682-4470-a3ae-5d0cfd8f01dd.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/29722fc5-db3b-42ab-a647-04ffbf204b24.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/41253bf1-f4f0-454e-b386-a7c2dacb1832.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/7d3322f9-60dc-4d07-998c-afce73bf9255.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/24cc3572-bd78-4427-b9c0-d5c2f8d8389e.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/d1a23e82-d774-4fb1-b8fb-4a9e8b841a3e.png"
  
    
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/7a9c5071-0b2b-482f-897b-cb24920f7419.png"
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
  image: "https://rdnrbgocszptdiljdcvw.supabase.co/storage/v1/object/public/shared-files/62ba782a-3770-41cb-b0b4-e77bb06baa87/b98b7875-81c9-4c7c-8027-bded01c98269.png"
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
  image: ""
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
  fatherProfession: "electrision",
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
