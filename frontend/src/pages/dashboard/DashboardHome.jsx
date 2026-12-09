import { useAuth } from '@/context/AuthContext';
import { STATS, ROLE_LABELS } from '@/config/roles';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardHome() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight">Welcome, {user.name}</h2>
        <p className="text-sm text-muted-foreground">{ROLE_LABELS[user.role]} dashboard</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS[user.role].map((label) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl">0</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
          <CardDescription>Nothing here yet.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Replace this block with real data for each role.
        </CardContent>
      </Card>
    </div>
  );
}