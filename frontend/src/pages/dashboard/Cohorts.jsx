import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import DataTable, { FilterSelect } from '@/components/DataTable';
import useServerTable from '@/hooks/useServerTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import CohortForm from '@/components/cohorts/CohortForm';
import FeatureBadges from '@/components/cohorts/FeatureBadges';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/config/roles';
import { deleteCohort, getCohorts, getMyCohorts } from '@/services/apis/cohortService';
import { cohortTypeShort } from '@/config/cohort';

const Chips = ({ roles = [] }) => (
  <div className="flex flex-wrap gap-1">
    {roles.map((r) => (
      <span key={r} className="rounded-full bg-muted px-2 py-0.5 text-xs whitespace-nowrap">
        {ROLE_LABELS[r] ?? r}
      </span>
    ))}
  </div>
);

function AdminCohorts() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const table = useServerTable({
    fetcher: getCohorts,
    filterKeys: ['status'],
    defaults: { sortBy: 'createdAt', order: 'desc' },
  });

  const open = (cohort) => {
    setEditing(cohort);
    setFormOpen(true);
  };

  const columns = [
    {
      key: 'name',
      header: 'Cohort',
      sortable: true,
      cell: (c) => (
        <Link
          to={`/${user.role}/cohorts/${c.id}`}
          className="flex min-w-[10rem] flex-wrap items-center gap-x-2 gap-y-1 font-medium hover:underline"
        >
          <span className="break-words">{c.name}</span>
          {c.academicYear && <span className="text-xs text-muted-foreground">{c.academicYear}</span>}
          {cohortTypeShort(c.type) && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">{cohortTypeShort(c.type)}</span>
          )}
        </Link>
      ),
    },
    { key: 'staff', header: 'Staff', cell: (c) => <Chips roles={c.staffRoles} /> },
    { key: 'students', header: 'Students', cell: (c) => c.studentCount },
    { key: 'members', header: 'Members', cell: (c) => c.memberCount },
    {
      key: 'tools',
      header: 'Tools',
      cell: (c) => (
        <span className="whitespace-nowrap">
          {Object.values(c.features ?? {}).filter(Boolean).length} enabled
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (c) => (
        <span
            className={`rounded-full px-2 py-0.5 text-xs whitespace-nowrap ${
            c.status === 'active' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
          }`}
        >
          {c.status === 'active' ? 'Active' : 'Archived'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      cell: (c) => (
        <span className="whitespace-nowrap text-muted-foreground">{new Date(c.createdAt).toLocaleDateString()}</span>
      ),
    },
  ];

  const rowActions = [
    { label: 'Open', icon: Eye, onClick: (c) => navigate(`/${user.role}/cohorts/${c.id}`) },
    { label: 'Edit', icon: Pencil, onClick: (c) => open(c) },
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'destructive',
      confirm: 'Delete this cohort? Members stay as users but leave the cohort.',
      onClick: async (c, t) => {
        await deleteCohort(c.id);
        await t.reload();
      },
    },
  ];

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader
        title="Cohorts"
        description={`${table.total.toLocaleString()} ${table.total === 1 ? 'cohort' : 'cohorts'} found`}
      />
      <DataTable
        // table={table}
                table={table}
        columns={columns}
        rowActions={rowActions}
        actionsWidth={120}
        searchPlaceholder="Search cohort name…"
        emptyText="No cohorts yet. Create the first one."
        filters={
          <FilterSelect
            className="w-full sm:w-auto"
            label="Statuses"
            value={table.filters.status}
            onChange={(v) => table.setFilter('status', v)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
        }
        toolbarRight={
              <Button className="w-full sm:w-auto" onClick={() => open(null)}>
            <Plus data-icon="inline-start" />
            New cohort
          </Button>
        }
      />
      <CohortForm open={formOpen} onOpenChange={setFormOpen} cohort={editing} onSaved={() => table.reload()} />
    </div>
  );
}

function MyCohorts() {
  const { user } = useAuth();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    getMyCohorts({ signal: ctrl.signal })
      .then((res) => setRows(res.data.rows))
      .catch((err) => {
        if (err.code === 'ERR_CANCELED') return;
        setError(err.response?.data?.message || 'Could not load cohorts');
      });
    return () => ctrl.abort();
  }, []);

  return (
    <div className="min-w-0 space-y-4">
      <PageHeader title="My cohorts" description="Groups you are part of" />
      {error && <p className="text-sm text-destructive">{error}</p>}
      {rows && rows.length === 0 && (
        <p className="text-sm text-muted-foreground">You are not in any cohort yet.</p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(rows ?? []).map((c) => (
          <Link key={c.id} to={`/${user.role}/cohorts/${c.id}`} className="min-w-0">
            <Card className="h-full min-w-0 transition-colors hover:bg-muted/40">
              <CardHeader>
                <CardTitle className="break-words">{c.name}</CardTitle>
                <CardDescription>
                  {[c.academicYear, `${c.studentCount} students`, `${c.memberCount} members`]
                    .filter(Boolean)
                    .join(' · ')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {c.description && <p className="line-clamp-2 text-sm text-muted-foreground">{c.description}</p>}
                <Chips roles={c.staffRoles} />
                <FeatureBadges features={c.features} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Cohorts() {
  const { user } = useAuth();
  return ['admin', 'superadmin'].includes(user.role) ? <AdminCohorts /> : <MyCohorts />;
}