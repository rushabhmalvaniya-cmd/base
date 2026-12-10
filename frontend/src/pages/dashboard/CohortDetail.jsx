import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Copy, FileSpreadsheet, Minus, Pencil, UserCog, UserMinus, UserPlus,X } from 'lucide-react';import PageHeader from '@/components/PageHeader';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import CohortForm from '@/components/cohorts/CohortForm';
import ImportStudentsDialog from '@/components/cohorts/ImportStudentsDialog';
import CopyMembersDialog from '@/components/cohorts/CopyMembersDialog';
import ProjectsSection from '@/components/projects/ProjectsSection';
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
  const members = [...cohort.members].sort(
    (a, b) => ORDER[a.role] - ORDER[b.role] || a.name.localeCompare(b.name)
  );
  const activeStudents = members.filter((m) => m.role === 'student' && m.status !== 'withdrawn').length;

  const remove = async (m) => {
    if (!window.confirm(`Remove ${m.name} from this cohort? (Use Edit > Withdrawn to keep their history.)`)) return;
    await removeCohortMember(cohort.id, m.userId);
    await load();
  };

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

      <Card className={isStudent ? 'hidden' : undefined}>
        <CardHeader>
          <CardTitle>Members ({members.length})</CardTitle>
          <CardDescription>
            {activeStudents} active students · Staff types enabled:{' '}
            {cohort.staffRoles.map((r) => ROLE_LABELS[r]).join(', ')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAdmin && <AddMembers cohort={cohort} onChanged={load} />}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-max text-sm">
              <thead className="border-b bg-muted text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium">Enrollment</th>
                  <th className="px-3 py-2 font-medium">Sem</th>
                  <th className="px-3 py-2 font-medium">Div</th>
                  <th className="px-3 py-2 font-medium">Roll</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  {isAdmin && <th className="px-3 py-2" />}
                </tr>
              </thead>
              <tbody>
                {members.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">
                      No members yet.
                    </td>
                  </tr>
                )}
                {members.map((m) => {
                  const student = m.role === 'student';
                  const withdrawn = student && m.status === 'withdrawn';
                  return (
                    <tr key={m.userId} className={`border-b last:border-0 ${withdrawn ? 'opacity-60' : ''}`}>
                      <td className="px-3 py-2 font-medium">{m.name}</td>
                      <td className="px-3 py-2 text-muted-foreground">{m.email}</td>
                      <td className="px-3 py-2">{ROLE_LABELS[m.role] ?? m.role}</td>
                      <td className="px-3 py-2">{student ? dash(m.enrollmentNo) : '—'}</td>
                      <td className="px-3 py-2">{student ? dash(m.semester) : '—'}</td>
                      <td className="px-3 py-2">{student ? dash(m.division) : '—'}</td>
                      <td className="px-3 py-2">{student ? dash(m.rollNumber) : '—'}</td>
                      <td className="px-3 py-2">
                        {student ? (
                          <span
                            title={m.statusNote || undefined}
                            className={`rounded-full px-2 py-0.5 text-xs ${
                              withdrawn ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
                            }`}
                          >
                            {withdrawn ? 'Withdrawn' : 'Active'}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      {isAdmin && (
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title={student ? 'Edit semester, division, roll, status' : 'Change role in this cohort'}
                            aria-label="Edit member"
                            onClick={() => setEditingMember(m)}
                          >
                            <UserCog />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            title="Remove from cohort"
                            aria-label="Remove from cohort"
                            onClick={() => remove(m)}
                          >
                            <UserMinus />
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

    {cohort.features?.projects && <ProjectsSection cohort={cohort} myRole={myRole} isAdmin={isAdmin} />}

      {isAdmin && (
        <>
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