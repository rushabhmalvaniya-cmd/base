import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link2, Pencil, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import PeoplePicker from '@/components/projects/PeoplePicker';
import { ROLE_LABELS } from '@/config/roles';
import { useAuth } from '@/context/AuthContext';
import {
  createProject,
  deleteProject,
  getPodPeople,
  getProjects,
  updatePodPermissions,
  updateProject,
} from '@/services/apis/projectService';

/* ------------------------------------------------------------------ */
/* The form. Mounted fresh every time the dialog opens (see key below), */
/* so there are no reset effects and no stale data.                     */
/* Title + description are uncontrolled: typing re-renders nothing.     */
/* ------------------------------------------------------------------ */
function PodForm({ cohort, label, project, isStaff, onSaved, onClose }) {
  const { user } = useAuth();
  const podMin = cohort.podMin ?? 1;
  const podMax = cohort.podMax ?? 5;
  const iAmStudent = cohort.members.some((m) => m.userId === user.id && m.role === 'student');

  // what a student may change on this pod (null = staff, or a brand-new pod: nothing locked)
  const rules = project?.rules || null;
  const can = (k) => !rules || rules[k];

  const titleRef = useRef(null);
  const descRef = useRef(null);

  const [members, setMembers] = useState(() => project?.members.map((m) => m.userId) ?? (iAmStudent ? [user.id] : []));
  const [staffIds, setStaffIds] = useState(() => project?.staff.map((s) => s.userId) ?? []);
  const [details, setDetails] = useState(() => project?.details.map((d) => ({ ...d })) ?? []);
  const [error, setError] = useState('');

  // the people list is only fetched when it will actually be shown
  const needPeople = can('members');
  const [people, setPeople] = useState({ students: [], staff: [] });
  const [ready, setReady] = useState(!needPeople);
  useEffect(() => {
    if (!needPeople) return;
    let alive = true;
    getPodPeople(cohort.id, project?.id)
      .then(({ data }) => alive && setPeople(data))
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [cohort.id, project?.id, needPeople]);

  const students = useMemo(
    () =>
      people.students.map((m) => ({
        userId: m.userId,
        name: m.name,
        sub: [m.division, m.rollNumber].filter(Boolean).join('-') || m.enrollmentNo || '',
      })),
    [people.students]
  );
  const staff = useMemo(
    () => people.staff.map((m) => ({ userId: m.userId, name: m.name, sub: ROLE_LABELS[m.role] })),
    [people.staff]
  );
  const lockedSelf = useMemo(() => (iAmStudent && !project ? [user.id] : []), [iAmStudent, project, user.id]);

  const outOfRange = can('members') && (members.length < podMin || members.length > podMax);
  const setDetail = (i, patch) => setDetails((list) => list.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const save = async () => {
    setError('');
    // locked fields send their stored value (the server ignores them anyway)
    const body = {
      title: can('title') ? (titleRef.current?.value ?? '') : (project?.title ?? ''),
      description: can('description') ? (descRef.current?.value ?? '') : (project?.description ?? ''),
      members,
      staff: staffIds,
      details,
    };
    if (!body.title.trim()) {
      setError('Title is required');
      throw new Error('validation');
    }
    try {
      if (project) await updateProject(cohort.id, project.id, body);
      else await createProject(cohort.id, body);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
      throw err;
    }
    await onSaved?.();
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{project ? `Edit ${label.toLowerCase()}` : `New ${label.toLowerCase()}`}</DialogTitle>
        <DialogDescription>
          {rules
            ? 'You can change only the fields your staff have allowed.'
            : `Pick ${podMin} to ${podMax} students, and add any extra details you want to keep.`}
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
        {can('title') && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Pod name</label>
            <Input
              ref={titleRef}
              defaultValue={project?.title ?? ''}
              placeholder="e.g. your project name or research paper title"
            />
          </div>
        )}

        {can('description') && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description</label>
            <textarea
              ref={descRef}
              rows={2}
              defaultValue={project?.description ?? ''}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>
        )}

        {needPeople &&
          (ready ? (
            <>
              <PeoplePicker
                title="Students"
                people={students}
                value={members}
                onChange={setMembers}
                min={podMin}
                max={podMax}
                locked={lockedSelf}
              />
              {isStaff && <PeoplePicker title="Staff" people={staff} value={staffIds} onChange={setStaffIds} />}
            </>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading people…</p>
          ))}

        {can('details') && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Details</label>
            {details.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  className="w-2/5"
                  value={d.label}
                  onChange={(e) => setDetail(i, { label: e.target.value })}
                  placeholder="e.g. PDF name"
                />
                <Input value={d.value} onChange={(e) => setDetail(i, { value: e.target.value })} placeholder="Value" />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove detail"
                  onClick={() => setDetails((list) => list.filter((_, idx) => idx !== i))}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => setDetails((list) => [...list, { label: '', value: '' }])}>
              <Plus data-icon="inline-start" />
              Add detail
            </Button>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={!ready || outOfRange} loadingText="Saving…" successText="Saved">
          Save
        </Button>
      </DialogFooter>
    </>
  );
}

// dlg = { open, project, nonce }: the project stays set while the dialog fades out,
// and a new nonce remounts PodForm so every open starts clean
function ProjectDialog({ dlg, onOpenChange, ...rest }) {
  return (
    <Dialog open={dlg.open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <PodForm key={dlg.nonce} project={dlg.project} onClose={() => onOpenChange(false)} {...rest} />
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Staff switches for one pod                                          */
/* ------------------------------------------------------------------ */
const EDIT_SWITCHES = [
  ['title', 'Pod name'],
  ['description', 'Description'],
  ['members', 'Partners'],
  ['details', 'Details'],
  ['remove', 'Delete pod'],
];

function PermissionsPanel({ cohort, pod, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const s = pod.studentEdit;
  const on = s.enabled ?? cohort.podEditOpen === true;

  // the server is the source of truth: save, then reload (no guessing in the UI)
  const change = async (patch) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await updatePodPermissions(cohort.id, pod.id, patch);
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2 rounded-md bg-muted/40 p-2.5">
      <label className="flex items-center justify-between gap-3 text-sm font-medium">
        <span>
          Students can edit this pod
          {s.enabled === null && (
            <span className="ml-1 text-xs font-normal text-muted-foreground">(cohort default)</span>
          )}
        </span>
        <Switch size="sm" checked={on} disabled={saving} onCheckedChange={(v) => change({ enabled: v })} />
      </label>

      {on && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          {EDIT_SWITCHES.map(([key, text]) => (
            <label key={key} className="flex items-center justify-between gap-2 text-sm">
              {text}
              <Switch size="sm" checked={s[key]} disabled={saving} onCheckedChange={(v) => change({ [key]: v })} />
            </label>
          ))}
        </div>
      )}

      {s.enabled !== null && (
        <button
          type="button"
          disabled={saving}
          className="text-xs text-muted-foreground underline"
          onClick={() => change({ enabled: null })}
        >
          Use cohort default
        </button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The pods card                                                       */
/* ------------------------------------------------------------------ */
export default function ProjectsSection({ cohort, myRole, isAdmin }) {
  const label = 'Pod';
  const isStaff = isAdmin || (!!myRole && myRole !== 'student');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [dlg, setDlg] = useState({ open: false, project: null, nonce: 0 });
  const [params, setParams] = useSearchParams();
  const [permOpen, setPermOpen] = useState(null); // id of the pod whose switches are open

  const openDialog = useCallback(
    (project = null) => setDlg((d) => ({ open: true, project, nonce: d.nonce + 1 })),
    []
  );
  const onOpenChange = useCallback((o) => {
    if (!o) setDlg((d) => ({ ...d, open: false }));
  }, []);

  // old shared links (?pod=<token>) still open the form
  useEffect(() => {
    if (!params.get('pod')) return;
    if (isStaff || cohort.podFormOpen !== false) openDialog();
    params.delete('pod');
    setParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the public form page (no login needed)
  const copyLink = () =>
    navigator.clipboard.writeText(`${window.location.origin}/pod-form/${cohort.id}/${cohort.podFormToken}`);

  const load = useCallback(async () => {
    try {
      const { data } = await getProjects(cohort.id);
      setItems(data.projects);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load');
      throw err;
    }
  }, [cohort.id]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.title}"?`)) return;
    try {
      await deleteProject(cohort.id, p.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete');
      return;
    }
    await load().catch(() => {});
  };

  // a student with no pod yet can create one (while the form is open); a student already in a pod cannot
  const noPodYet = !isStaff && items !== null && items.length === 0;
  const canCreate = noPodYet && cohort.podFormOpen !== false;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>
            {label}s{items ? ` (${items.length})` : ''}
          </CardTitle>
          <CardDescription>{isStaff ? 'All pods in this cohort.' : 'Your pod.'}</CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isStaff && cohort.podFormToken && (
            <Button size="sm" variant="outline" onClick={copyLink} successText="Copied">
              <Link2 data-icon="inline-start" />
              Copy form link
            </Button>
          )}
          {isStaff || canCreate ? (
            <Button size="sm" onClick={() => openDialog()}>
              <Plus data-icon="inline-start" />
              New {label.toLowerCase()}
            </Button>
          ) : noPodYet ? (
            <span className="text-xs text-muted-foreground">Pod form closed</span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {items?.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {isStaff
              ? 'Nothing here yet.'
              : cohort.podFormOpen !== false
                ? 'You are not in a pod yet. Click New pod to create yours.'
                : 'You are not in a pod yet. Pod creation is closed right now.'}
          </p>
        )}
        {items?.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{p.title}</p>
                {p.description && <p className="text-muted-foreground">{p.description}</p>}
              </div>
              <div className="flex shrink-0">
                {isStaff && p.studentEdit && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Student edit settings"
                    onClick={() => setPermOpen(permOpen === p.id ? null : p.id)}
                  >
                    <SlidersHorizontal />
                  </Button>
                )}
                {p.canEdit && (
                  <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => openDialog(p)}>
                    <Pencil />
                  </Button>
                )}
                {p.canDelete && (
                  <Button variant="ghost" size="icon-sm" aria-label="Delete" onClick={() => remove(p)}>
                    <Trash2 />
                  </Button>
                )}
              </div>
            </div>
            <p>
              <span className="text-muted-foreground">Students: </span>
              {p.members.length ? p.members.map((m) => m.name).join(', ') : '—'}
            </p>
            {p.staff.length > 0 && (
              <p>
                <span className="text-muted-foreground">Staff: </span>
                {p.staff.map((s) => `${s.name} (${ROLE_LABELS[s.role] ?? s.role})`).join(', ')}
              </p>
            )}
            {isStaff && p.studentEdit && permOpen === p.id && (
              <PermissionsPanel cohort={cohort} pod={p} onChanged={load} />
            )}
            {p.details.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {p.details.map((d, i) => (
                  <span key={i} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {d.label}: {d.value}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </CardContent>

      <ProjectDialog
        dlg={dlg}
        onOpenChange={onOpenChange}
        cohort={cohort}
        label={label}
        isStaff={isStaff}
        onSaved={load}
      />
    </Card>
  );
}