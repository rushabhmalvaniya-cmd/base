import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLE_LABELS } from '@/config/roles';
import { updateCohortMember } from '@/services/apis/cohortService';

export default function MemberDialog({ open, onOpenChange, cohortId, member, staffRoles = [], onSaved }) {
  const [form, setForm] = useState({
    semester: '',
    division: '',
    rollNumber: '',
    withdrawn: false,
    note: '',
    role: '',
  });
  const [error, setError] = useState('');
  const [seen, setSeen] = useState({ member: null, open: false });

  // Fill the form during render (no extra render pass, no empty flash).
  if (open !== seen.open || (member && member !== seen.member)) {
    setSeen({ member: member ?? seen.member, open });
    if (open && member) {
      setError('');
      setForm({
        semester: member.semester ?? '',
        division: member.division ?? '',
        rollNumber: member.rollNumber ?? '',
        withdrawn: member.status === 'withdrawn',
        note: member.statusNote ?? '',
        role: member.role,
      });
    }
  }

  // keep showing the last member while the dialog animates closed
  const m = member ?? seen.member;
  const isStudent = m?.role === 'student';

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const roleItems = [
    ...(isStudent ? [{ value: 'student', label: ROLE_LABELS.student ?? 'Student' }] : []),
    ...staffRoles.map((r) => ({ value: r, label: ROLE_LABELS[r] ?? r })),
  ];

  const save = async () => {
    setError('');
    try {
      await updateCohortMember(
        cohortId,
        m.userId,
        isStudent
          ? {
              semester: form.semester,
              division: form.division,
              rollNumber: form.rollNumber,
              status: form.withdrawn ? 'withdrawn' : 'active',
              statusNote: form.note,
            }
          : { role: form.role }
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save');
      throw err;
    }
    await onSaved?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{m?.name}</DialogTitle>
          <DialogDescription>
            {m?.email}
            {m?.enrollmentNo ? ` · ${m.enrollmentNo}` : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Role in this cohort</label>
            <Select
              items={roleItems}
              value={form.role}
              disabled={isStudent}
              onValueChange={(v) => set({ role: v })}
            >
              <SelectTrigger className="w-full">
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
            <p className="text-xs text-muted-foreground">
              {isStudent
                ? 'Students always stay students.'
                : 'Only this cohort changes. Their account role stays the same.'}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Semester</label>
              <Input
                disabled={!isStudent}
                value={form.semester}
                onChange={(e) => set({ semester: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Division</label>
              <Input
                disabled={!isStudent}
                value={form.division}
                onChange={(e) => set({ division: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Roll no</label>
              <Input
                disabled={!isStudent}
                value={form.rollNumber}
                onChange={(e) => set({ rollNumber: e.target.value })}
              />
            </div>
          </div>

          <label className={`flex items-start gap-3 ${isStudent ? 'cursor-pointer' : 'opacity-60'}`}>
            <Checkbox
              className="mt-0.5"
              disabled={!isStudent}
              checked={form.withdrawn}
              onCheckedChange={(on) => set({ withdrawn: on })}
            />
            <span className="space-y-1">
              <span className="block text-sm leading-none font-medium">Withdrawn / did not continue</span>
              <span className="block text-xs text-muted-foreground">
                Kept for history, left out of new grading and attendance.
              </span>
            </span>
          </label>
          <Input
            disabled={!isStudent || !form.withdrawn}
            value={form.note}
            onChange={(e) => set({ note: e.target.value })}
            placeholder="Reason (optional)"
          />
        </div>
        {/* {isStudent ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Semester</label>
                <Input value={form.semester} onChange={(e) => set({ semester: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Division</label>
                <Input value={form.division} onChange={(e) => set({ division: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium">Roll no</label>
                <Input value={form.rollNumber} onChange={(e) => set({ rollNumber: e.target.value })} />
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3">
              <Checkbox
                className="mt-0.5"
                checked={form.withdrawn}
                onCheckedChange={(on) => set({ withdrawn: on })}
              />
              <span className="space-y-1">
                <span className="block text-sm leading-none font-medium">Withdrawn / did not continue</span>
                <span className="block text-xs text-muted-foreground">
                  Kept for history, left out of new grading and attendance.
                </span>
              </span>
            </label>
            {form.withdrawn && (
              <Input
                value={form.note}
                onChange={(e) => set({ note: e.target.value })}
                placeholder="Reason (optional)"
              />
            )}
          </>
        ) : (
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Role in this cohort</label>
            <Select items={roleItems} value={form.role} onValueChange={(v) => set({ role: v })}>
              <SelectTrigger className="w-full">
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
            <p className="text-xs text-muted-foreground">
              Only this cohort changes. Their account role stays the same.
            </p>
          </div>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>} */}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} loadingText="Saving…" successText="Saved">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}