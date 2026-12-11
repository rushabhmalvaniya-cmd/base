import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { getProjects } from '@/services/apis/projectService';

const Stat = ({ label, value, warn }) => (
  <div className="rounded-md border bg-muted/30 px-3 py-2">
    <p className={`text-lg leading-none font-semibold ${warn ? 'text-destructive' : ''}`}>{value}</p>
    <p className="mt-1 text-xs text-muted-foreground">{label}</p>
  </div>
);

export default function PodsSummary({ cohort, myRole, isAdmin }) {
  const { user } = useAuth();
  const isStaff = isAdmin || (!!myRole && myRole !== 'student');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  const podMin = cohort.podMin ?? 1;
  const podMax = cohort.podMax ?? 5;
  const formOpen = cohort.podFormOpen !== false;

  useEffect(() => {
    const ctrl = new AbortController();
    getProjects(cohort.id, { signal: ctrl.signal })
      .then(({ data }) => setItems(data.projects))
      .catch((err) => {
        if (err.code !== 'ERR_CANCELED') setError(err.response?.data?.message || 'Could not load pods');
      });
    return () => ctrl.abort();
  }, [cohort.id]);

  const stats = useMemo(() => {
    if (!items) return null;
    const active = cohort.members.filter((m) => m.role === 'student' && m.status !== 'withdrawn');
    const inPod = new Set(items.flatMap((p) => p.members.map((m) => m.userId)));
    const withoutPod = active.filter((m) => !inPod.has(m.userId)).length;
    const badSize = items.filter((p) => p.members.length < podMin || p.members.length > podMax).length;
    return { pods: items.length, active: active.length, inPod: active.length - withoutPod, withoutPod, badSize };
  }, [items, cohort.members, podMin, podMax]);

  const link = `/${user.role}/cohorts/${cohort.id}/pods`;
  const open = (
    <Link to={link} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
      {isStaff ? 'Manage pods' : 'Open pods'}
      <ArrowRight data-icon="inline-end" />
    </Link>
  );

  if (error) {
    return (
      <Alert variant="destructive">
        <Users />
        <AlertTitle>Pods</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }
  if (!stats) return <p className="text-sm text-muted-foreground">Loading pods…</p>;

  // student view: just their own pod
  if (!isStaff) {
    const mine = items[0];
    return (
      <Alert>
        <Users />
        <AlertTitle>{mine ? `Your pod: ${mine.title}` : 'You are not in a pod yet'}</AlertTitle>
        <AlertDescription>
          <p>
            {mine
              ? `With ${mine.members.map((m) => m.name).join(', ') || 'no one yet'}.`
              : formOpen
                ? 'The pod form is open. Create yours from the pods page.'
                : 'Pod creation is closed right now.'}
          </p>
          <div className="mt-3">{open}</div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert>
      <Users />
      <AlertTitle>
        {stats.pods} {stats.pods === 1 ? 'pod' : 'pods'} created · pod form {formOpen ? 'open' : 'closed'}
      </AlertTitle>
      <AlertDescription>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Pods" value={stats.pods} />
          <Stat label="Students in a pod" value={`${stats.inPod} / ${stats.active}`} />
          <Stat label="Without a pod" value={stats.withoutPod} warn={stats.withoutPod > 0} />
          <Stat label={`Outside ${podMin}–${podMax} size`} value={stats.badSize} warn={stats.badSize > 0} />
        </div>
        <div className="mt-3">{open}</div>
      </AlertDescription>
    </Alert>
  );
}