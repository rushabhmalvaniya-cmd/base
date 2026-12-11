import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, FileSpreadsheet, Pencil, UserCog, UserMinus, UserPlus, X } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { useBreadcrumbLabel } from '@/context/BreadcrumbContext';
import DataTable from '@/components/DataTable';
import useServerTable from '@/hooks/useServerTable';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import CohortForm from '@/components/cohorts/CohortForm';
import ImportStudentsDialog from '@/components/cohorts/ImportStudentsDialog';
import CopyMembersDialog from '@/components/cohorts/CopyMembersDialog';
import PodsSummary from '@/components/projects/PodsSummary';
import MemberDialog from '@/components/cohorts/MemberDialog';
import { useAuth } from '@/context/AuthContext';
import { FEATURE_GROUPS } from '@/config/cohort';
import { ROLE_LABELS } from '@/config/roles';
import { addCohortMembers, getCohort, removeCohortMember } from '@/services/apis/cohortService';
import { searchUsers } from '@/services/apis/userService';
import { cohortTypeShort } from '@/config/cohort';

const ORDER = { supervisor: 0, guide: 1, mentor: 2, student: 3 };
const STAFF = ['mentor', 'guide', 'supervisor'];
const dash = (v) => v || '—';

// const MemberRow = memo(function MemberRow({ m, isAdmin, onEdit, onRemove }) {
//   const student = m.role === 'student';
//   const withdrawn = student && m.status === 'withdrawn';
//   return (
//     <tr className={`border-b last:border-0 ${withdrawn ? 'opacity-60' : ''}`}>
//       <td className="px-3 py-2 font-medium">{m.name}</td>
//       <td className="px-3 py-2 text-muted-foreground">{m.email}</td>
//       <td className="px-3 py-2">{ROLE_LABELS[m.role] ?? m.role}</td>
//       <td className="px-3 py-2">{student ? dash(m.enrollmentNo) : '—'}</td>
//       <td className="px-3 py-2">{student ? dash(m.semester) : '—'}</td>
//       <td className="px-3 py-2">{student ? dash(m.division) : '—'}</td>
//       <td className="px-3 py-2">{student ? dash(m.rollNumber) : '—'}</td>
//       <td className="px-3 py-2">
//         {student ? (
//           <span
//             title={m.statusNote || undefined}
//             className={`rounded-full px-2 py-0.5 text-xs ${
//               withdrawn ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
//             }`}
//           >
//             {withdrawn ? 'Withdrawn' : 'Active'}
//           </span>
//         ) : (
//           '—'
//         )}
//       </td>
//       {isAdmin && (
//         <td className="px-3 py-2 text-right whitespace-nowrap">
//           <Button
//             variant="ghost"
//             size="icon-sm"
//             title={student ? 'Edit semester, division, roll, status' : 'Change role in this cohort'}
//             aria-label="Edit member"
//             onClick={() => onEdit(m)}
//           >
//             <UserCog />
//           </Button>
//           <Button
//             variant="ghost"
//             size="icon-sm"
//             title="Remove from cohort"
//             aria-label="Remove from cohort"
//             onClick={() => onRemove(m)}
//           >
//             <UserMinus />
//           </Button>
//         </td>
//       )}
//     </tr>
//   );
// });

