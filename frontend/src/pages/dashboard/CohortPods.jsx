import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { useBreadcrumbLabel } from '@/context/BreadcrumbContext';
import { buttonVariants } from '@/components/ui/button';
import ProjectsSection from '@/components/projects/ProjectsSection';
import { useAuth } from '@/context/AuthContext';
import { getCohort } from '@/services/apis/cohortService';

export default function CohortPods() {
  const { cohortId } = useParams();
  const { user } = useAuth();
  const isAdmin = ['admin', 'superadmin'].includes(user.role);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    getCohort(cohortId, { signal: ctrl.signal })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.code !== 'ERR_CANCELED') setError(err.response?.data?.message || 'Could not load cohort');
      });
    return () => ctrl.abort();
  }, [cohortId]);

  useBreadcrumbLabel(cohortId, data?.cohort.name);

  const back = (
    <Link to={`/${user.role}/cohorts/${cohortId}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
      <ArrowLeft data-icon="inline-start" />
      Back to cohort
    </Link>
  );

  if (error) {
    return (
      <div className="space-y-4">
        {back}
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }
  if (!data) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const { cohort, myRole } = data;

  return (
    <div className="space-y-6">
      <PageHeader title={cohort.name} description="Pods in this cohort" actions={back} />
      {cohort.features?.projects ? (
        <ProjectsSection cohort={cohort} myRole={myRole} isAdmin={isAdmin} />
      ) : (
        <p className="text-sm text-muted-foreground">Pods are not switched on for this cohort.</p>
      )}
    </div>
  );
}