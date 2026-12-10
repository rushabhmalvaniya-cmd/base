import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link2, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { ROLE_LABELS } from '@/config/roles';
import { useAuth } from '@/context/AuthContext';
import { createProject, deleteProject, getPodPeople, getProjects, updateProject } from '@/services/apis/projectService';

function PeoplePicker({ title, people, value, onChange, min = 0, max = null, locked = [] }) {
  const out = value.length < min || (max !== null && value.length > max);
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const shown = people.filter((p) => `${p.name} ${p.sub}`.toLowerCase().includes(term));
  const toggle = (id, on) => onChange(on ? [...value, id] : value.filter((v) => v !== id));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{title}</label>
        <span className={`text-xs ${out ? 'text-destructive' : 'text-muted-foreground'}`}>
          {value.length} selected
          {max !== null && ` · need ${min === max ? min : `${min} to ${max}`}`}
        </span>
      </div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" />
      <ScrollArea className="h-36 rounded-lg border">
        <ul className="divide-y">
          {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted-foreground">Nobody found.</li>}
          {shown.map((p) => (
            <li key={p.userId}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-1.5 text-sm">
                <Checkbox
                  checked={value.includes(p.userId)}
                  disabled={
                    locked.includes(p.userId) || (max !== null && !value.includes(p.userId) && value.length >= max)
                  }
                  onCheckedChange={(on) => toggle(p.userId, on)}
                />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="text-xs text-muted-foreground">{p.sub}</span>
              </label>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
}

function ProjectDialog({ open, onOpenChange, cohort, label, project, isStaff, formToken, onSaved }) {
  const [people, setPeople] = useState({ students: [], staff: [] });

  // who can be picked comes from the server (students only get unassigned classmates, no emails)
  useEffect(() => {
    if (!open) return;
    getPodPeople(cohort.id, project?.id)
      .then(({ data }) => setPeople(data))
      .catch(() => {});
  }, [open, cohort.id, project]);
  const { user } = useAuth();
  const podMin = cohort.podMin ?? 1;
  const podMax = cohort.podMax ?? 5;
  const iAmStudent = cohort.members.some((m) => m.userId === user.id && m.role === 'student');
  const [form, setForm] = useState({ title: '', description: '', members: [], staff: [], details: [] });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({
      title: project?.title ?? '',
      description: project?.description ?? '',
      members: project?.members.map((m) => m.userId) ?? (iAmStudent ? [user.id] : []),
      staff: project?.staff.map((s) => s.userId) ?? [],
      details: project?.details.map((d) => ({ ...d })) ?? [],
    });
  }, [open, project]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const outOfRange = form.members.length < podMin || form.members.length > podMax;
  const setDetail = (i, patch) =>
    set({ details: form.details.map((d, idx) => (idx === i ? { ...d, ...patch } : d)) });

  const students = people.students.map((m) => ({
    userId: m.userId,
    name: m.name,
    sub: [m.division, m.rollNumber].filter(Boolean).join('-') || m.enrollmentNo || '',
  }));
  const staff = people.staff.map((m) => ({ userId: m.userId, name: m.name, sub: ROLE_LABELS[m.role] }));

  const save = async () => {
    setError('');
    if (!form.title.trim()) {
      setError('Title is required');
      throw new Error('validation');
    }
    try {
      if (project) await updateProject(cohort.id, project.id, form);
      else await createProject(cohort.id, { ...form, formToken });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
      throw err;
    }
    await onSaved?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{project ? `Edit ${label.toLowerCase()}` : `New ${label.toLowerCase()}`}</DialogTitle>
          <DialogDescription>
            {`Pick ${cohort.podMin ?? 1} to ${cohort.podMax ?? 5} students, and add any extra details you want to keep.`}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Pod name</label>
            <Input
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. your project name or research paper title"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>

          <PeoplePicker
            title="Students"
            people={students}
            value={form.members}
            onChange={(members) => set({ members })}
            min={podMin}
            max={podMax}
            locked={iAmStudent && !project ? [user.id] : []}
          />
          {isStaff && (
            <PeoplePicker title="Staff" people={staff} value={form.staff} onChange={(s) => set({ staff: s })} />
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Details</label>
            {form.details.map((d, i) => (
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
                  onClick={() => set({ details: form.details.filter((_, idx) => idx !== i) })}
                >
                  <X />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={() => set({ details: [...form.details, { label: '', value: '' }] })}>
              <Plus data-icon="inline-start" />
              Add detail
            </Button>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} disabled={outOfRange} loadingText="Saving…" successText="Saved">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ProjectsSection({ cohort, myRole, isAdmin }) {
    const label = 'Pod';
  const isStaff = isAdmin || (!!myRole && myRole !== 'student');
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit
  const [params, setParams] = useSearchParams();
  const [formToken, setFormToken] = useState('');

  // the shared link carries ?pod=<token>: it opens the form and unlocks "create" for students
  useEffect(() => {
    const t = params.get('pod');
    if (!t) return;
    setFormToken(t);
    if (isStaff || cohort.podFormOpen !== false) setEditing(null);
    params.delete('pod');
    setParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyLink = () =>
    navigator.clipboard.writeText(
      `${window.location.origin}/student/cohorts/${cohort.id}?pod=${cohort.podFormToken}`
    );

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
    await deleteProject(cohort.id, p.id);
    await load();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle>
            {label}s{items ? ` (${items.length})` : ''}
          </CardTitle>
          <CardDescription>
                 {isStaff ? 'All pods in this cohort.' : 'Your pod.'}
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isStaff && cohort.podFormToken && (
            <Button size="sm" variant="outline" onClick={copyLink} successText="Copied">
              <Link2 data-icon="inline-start" />
              Copy form link
            </Button>
          )}
          {isStaff || (formToken && cohort.podFormOpen !== false) ? (
            <Button size="sm" onClick={() => setEditing(null)}>
              <Plus data-icon="inline-start" />
              New {label.toLowerCase()}
            </Button>
          ) : formToken ? (
            <span className="text-xs text-muted-foreground">Form closed</span>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {items?.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {isStaff ? 'Nothing here yet.' : 'No pod yet. Use the form link shared by your staff to create yours.'}
          </p>
        )}
        {items?.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border p-3 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium">{p.title}</p>
                {p.description && <p className="text-muted-foreground">{p.description}</p>}
              </div>
              {p.canEdit && (
                <div className="flex shrink-0">
                  <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(p)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Delete" onClick={() => remove(p)}>
                    <Trash2 />
                  </Button>
                </div>
              )}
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
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        cohort={cohort}
        label={label}
        project={editing || null}
        isStaff={isStaff}
        formToken={formToken}
        onSaved={load}
      />
    </Card>
  );
}