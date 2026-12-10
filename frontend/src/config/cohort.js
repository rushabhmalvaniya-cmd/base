export const STAFF_ROLE_OPTIONS = [
  { value: 'mentor', label: 'Mentor', hint: 'Day-to-day support, reviews student work' },
  { value: 'guide', label: 'Guide', hint: 'Academic / research guidance and evaluation' },
  { value: 'supervisor', label: 'Supervisor', hint: 'Oversees students, mentors and guides' },
];

// keys must match FEATURE_DEFAULTS in backend/models/Cohort.js
export const FEATURE_GROUPS = [
  {
    title: 'Evaluation',
    items: [
      { key: 'grading', label: 'Marks & grading', hint: 'Staff can give marks to students' },
      { key: 'rubrics', label: 'Rubrics', hint: 'Score work against defined criteria' },
      { key: 'review', label: 'Review & feedback', hint: 'Written reviews, e.g. research methodology review' },
      { key: 'peerReview', label: 'Peer review', hint: 'Students review each other' },
      { key: 'viva', label: 'Viva / presentation', hint: 'Record oral exam or presentation marks' },
    ],
  },
  {
    title: 'Collaboration',
    items: [
      { key: 'discussion', label: 'Discussion', hint: 'Cohort discussion threads' },
      { key: 'announcements', label: 'Announcements', hint: 'Staff can post notices' },
    ],
  },
  {
    title: 'Work & progress',
    items: [
      { key: 'projects', label: 'User-defined projects', hint: 'Students / staff define their own projects' },
      { key: 'submissions', label: 'Submissions', hint: 'Reports, assignments, file uploads' },
      { key: 'milestones', label: 'Milestones', hint: 'Track progress stages and deadlines' },
      { key: 'attendance', label: 'Attendance', hint: 'Mark presence for sessions' },
    ],
  },
];
// cohort purpose: add a new type here AND in models/Cohort.js + cohortController COHORT_TYPES
export const COHORT_TYPES = [
  { value: 'general', label: 'General', short: '' },
  { value: 'udp', label: 'User-defined projects (UDP)', short: 'UDP' },
  { value: 'rm', label: 'Research methodology (RM)', short: 'RM' },
];

export const cohortTypeShort = (v) => COHORT_TYPES.find((t) => t.value === v)?.short ?? '';

export const ALL_FEATURES = FEATURE_GROUPS.flatMap((g) => g.items);

export const defaultFeatures = () =>
  Object.fromEntries(ALL_FEATURES.map((f) => [f.key, ['discussion', 'announcements'].includes(f.key)]));