function AddMembers({ cohort, onChanged }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [note, setNote] = useState('');
  const [roleOf, setRoleOf] = useState({}); // userId -> chosen cohort role (staff only)

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const { data } = await searchUsers(term, { signal: ctrl.signal });
        setResults(data.users);
      } catch (err) {
        if (err.code !== 'ERR_CANCELED') setResults([]);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const memberIds = new Set(cohort.members.map((m) => m.userId));

  const isStaff = (u) => u.role !== 'student';
  const pickedRole = (u) =>
    roleOf[u.id] || (cohort.staffRoles.includes(u.role) ? u.role : cohort.staffRoles[0]);

  const add = async (u) => {
    setNote('');
    try {
      const { data } = await addCohortMembers(cohort.id, [u.id], isStaff(u) ? pickedRole(u) : undefined);
      if (data.skipped?.length) setNote(data.skipped[0].reason);
      await onChanged();
    } catch (err) {
      setNote(err.response?.data?.message || 'Could not add user');
      throw err;
    }
  };

  return (
    <div className="space-y-2">
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a user by name or email to add…" />
      {note && <p className="text-xs text-destructive">{note}</p>}
      {results.length > 0 && (
        <ul className="divide-y rounded-lg border">
          {results.map((u) => {
            const isMember = memberIds.has(u.id);
            const allowed = u.role === 'student' || STAFF.includes(u.role);
            const blockedText = isMember
              ? 'Already in cohort'
              : !allowed
                ? 'Admins cannot join cohorts'
                : null;
            const roleItems = cohort.staffRoles.map((r) => ({ value: r, label: ROLE_LABELS[r] }));
            return (
              <li key={u.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{u.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {u.email} · {ROLE_LABELS[u.role] ?? u.role}
                  </p>
                </div>
                {blockedText ? (
                  <span className="shrink-0 text-xs text-muted-foreground">{blockedText}</span>
                ) : (
                               <div className="flex shrink-0 items-center gap-2">
                    {isStaff(u) && (
                      <Select
                        items={roleItems}
                        value={pickedRole(u)}
                        onValueChange={(v) => setRoleOf((r) => ({ ...r, [u.id]: v }))}
                      >
                        <SelectTrigger size="sm" aria-label="Role in this cohort">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {roleItems.map((o) => (
                            <SelectItem key={o.value} value={o.value}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    <Button size="sm" variant="outline" onClick={() => add(u)} successText="Added">
                      <UserPlus data-icon="inline-start" />
                      Add
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function CohortDetail() {
  const { cohortId } = useParams();
  const { user } = useAuth();
  const isAdmin = ['admin', 'superadmin'].includes(user.role);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await getCohort(cohortId);
      setData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load cohort');
      throw err;
    }
  }, [cohortId]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  useBreadcrumbLabel(cohortId, data?.cohort.name);

  const members = useMemo(
    () =>
      data
        ? [...data.cohort.members].sort(
            (a, b) => ORDER[a.role] - ORDER[b.role] || a.name.localeCompare(b.name)
          )
        : [],
    [data]
  );
  const activeStudents = useMemo(
    () => members.filter((m) => m.role === 'student' && m.status !== 'withdrawn').length,
    [members]
  );

  const remove = useCallback(
    async (m) => {
      if (!window.confirm(`Remove ${m.name} from this cohort? (Use Edit > Withdrawn to keep their history.)`)) return;
      await removeCohortMember(cohortId, m.userId);
      await load();
    },
    [cohortId, load]
  );

  // members are already loaded, so the "fetcher" searches / sorts / pages them in memory
  const membersRef = useRef(members);
  membersRef.current = members;

  const fetchMembers = useCallback(async ({ q, sortBy, order, page, limit }) => {
    const term = (q || '').toLowerCase();
    let list = membersRef.current;
    if (term) {
      list = list.filter((m) =>
        [m.name, m.email, m.enrollmentNo, m.division, m.rollNumber].some((v) =>
          String(v ?? '').toLowerCase().includes(term)
        )
      );
    }
    if (sortBy) {
      const get = (m) => (sortBy === 'role' ? ORDER[m.role] : m[sortBy]);
      list = [...list].sort((a, b) => {
        const c = String(get(a) ?? '').localeCompare(String(get(b) ?? ''), undefined, { numeric: true });
        return order === 'asc' ? c : -c;
      });
    }
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const p = Math.min(page, totalPages);
    return { data: { rows: list.slice((p - 1) * limit, p * limit), total, totalPages, page: p } };
  }, []);

  const memberTable = useServerTable({
    fetcher: fetchMembers,
    defaults: { limit: 10 },
    pageSizes: [10, 25, 50, 100],
  });

  // after add / edit / remove the members change, so refresh the table view
  useEffect(() => {
    memberTable.reload().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members]);

  const back = (
    <Link to={`/${user.role}/cohorts`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
      <ArrowLeft data-icon="inline-start" />
      Back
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
  const isStudent = !isAdmin && myRole === 'student';

  const memberColumns = [
    { key: 'name', header: 'Name', sortable: true, cell: (m) => <span className="font-medium">{m.name}</span> },
    { key: 'email', header: 'Email', sortable: true, cell: (m) => <span className="text-muted-foreground">{m.email}</span> },
    { key: 'role', header: 'Role', sortable: true, cell: (m) => ROLE_LABELS[m.role] ?? m.role },
    { key: 'enrollmentNo', header: 'Enrollment', cell: (m) => (m.role === 'student' ? dash(m.enrollmentNo) : '—') },
    { key: 'semester', header: 'Sem', cell: (m) => (m.role === 'student' ? dash(m.semester) : '—') },
    { key: 'division', header: 'Div', cell: (m) => (m.role === 'student' ? dash(m.division) : '—') },
    { key: 'rollNumber', header: 'Roll', cell: (m) => (m.role === 'student' ? dash(m.rollNumber) : '—') },
    {
      key: 'status',
      header: 'Status',
      cell: (m) => {
        if (m.role !== 'student') return '—';
        const withdrawn = m.status === 'withdrawn';
        return (
          <span
            title={m.statusNote || undefined}
            className={`rounded-full px-2 py-0.5 text-xs whitespace-nowrap ${
              withdrawn ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
            }`}
          >
            {withdrawn ? 'Withdrawn' : 'Active'}
          </span>
        );
      },
    },
  ];

  const memberActions = [
    { label: 'Edit member', icon: UserCog, onClick: (m) => setEditingMember(m) },
    { label: 'Remove from cohort', icon: UserMinus, variant: 'destructive', onClick: (m) => remove(m) },
  ];

  const subtitle = [
    cohortTypeShort(cohort.type),
    cohort.program,
    cohort.semester && `Sem ${cohort.semester}`,
    cohort.academicYear,
    cohort.description,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="space-y-6">
      <PageHeader
        title={cohort.name}
        description={subtitle || undefined}
        actions={
          <>
            {back}
            {isAdmin && (
              <>
                <Button size="sm" variant="outline" onClick={() => setCopyOpen(true)}>
                  <Copy data-icon="inline-start" />
                  Copy members
                </Button>
                <Button size="sm" variant="outline" onClick={() => setImportOpen(true)}>
                  <FileSpreadsheet data-icon="inline-start" />
                  Import students
                </Button>
                <Button size="sm" onClick={() => setEditOpen(true)}>
                  <Pencil data-icon="inline-start" />
                  Edit
                </Button>
              </>
            )}
          </>
        }
      />

      {myRole && (
        <p className="text-sm text-muted-foreground">
          You are in this cohort as <span className="font-medium text-foreground">{ROLE_LABELS[myRole]}</span>.
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tools in this cohort</CardTitle>
          <CardDescription>Marks, discussion and the other modules switch on from here.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-3">
          {FEATURE_GROUPS.map((g) => (
            <div key={g.title} className="space-y-2">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.title}</p>
              <ul className="space-y-1.5 text-sm">
                {g.items.map((f) => {
                  const on = !!cohort.features?.[f.key];
                  return (
                    <li key={f.key} className={`flex items-center gap-2 ${on ? '' : 'text-muted-foreground'}`}>
                      {on ? <Check className="size-4 text-primary" /> : <X className="size-4" />}
                      {f.label}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>

      {!isStudent && (
        <section className="space-y-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              Members
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {members.length}
              </span>
            </h2>
            <p className="text-sm text-muted-foreground">
              {activeStudents} active students · Staff types enabled:{' '}
              {cohort.staffRoles.map((r) => ROLE_LABELS[r]).join(', ')}
            </p>
          </div>

          <DataTable
            toolbarRight={
              isAdmin && (
                <Button className="w-full sm:w-auto" onClick={() => setAddOpen(true)}>
                  <UserPlus data-icon="inline-start" />
                  Add member
                </Button>
              )
            }
            table={{ ...memberTable, reload: load }}
            columns={memberColumns}
            rowKey="userId"
            rowActions={isAdmin ? memberActions : undefined}
            actionsHeader=""
            actionsWidth={96}
            searchPlaceholder="Search members…"
            emptyText="No members yet."
          />
        </section>
      )}

      {cohort.features?.projects && <PodsSummary cohort={cohort} myRole={myRole} isAdmin={isAdmin} />}

      {isAdmin && (
            <>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Add member</DialogTitle>
                <DialogDescription>
                  Search any user by name or email. You can add several without closing this.
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-[60vh] overflow-y-auto pr-1">
                <AddMembers cohort={cohort} onChanged={load} />
              </div>
            </DialogContent>
          </Dialog>

          <CohortForm open={editOpen} onOpenChange={setEditOpen} cohort={cohort} onSaved={load} />
          <ImportStudentsDialog
            open={importOpen}
            onOpenChange={setImportOpen}
            cohort={cohort}
            onDone={() => load().catch(() => {})}
          />
            <CopyMembersDialog
            open={copyOpen}
            onOpenChange={setCopyOpen}
            cohort={cohort}
            onDone={() => load().catch(() => {})}
          />
          <MemberDialog
            open={!!editingMember}
            onOpenChange={(o) => !o && setEditingMember(null)}
            cohortId={cohort.id}
            member={editingMember}
            staffRoles={cohort.staffRoles}
            onSaved={load}
          />
        </>
      )}
    </div>
  );
}