import {
  LayoutDashboard,
  Users,
  GraduationCap,
  ClipboardList,
  ClipboardCheck,
  FileText,
  Calendar,
  UserCog,
  UserCheck,
  MessageSquare,
  ShieldCheck,
   Settings,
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
  student: [
    dashboard,
    cohorts,
    { label: 'Daily Logs', slug: 'logs', icon: ClipboardList },
    { label: 'Reports', slug: 'reports', icon: FileText },
    { label: 'Attendance', slug: 'attendance', icon: Calendar },
    profile,
  ],
  mentor: [
    dashboard,
    cohorts,
    { label: 'My Students', slug: 'students', icon: GraduationCap },
    { label: 'Review Logs', slug: 'reviews', icon: ClipboardCheck },
    { label: 'Messages', slug: 'messages', icon: MessageSquare },
    profile,
  ],
  guide: [
    dashboard,
    cohorts,
    { label: 'Assigned Students', slug: 'students', icon: GraduationCap },
    { label: 'Evaluations', slug: 'evaluations', icon: ClipboardCheck },
    { label: 'Reports', slug: 'reports', icon: FileText },
    profile,
  ],
  supervisor: [
    dashboard,
    cohorts,
    { label: 'Students', slug: 'students', icon: GraduationCap },
    { label: 'Mentors', slug: 'mentors', icon: UserCheck },
    { label: 'Guides', slug: 'guides', icon: Users },
    { label: 'Reports', slug: 'reports', icon: FileText },
    profile,
  ],
  admin: [
    dashboard,
    cohorts,
    { label: 'Users', slug: 'users', icon: Users },
    { label: 'Assignments', slug: 'assignments', icon: ClipboardList },
    { label: 'Reports', slug: 'reports', icon: FileText },
    { label: 'Settings', slug: 'settings', icon: Settings },
  ],
  superadmin: [
    dashboard,
    cohorts,
    { label: 'Admins', slug: 'admins', icon: ShieldCheck },
    { label: 'All Users', slug: 'users', icon: Users },
    { label: 'Audit Logs', slug: 'audit', icon: FileText },
    { label: 'Settings', slug: 'settings', icon: Settings },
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