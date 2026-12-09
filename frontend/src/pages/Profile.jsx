import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ROLE_LABELS } from '@/config/roles';

export default function Profile() {
  const { user } = useAuth();

  // Initialize theme from <html> class or localStorage
  const [isDark, setIsDark] = useState(() =>
    typeof window !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  // Basic student details list (falls back cleanly if fields are optional)
  const studentDetails = [
    { label: 'Full Name', value: user?.name || '—' },
    { label: 'Email Address', value: user?.email || '—' },
    { label: 'Role', value: ROLE_LABELS[user?.role] || user?.role || 'Student' },
    { label: 'Student ID', value: user?.studentId || user?.id || '—' },
    { label: 'Department', value: user?.department || '—' },
    { label: 'Batch / Year', value: user?.batch || '—' },
    { label: 'Phone', value: user?.phone || '—' },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-6">
      {/* Header + Dark/Light Mode Switch */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
          <p className="text-sm text-muted-foreground">
            Account details and appearance preferences
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsDark((prev) => !prev)}
          className="gap-2"
        >
          {isDark ? (
            <>
              <Sun className="h-4 w-4" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" />
              <span>Dark Mode</span>
            </>
          )}
        </Button>
      </div>

      {/* Student Data List View */}
      <Card className="shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-medium">
            Student Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <dl className="divide-y divide-border">
            {studentDetails.map((item) => (
              <div
                key={item.label}
                className="flex flex-col justify-between gap-1 px-6 py-3.5 sm:flex-row sm:items-center"
              >
                <dt className="text-sm text-muted-foreground">{item.label}</dt>
                <dd className="text-sm font-medium text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}