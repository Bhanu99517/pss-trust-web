export const dashboardPaths = {
  students: 'Students',
  applications: 'Fee-Applications',
  attendance: 'Todays-Attendance',
  notices: 'Notices',
  incharges: 'Manage-Incharges',
  branches: 'Branches',
  'signup-code': 'Signup-Code',
} as const;

export const inchargeSections = ['students', 'applications', 'attendance', 'notices'] as const;
export const chairmanSections = [...inchargeSections, 'incharges', 'branches', 'signup-code'] as const;
export type InchargeSection = typeof inchargeSections[number];
export type ChairmanSection = typeof chairmanSections[number];
