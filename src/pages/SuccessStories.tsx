import React, { useEffect, useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

// Original student records are retained in their original numbered order.
// Local source folder: public/PSS success stories/001.png ... 117.png.
// The printed number on every source image matches the numbered story record.
// Paths use %20 for spaces and must not contain /public/.
// Actual image dimensions are included so the browser can reserve space.

const stories = [
  {
    // 1
    storyNumber: 1,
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
    image: "/PSS%20success%20stories/001.png",
    imageWidth: 502,
    imageHeight: 682
  },
  {
    // 2
    storyNumber: 2,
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
    image: "/PSS%20success%20stories/002.png",
    imageWidth: 534,
    imageHeight: 732
  },
  {
    // 3
    storyNumber: 3,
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
    image: "/PSS%20success%20stories/003.png",
    imageWidth: 533,
    imageHeight: 725
  },
  {
    // 4
    storyNumber: 4,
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
    image: "/PSS%20success%20stories/004.png",
    imageWidth: 527,
    imageHeight: 729
  },
  {
    // 5
    storyNumber: 5,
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
    image: "/PSS%20success%20stories/005.png",
    imageWidth: 526,
    imageHeight: 721
  },
  {
    // 6
    storyNumber: 6,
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
    image: "/PSS%20success%20stories/006.png",
    imageWidth: 522,
    imageHeight: 719
  },
  {
    // 7
    storyNumber: 7,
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
    image: "/PSS%20success%20stories/007.png",
    imageWidth: 528,
    imageHeight: 726
  },
  {
    // 8
    storyNumber: 8,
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
    image: "/PSS%20success%20stories/008.png",
    imageWidth: 527,
    imageHeight: 717
  },
  {
    // 9
    storyNumber: 9,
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
    image: "/PSS%20success%20stories/009.png",
    imageWidth: 529,
    imageHeight: 725
  },
  {
    // 10
    storyNumber: 10,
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
    image: "/PSS%20success%20stories/010.png",
    imageWidth: 530,
    imageHeight: 727
  },
  {
    // 11
    storyNumber: 11,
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
    image: "/PSS%20success%20stories/011.png",
    imageWidth: 536,
    imageHeight: 734
  },
  {
    // 12
    storyNumber: 12,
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
    image: "/PSS%20success%20stories/012.png",
    imageWidth: 526,
    imageHeight: 719
  },
  {
    // 13
    storyNumber: 13,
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
    image: "/PSS%20success%20stories/013.png",
    imageWidth: 523,
    imageHeight: 720
  },
  {
    // 14
    storyNumber: 14,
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
    image: "/PSS%20success%20stories/014.png",
    imageWidth: 522,
    imageHeight: 727
  },
  {
    // 15
    storyNumber: 15,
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
    image: "/PSS%20success%20stories/015.png",
    imageWidth: 528,
    imageHeight: 724
  },
  {
    // 16
    storyNumber: 16,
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
    image: "/PSS%20success%20stories/016.png",
    imageWidth: 527,
    imageHeight: 724
  },
  {
    // 17
    storyNumber: 17,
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
    image: "/PSS%20success%20stories/017.png",
    imageWidth: 532,
    imageHeight: 731
  },
  {
    // 18
    storyNumber: 18,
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
    image: "/PSS%20success%20stories/018.png",
    imageWidth: 525,
    imageHeight: 723
  },
  {
    // 19
    storyNumber: 19,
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
    image: "/PSS%20success%20stories/019.png",
    imageWidth: 527,
    imageHeight: 725
  },
  {
    // 20
    storyNumber: 20,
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
    image: "/PSS%20success%20stories/020.png",
    imageWidth: 527,
    imageHeight: 727
  },
  {
    // 21
    storyNumber: 21,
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
   image: "/PSS%20success%20stories/021.png",
    imageWidth: 530,
    imageHeight: 722
  },
  {
    // 22
    storyNumber: 22,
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
  image: "/PSS%20success%20stories/022.png",
    imageWidth: 529,
    imageHeight: 728
  },
  {
    // 23
    storyNumber: 23,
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
  image: "/PSS%20success%20stories/023.png",
    imageWidth: 526,
    imageHeight: 717
  },
  {
    // 24
    storyNumber: 24,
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
  image: "/PSS%20success%20stories/024.png",
    imageWidth: 523,
    imageHeight: 726
  },
  {
    // 25
    storyNumber: 25,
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
  image: "/PSS%20success%20stories/025.png",
    imageWidth: 532,
    imageHeight: 727
  },
  {
    // 26
    storyNumber: 26,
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
  image: "/PSS%20success%20stories/026.png",
    imageWidth: 529,
    imageHeight: 726
  },
  {
    // 27
    storyNumber: 27,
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
  image: "/PSS%20success%20stories/027.png",
    imageWidth: 531,
    imageHeight: 724
  },
  {
    // 28
    storyNumber: 28,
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
  image: "/PSS%20success%20stories/028.png",
    imageWidth: 528,
    imageHeight: 726
  },
  {
    // 29
    storyNumber: 29,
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
  image: "/PSS%20success%20stories/029.png",
    imageWidth: 531,
    imageHeight: 720
  },
  {
    // 30
    storyNumber: 30,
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
  image: "/PSS%20success%20stories/030.png",
    imageWidth: 528,
    imageHeight: 732
  },
  {
    // 31
    storyNumber: 31,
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
  image: "/PSS%20success%20stories/031.png",
    imageWidth: 527,
    imageHeight: 721
  },
  {
    // 32
    storyNumber: 32,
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
  image: "/PSS%20success%20stories/032.png",
    imageWidth: 532,
    imageHeight: 728
  },
  {
    // 33
    storyNumber: 33,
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
  image: "/PSS%20success%20stories/033.png",
    imageWidth: 534,
    imageHeight: 723
  },
  {
    // 34
    storyNumber: 34,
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
  image: "/PSS%20success%20stories/034.png",
    imageWidth: 536,
    imageHeight: 727

  },
  {
    // 35
    storyNumber: 35,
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
  image: "/PSS%20success%20stories/035.png",
    imageWidth: 541,
    imageHeight: 729
  },
  {
    // 36
    storyNumber: 36,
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
  image: "/PSS%20success%20stories/036.png",
    imageWidth: 530,
    imageHeight: 724
  },
  {
    // 37
    storyNumber: 37,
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
  image: "/PSS%20success%20stories/037.png",
    imageWidth: 538,
    imageHeight: 723
  },
  {
    // 38
    storyNumber: 38,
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
  image: "/PSS%20success%20stories/038.png",
    imageWidth: 539,
    imageHeight: 731
  },
  {
    // 39
    storyNumber: 39,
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
  image: "/PSS%20success%20stories/039.png",
    imageWidth: 537,
    imageHeight: 739
  },
  {
    // 40
    storyNumber: 40,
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
  image: "/PSS%20success%20stories/040.png",
    imageWidth: 538,
    imageHeight: 727
  },
  {
    // 41
    storyNumber: 41,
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
  image: "/PSS%20success%20stories/041.png",
    imageWidth: 539,
    imageHeight: 712
  },
  {
    // 42
    storyNumber: 42,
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
  image: "/PSS%20success%20stories/042.png",
    imageWidth: 538,
    imageHeight: 707
  },
  {
    // 43
    storyNumber: 43,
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
  image: "/PSS%20success%20stories/043.png",
    imageWidth: 535,
    imageHeight: 721
  },
  {
    // 44
    storyNumber: 44,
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
  image: "/PSS%20success%20stories/044.png",
    imageWidth: 537,
    imageHeight: 725
  },
  {
    // 45
    storyNumber: 45,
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
  image: "/PSS%20success%20stories/045.png",
    imageWidth: 533,
    imageHeight: 717
  },
  {
    // 46
    storyNumber: 46,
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
  image: "/PSS%20success%20stories/046.png",
    imageWidth: 539,
    imageHeight: 725
  },
  {
    // 47
    storyNumber: 47,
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
  image: "/PSS%20success%20stories/047.png",
    imageWidth: 539,
    imageHeight: 725
  },
  {
    // 48
    storyNumber: 48,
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
  image: "/PSS%20success%20stories/048.png",
    imageWidth: 535,
    imageHeight: 727
  
    
  },
  {
    // 49
    storyNumber: 49,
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
  image: "/PSS%20success%20stories/049.png",
    imageWidth: 543,
    imageHeight: 716
  },
  {
    // 50
    storyNumber: 50,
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
  image: "/PSS%20success%20stories/050.png",
    imageWidth: 533,
    imageHeight: 727
  },
  {
    // 51
    storyNumber: 51,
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
  image: "/PSS%20success%20stories/051.png",
    imageWidth: 525,
    imageHeight: 718
  },
  {
    // 52
    storyNumber: 52,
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
  image: "/PSS%20success%20stories/052.png",
    imageWidth: 525,
    imageHeight: 722
  },
  {
    // 53
    storyNumber: 53,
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
  image: "/PSS%20success%20stories/053.png",
    imageWidth: 532,
    imageHeight: 723
  },
  {
    // 54
    storyNumber: 54,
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
  image: "/PSS%20success%20stories/054.png",
    imageWidth: 527,
    imageHeight: 722
  },
  {
    // 55
    storyNumber: 55,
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
  image: "/PSS%20success%20stories/055.png",
    imageWidth: 527,
    imageHeight: 720
  },
  {
    // 56
    storyNumber: 56,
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
  image: "/PSS%20success%20stories/056.png",
    imageWidth: 530,
    imageHeight: 718
  },
  {
    // 57
    storyNumber: 57,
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
  image: "/PSS%20success%20stories/057.png",
    imageWidth: 523,
    imageHeight: 720
  },
  {
    // 58
    storyNumber: 58,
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
  image: "/PSS%20success%20stories/058.png",
    imageWidth: 527,
    imageHeight: 720
  },
  {
    // 59
    storyNumber: 59,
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
  image: "/PSS%20success%20stories/059.png",
    imageWidth: 516,
    imageHeight: 713
  },
  {
    // 60
    storyNumber: 60,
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
  image: "/PSS%20success%20stories/060.png",
    imageWidth: 521,
    imageHeight: 722
  },
  {
    // 61
    storyNumber: 61,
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
  image: "/PSS%20success%20stories/061.png",
    imageWidth: 521,
    imageHeight: 713
  },
  {
    // 62
    storyNumber: 62,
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
  image: "/PSS%20success%20stories/062.png",
    imageWidth: 527,
    imageHeight: 720
  },
  {
    // 63
    storyNumber: 63,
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
  image: "/PSS%20success%20stories/063.png",
    imageWidth: 527,
    imageHeight: 717
  },
  {
    // 64
    storyNumber: 64,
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
  image: "/PSS%20success%20stories/064.png",
    imageWidth: 526,
    imageHeight: 723
  },
  {
    // 65
    storyNumber: 65,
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
  image: "/PSS%20success%20stories/065.png",
    imageWidth: 527,
    imageHeight: 718
  },
  {
    // 66
    storyNumber: 66,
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
  image: "/PSS%20success%20stories/066.png",
    imageWidth: 527,
    imageHeight: 726
  },
  {
    // 67
    storyNumber: 67,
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
  image: "/PSS%20success%20stories/067.png",
    imageWidth: 526,
    imageHeight: 720
  },
  {
    // 68
    storyNumber: 68,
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
  image: "/PSS%20success%20stories/068.png",
    imageWidth: 528,
    imageHeight: 726
  },
  {
    // 69
    storyNumber: 69,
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
  image: "/PSS%20success%20stories/069.png",
    imageWidth: 530,
    imageHeight: 722
  
  },
  {
    // 70
    storyNumber: 70,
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
  image: "/PSS%20success%20stories/070.png",
    imageWidth: 527,
    imageHeight: 722
  },
  {
    // 71
    storyNumber: 71,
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
  image: "/PSS%20success%20stories/071.png",
    imageWidth: 412,
    imageHeight: 572
  },
  {
    // 72
    storyNumber: 72,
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
  image: "/PSS%20success%20stories/072.png",
    imageWidth: 425,
    imageHeight: 582
  },
  {
    // 73
    storyNumber: 73,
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
  image: "/PSS%20success%20stories/073.png",
    imageWidth: 425,
    imageHeight: 577
  },
  {
    // 74
    storyNumber: 74,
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
  image: "/PSS%20success%20stories/074.png",
    imageWidth: 428,
    imageHeight: 577
  },
  {
    // 75
    storyNumber: 75,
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
  image: "/PSS%20success%20stories/075.png",
    imageWidth: 425,
    imageHeight: 576
  },
  {
    // 76
    storyNumber: 76,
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
  image: "/PSS%20success%20stories/076.png",
    imageWidth: 428,
    imageHeight: 581
  },
  {
    // 77
    storyNumber: 77,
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
  image: "/PSS%20success%20stories/077.png",
    imageWidth: 422,
    imageHeight: 576
  },
  {
    // 78
    storyNumber: 78,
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
  image: "/PSS%20success%20stories/078.png",
    imageWidth: 421,
    imageHeight: 578
  },
  {
    // 79
    storyNumber: 79,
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
  image: "/PSS%20success%20stories/079.png",
    imageWidth: 427,
    imageHeight: 577
  },
  {
    // 80
    storyNumber: 80,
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
  image: "/PSS%20success%20stories/080.png",
    imageWidth: 427,
    imageHeight: 586
  },
  {
    // 81
    storyNumber: 81,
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
  image: "/PSS%20success%20stories/081.png",
    imageWidth: 421,
    imageHeight: 572
  },
  {
    // 82
    storyNumber: 82,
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
  image: "/PSS%20success%20stories/082.png",
    imageWidth: 427,
    imageHeight: 581
  },
  {
    // 83
    storyNumber: 83,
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
  image: "/PSS%20success%20stories/083.png",
    imageWidth: 425,
    imageHeight: 575
  },
  {
    // 84
    storyNumber: 84,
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
  image: "/PSS%20success%20stories/084.png",
    imageWidth: 423,
    imageHeight: 581
  
  },
  {
    // 85
    storyNumber: 85,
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
  image: "/PSS%20success%20stories/085.png",
    imageWidth: 422,
    imageHeight: 573
  },
  {
    // 86
    storyNumber: 86,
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
  image: "/PSS%20success%20stories/086.png",
    imageWidth: 423,
    imageHeight: 581
  },
  {
    // 87
    storyNumber: 87,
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
  image: "/PSS%20success%20stories/087.png",
    imageWidth: 417,
    imageHeight: 573
  },
  {
    // 88
    storyNumber: 88,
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
  image: "/PSS%20success%20stories/088.png",
    imageWidth: 427,
    imageHeight: 581
  },
  {
    // 89
    storyNumber: 89,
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
  image: "/PSS%20success%20stories/089.png",
    imageWidth: 425,
    imageHeight: 576
  },
  {
    // 90
    storyNumber: 90,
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
  image: "/PSS%20success%20stories/090.png",
    imageWidth: 426,
    imageHeight: 581
  },
  {
    // 91
    storyNumber: 91,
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
  image: "/PSS%20success%20stories/091.png",
    imageWidth: 422,
    imageHeight: 573
  },
  {
    // 92
    storyNumber: 92,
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
  image: "/PSS%20success%20stories/092.png",
    imageWidth: 427,
    imageHeight: 581
  },
  {
    // 93
    storyNumber: 93,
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
  image: "/PSS%20success%20stories/093.png",
    imageWidth: 427,
    imageHeight: 581 
  },
  {
    // 94
    storyNumber: 94,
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
  image: "/PSS%20success%20stories/094.png",
    imageWidth: 425,
    imageHeight: 577
  },
  {
    // 95
    storyNumber: 95,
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
  image: "/PSS%20success%20stories/095.png",
    imageWidth: 427,
    imageHeight: 575
  },
  {
    // 96
    storyNumber: 96,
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
  image: "/PSS%20success%20stories/096.png",
    imageWidth: 425,
    imageHeight: 581
  },
  {
    // 97
    storyNumber: 97,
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
  image: "/PSS%20success%20stories/097.png",
    imageWidth: 431,
    imageHeight: 576
  },
  {
    // 98
    storyNumber: 98,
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
  image: "/PSS%20success%20stories/098.png",
    imageWidth: 427,
    imageHeight: 576
  },
  {
    // 99
    storyNumber: 99,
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
  image: "/PSS%20success%20stories/099.png",
    imageWidth: 426,
    imageHeight: 577
  },
  {
    // 100
    storyNumber: 100,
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
  image: "/PSS%20success%20stories/100.png",
    imageWidth: 427,
    imageHeight: 577
  },
  {
    // 101
    storyNumber: 101,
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
  image: "/PSS%20success%20stories/101.png",
    imageWidth: 428,
    imageHeight: 577
  },
{
    // 102
    storyNumber: 102,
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
  image: "/PSS%20success%20stories/102.png",
    imageWidth: 405,
    imageHeight: 547
  },
{
    // 103
    storyNumber: 103,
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
  image: "/PSS%20success%20stories/103.png",
    imageWidth: 408,
    imageHeight: 542
  },
{
    // 104
    storyNumber: 104,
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
  image: "/PSS%20success%20stories/104.png",
    imageWidth: 407,
    imageHeight: 550
  },
{
    // 105
    storyNumber: 105,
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
  image: "/PSS%20success%20stories/105.png",
    imageWidth: 405,
    imageHeight: 547
  },
{
    // 106
    storyNumber: 106,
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
  image: "/PSS%20success%20stories/106.png",
    imageWidth: 418,
    imageHeight: 570
  },
{
    // 107
    storyNumber: 107,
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
  image: "/PSS%20success%20stories/107.png",
    imageWidth: 403,
    imageHeight: 546
  },
{
    // 108
    storyNumber: 108,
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
  image: "/PSS%20success%20stories/108.png",
    imageWidth: 420,
    imageHeight: 570
  },
{
    // 109
    storyNumber: 109,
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
  image: "/PSS%20success%20stories/109.png",
    imageWidth: 405,
    imageHeight: 542
  },
{
    // 110
    storyNumber: 110,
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
  image: "/PSS%20success%20stories/110.png",
    imageWidth: 402,
    imageHeight: 541
  },
{
    // 111
    storyNumber: 111,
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
  image: "/PSS%20success%20stories/111.png",
    imageWidth: 425,
    imageHeight: 573
  },
{
    // 112
    storyNumber: 112,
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
  image: "/PSS%20success%20stories/112.png",
    imageWidth: 397,
    imageHeight: 542
  },
{
    // 113
    storyNumber: 113,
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
  image: "/PSS%20success%20stories/113.png",
    imageWidth: 425,
    imageHeight: 582
  },
{
    // 114
    storyNumber: 114,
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
  image: "/PSS%20success%20stories/114.png",
    imageWidth: 467,
    imageHeight: 641
  },
{
    // 115
    storyNumber: 115,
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
  image: "/PSS%20success%20stories/115.png",
    imageWidth: 480,
    imageHeight: 651
  },
{
    // 116
    storyNumber: 116,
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
  image: "/PSS%20success%20stories/116.png",
    imageWidth: 470,
    imageHeight: 637
  },
{
    // 117
    storyNumber: 117,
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
  image: "/PSS%20success%20stories/117.png",
    imageWidth: 472,
    imageHeight: 635
  }

];

const STORIES_PER_PAGE = 15;
const TOTAL_STORIES = stories.length;
const TOTAL_PAGES = Math.ceil(TOTAL_STORIES / STORIES_PER_PAGE);

type Story = (typeof stories)[number];

function parsePage(value: string | null): number {
  if (!value || !/^\d+$/.test(value)) return 1;
  const page = Number(value);
  if (!Number.isSafeInteger(page)) return 1;
  return Math.min(TOTAL_PAGES, Math.max(1, page));
}

function pageUrl(page: number): string {
  return page === 1 ? '/success-stories' : '/success-stories?page=' + page;
}

function StoryCard({ story, priority }: { story: Story; priority: boolean }) {
  const storyId = 'story-' + String(story.storyNumber).padStart(3, '0');
  const name = story.name.trim();
  const education = story.education.trim();

  // Values are transcribed from the original public success stories.
  // Family and salary fields are unchanged, and are excluded from supported
  // search snippets with data-nosnippet. This does not make them private.
  const fields = [
    { label: "Father's profession", value: story.fatherProfession, sensitive: true },
    { label: 'Joined PSS Trust', value: story.joinedYear },
    { label: 'Studied', value: story.studied },
    { label: 'Reported employer / organization', value: story.company },
    { label: 'Reported designation', value: story.designation },
    { label: 'Reported annual package', value: story.package, sensitive: true },
    { label: 'Siblings', value: story.siblings, sensitive: true },
    { label: 'Marital status', value: story.maritalStatus, sensitive: true },
  ].filter((field) => field.value.trim().length > 0);

  return (
    <article
      id={storyId}
      aria-labelledby={storyId + '-heading'}
      className="bg-white rounded-3xl overflow-hidden shadow-xl border border-slate-100 p-5 sm:p-6 lg:p-10 w-full scroll-mt-28"
    >
      <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6 lg:gap-12">
        <div className="w-full max-w-[280px] sm:max-w-[320px] shrink-0">
          <img
            src={story.image}
            alt={name + ' – PSS Trust student success story'}
            width={story.imageWidth}
            height={story.imageHeight}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={priority ? 'high' : 'auto'}
            className="w-full h-auto object-contain"
          />
        </div>

        <div className="flex-1 w-full min-w-0">
          <header className="mb-5 pb-4 border-b border-slate-100">
            <h2
              id={storyId + '-heading'}
              className="text-xl sm:text-2xl lg:text-3xl font-bold text-teal-900 break-words"
            >
              {name}
            </h2>
            {education && (
              <p className="mt-2 text-sm sm:text-base font-medium text-slate-600 break-words">
                {education}
              </p>
            )}
          </header>

          <dl className="space-y-3 text-slate-800 text-sm sm:text-base">
            {fields.map((field) => (
              <div
                key={field.label}
                data-nosnippet={field.sensitive ? '' : undefined}
                className="grid grid-cols-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] gap-1 sm:gap-3"
              >
                <dt className="font-semibold text-slate-700">{field.label}</dt>
                <dd className="min-w-0 break-words text-slate-600">{field.value.trim()}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  );
}

// Route-level SEO metadata is managed by App.tsx and vite.config.ts.
// Pagination uses real links so each result page is directly reachable
// and browser Back/Forward restores the selected page.
// The canonical URL remains /success-stories as configured in App.tsx.
export default function SuccessStories() {
  const [searchParams] = useSearchParams();
  const currentPage = parsePage(searchParams.get('page'));
  const startIndex = (currentPage - 1) * STORIES_PER_PAGE;
  const currentStories = stories.slice(startIndex, startIndex + STORIES_PER_PAGE);
  const previousPage = useRef(currentPage);

  // Content is available immediately; no simulated loading delay.
  useEffect(() => {
    if (previousPage.current !== currentPage) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      previousPage.current = currentPage;
    }
  }, [currentPage]);

  return (
    <div className="min-h-screen bg-white py-12 sm:py-16 lg:py-24 px-5 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <header className="text-center mb-10 lg:mb-14">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-teal-900 mb-5 tracking-tight">
            PSS Trust Student Success Stories
          </h1>
          <div aria-hidden="true" className="flex items-center justify-center gap-4 mb-6">
            <span className="h-1 w-12 sm:w-16 bg-orange-400 rounded-full" />
            <GraduationCap className="w-8 h-8 text-slate-900" />
            <span className="h-1 w-12 sm:w-16 bg-orange-400 rounded-full" />
          </div>
          <p className="text-sm sm:text-base lg:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
            Discover the educational and career journeys of students supported
            by Potukuchi Somasundara Social Welfare &amp; Charitable Trust
            (PSS Trust) in Hyderabad, Telangana. These stories document the
            trust’s work in education, mentoring and career guidance.
          </p>
          <p className="mt-4 text-xs sm:text-sm text-slate-500 max-w-3xl mx-auto leading-relaxed">
            Profiles reflect the trust’s published records. Employment, salary
            and other details may have changed since those records were prepared.
          </p>
          <p
            role="status"
            aria-live="polite"
            className="mt-6 text-sm font-semibold text-teal-800"
          >
            Showing {startIndex + 1}–{Math.min(startIndex + STORIES_PER_PAGE, TOTAL_STORIES)} of {TOTAL_STORIES} success stories
          </p>
        </header>

        <div className="space-y-8">
          {currentStories.map((story, index) => (
            <StoryCard
              key={story.storyNumber}
              story={story}
              priority={index === 0}
            />
          ))}
        </div>

        {/* SEO-friendly, shareable pagination with real anchor links. */}
        {TOTAL_PAGES > 1 && (
          <nav
            aria-label="Success stories pagination"
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mt-12 mb-10"
          >
            {currentPage > 1 ? (
              <Link
                to={pageUrl(currentPage - 1)}
                rel="prev"
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 rounded-xl font-semibold text-sm bg-teal-700 text-white hover:bg-teal-800"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 rounded-xl font-semibold text-sm bg-slate-100 text-slate-400"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                Previous
              </span>
            )}

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {Array.from({ length: TOTAL_PAGES }, (_, index) => index + 1).map((page) => (
                <Link
                  key={page}
                  to={pageUrl(page)}
                  aria-label={'Page ' + page}
                  aria-current={page === currentPage ? 'page' : undefined}
                  className={
                    'inline-flex w-9 h-9 sm:w-10 sm:h-10 items-center justify-center rounded-lg text-sm font-semibold transition-colors ' +
                    (page === currentPage
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-900')
                  }
                >
                  {page}
                </Link>
              ))}
            </div>

            {currentPage < TOTAL_PAGES ? (
              <Link
                to={pageUrl(currentPage + 1)}
                rel="next"
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 rounded-xl font-semibold text-sm bg-teal-700 text-white hover:bg-teal-800"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 rounded-xl font-semibold text-sm bg-slate-100 text-slate-400"
              >
                Next
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </span>
            )}

            <p className="w-full text-center text-sm text-slate-500 mt-1">
              Page {currentPage} of {TOTAL_PAGES}
            </p>
          </nav>
        )}

        {/* Existing call to action, now connected to real public routes. */}
        <section
          aria-labelledby="mission-heading"
          className="mt-8 bg-indigo-900 rounded-3xl p-7 sm:p-8 lg:p-16 text-center text-white shadow-xl relative overflow-hidden"
        >
          <div aria-hidden="true" className="absolute inset-0 opacity-10 pointer-events-none">
            <div className="absolute top-1/4 -left-20 w-96 h-96 bg-white rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-400 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10">
            <GraduationCap aria-hidden="true" className="w-12 h-12 lg:w-16 lg:h-16 mx-auto mb-6 text-emerald-400" />
            <h2 id="mission-heading" className="text-2xl lg:text-4xl font-bold mb-5">
              Join Our Mission of Transformation
            </h2>
            <p className="text-indigo-100 max-w-2xl mx-auto mb-8 text-sm sm:text-base lg:text-lg leading-relaxed">
              Learn about the trust’s educational support programs, or contact
              PSS Trust to ask how you can support students and help create
              more opportunities for education.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to="/contact-us"
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-white text-indigo-900 font-bold rounded-xl hover:bg-indigo-50 transition-colors shadow-lg"
              >
                Support a Student
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/our-impact"
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3 sm:py-4 bg-indigo-700 text-white font-bold rounded-xl hover:bg-indigo-600 transition-colors border border-indigo-500"
              >
                Learn About Our Impact
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
