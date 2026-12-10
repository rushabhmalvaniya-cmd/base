import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';
import { COHORT_TYPES, FEATURE_GROUPS, STAFF_ROLE_OPTIONS, defaultFeatures } from '@/config/cohort';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createCohort, updateCohort } from '@/services/apis/cohortService';

function CheckRow({ checked, onChange, label, hint, disabled }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-2.5">
      <Checkbox className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={onChange} />
      <span className="space-y-1">
        <span className="block text-sm leading-none font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
  );
}

// "Evaluation (2)" with the count in the secondary colour
function SectionLabel({ title, count }) {
  return (
    <span>
      {title} <span className="font-normal text-muted-foreground">({count})</span>
    </span>
  );
}

const emptyForm = () => ({
  name: '',
  description: '',
  academicYear: '',
  program: '',
  semester: '',
  staffRoles: [],
  features: defaultFeatures(),
  archived: false,
  type: 'general',
  podMin: 1,
  podMax: 5,
  podFormOpen: true,
  podEditOpen: false,
});

// cohort = null -> create, cohort = {...} -> edit
export default function CohortForm({ open, onOpenChange, cohort, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm(
      cohort
        ? {
            name: cohort.name ?? '',
            description: cohort.description ?? '',
                      academicYear: cohort.academicYear ?? '',
            program: cohort.program ?? '',
            semester: cohort.semester ?? '',
            staffRoles: cohort.staffRoles ?? [],
            features: { ...defaultFeatures(), ...(cohort.features ?? {}) },
            archived: cohort.status === 'archived',
            type: cohort.type || 'general',
            podMin: cohort.podMin ?? 1,
            podMax: cohort.podMax ?? 5,
            podFormOpen: cohort.podFormOpen !== false,
            podEditOpen: cohort.podEditOpen === true,
          }
        : emptyForm()
    );
  }, [open, cohort]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const toggleRole = (role, on) =>
    set({ staffRoles: on ? [...form.staffRoles, role] : form.staffRoles.filter((r) => r !== role) });
  const toggleFeature = (key, on) => set({ features: { ...form.features, [key]: on } });

  // async -> the Save button shows spinner / tick / error by itself
  const save = async () => {
    setError('');
    if (!form.name.trim()) {
      setError('Cohort name is required');
      throw new Error('validation');
    }
    if (form.staffRoles.length === 0) {
      setError('Select at least one: Mentor, Guide or Supervisor');
      throw new Error('validation');
    }
    try {
      const body = {
        name: form.name,
        description: form.description,
        academicYear: form.academicYear,
        program: form.program,
        semester: form.semester,
          staffRoles: form.staffRoles,
        type: form.type,
        podMin: form.podMin,
        podMax: form.podMax,
podFormOpen: form.podFormOpen,
        podEditOpen: form.podEditOpen,
        features: form.features,
      };
      if (cohort) {
        await updateCohort(cohort.id, { ...body, status: form.archived ? 'archived' : 'active' });
      } else {
        await createCohort(body);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save cohort');
      throw err;
    }
    onSaved?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[90vh] w-[90vw] max-w-none! sm:max-w-none!">
        <DialogHeader>
          <DialogTitle>{cohort ? 'Edit cohort' : 'New cohort'}</DialogTitle>
          <DialogDescription>
            A cohort is a group of students with their mentors, guides or supervisors.
          </DialogDescription>
        </DialogHeader>

         <ScrollArea className="min-h-0 flex-1">
          <div className="grid content-start gap-6 pr-3 lg:grid-cols-2 lg:items-start">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Cohort name</label>
              <Input
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="e.g. MCA Sem 4 – Research Methodology"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Academic year</label>
              <Input
                value={form.academicYear}
                onChange={(e) => set({ academicYear: e.target.value })}
                placeholder="e.g. 2026-27"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Program</label>
                <Input
                  value={form.program}
                  onChange={(e) => set({ program: e.target.value })}
                  placeholder="e.g. MCA"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Default semester</label>
                <Input
                  value={form.semester}
                  onChange={(e) => set({ semester: e.target.value })}
                  placeholder="e.g. 4"
                />
              </div>
            </div>
                             <div className="space-y-1.5">
              <label className="text-sm font-medium">Cohort type</label>
              <Select items={COHORT_TYPES} value={form.type} onValueChange={(v) => set({ type: v })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COHORT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {form.features.projects && (
                            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Min per pod</label>
                  <Input
                    type="number"
                    min={1}
                    value={form.podMin}
                    onChange={(e) => set({ podMin: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Max per pod</label>
                  <Input
                    type="number"
                    min={1}
                    value={form.podMax}
                    onChange={(e) => set({ podMax: e.target.value })}
                  />
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={form.podFormOpen} onCheckedChange={(on) => set({ podFormOpen: on })} />
                  Students can create pods
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={form.podEditOpen} onCheckedChange={(on) => set({ podEditOpen: on })} />
                  Students can edit their pod (default for all pods)
                </label>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => set({ description: e.target.value })}
                className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
            </div>
          </div>

                  <Accordion multiple defaultValue={['staff']} className="rounded-lg border px-3">
            <AccordionItem value="staff">
              <AccordionTrigger>
                <SectionLabel title="Staff" count={form.staffRoles.length} />
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-xs text-muted-foreground">
                  Students are always included. Choose at least one.
                </p>
                <div className="divide-y">
                  {STAFF_ROLE_OPTIONS.map((r) => (
                    <CheckRow
                      key={r.value}
                      label={r.label}
                      hint={r.hint}
                      checked={form.staffRoles.includes(r.value)}
                      onChange={(on) => toggleRole(r.value, on)}
                    />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {FEATURE_GROUPS.map((g) => (
              <AccordionItem key={g.title} value={g.title}>
                <AccordionTrigger>
                  <SectionLabel title={g.title} count={g.items.filter((f) => form.features[f.key]).length} />
                </AccordionTrigger>
                <AccordionContent>
                  <div className="divide-y">
                    {g.items.map((f) => (
                      <CheckRow
                        key={f.key}
                        label={f.label}
                        hint={f.hint}
                        checked={!!form.features[f.key]}
                        onChange={(on) => toggleFeature(f.key, on)}
                      />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          {cohort && (
            <div className="rounded-lg border px-3">
              <CheckRow
                label="Archive this cohort"
                hint="Archived cohorts disappear from members' lists"
                checked={form.archived}
                onChange={(on) => set({ archived: on })}
              />
            </div>
          )}

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium">What is allowed in this cohort</p>
              <p className="text-xs text-muted-foreground">Tick the tools this cohort should have.</p>
            </div>
            {FEATURE_GROUPS.map((g) => (
              <div key={g.title} className="space-y-2">
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.title}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.items.map((f) => (
                    <CheckRow
                      key={f.key}
                      label={f.label}
                      hint={f.hint}
                      checked={!!form.features[f.key]}
                      onChange={(on) => toggleFeature(f.key, on)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {cohort && (
            <CheckRow
              label="Archive this cohort"
              hint="Archived cohorts disappear from members' lists"
              checked={form.archived}
              onChange={(on) => set({ archived: on })}
            />
          )}
          </div>
        </ScrollArea>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} loadingText="Saving…" successText="Saved">
            {cohort ? 'Save changes' : 'Create cohort'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}