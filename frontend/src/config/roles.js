import {
  LayoutDashboard,
  Users,
  UserCog,
  ShieldCheck,
  Layers,
} from 'lucide-react';

export const ROLE_LABELS = {
  student: 'Student',
  mentor: 'Mentor',
  guide: 'Guide',
  supervisor: 'Supervisor',
  admin: 'Admin',
  superadmin: 'Super Admin',
};

const dashboard = { label: 'Dashboard', slug: '', icon: LayoutDashboard };
const profile = { label: 'Profile', slug: 'profile', icon: UserCog };
const cohorts = { label: 'Cohorts', slug: 'cohorts', icon: Layers };

// slug = URL part after /<role>/   ('' = the dashboard home)
export const NAV = {
  student: [dashboard, cohorts, profile],
  mentor: [dashboard, cohorts, profile],
  guide: [dashboard, cohorts, profile],
  supervisor: [dashboard, cohorts, profile],
  admin: [dashboard, cohorts, { label: 'Users', slug: 'users', icon: Users }],
  superadmin: [
    dashboard,
    cohorts,
    { label: 'Admins', slug: 'admins', icon: ShieldCheck },
    { label: 'All Users', slug: 'users', icon: Users },
  ],
};

// 4 stat cards on each role's dashboard home (values are placeholders for now)
export const STATS = {
  student: ['Logs submitted', 'Pending reviews', 'Attendance %', 'Reports'],
  mentor: ['Students', 'Logs to review', 'Messages', 'Approved'],
  guide: ['Assigned students', 'Evaluations due', 'Reports', 'Completed'],
  supervisor: ['Students', 'Mentors', 'Guides', 'Open issues'],
  admin: ['Total users', 'Active today', 'Unassigned', 'Reports'],
  superadmin: ['Admins', 'Total users', 'Activity today', 'System alerts'],
};