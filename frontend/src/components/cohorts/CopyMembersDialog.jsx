import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { copyCohortMembers, getCohorts } from '@/services/apis/cohortService';

const OPTIONS = [
  { key: 'students', label: 'Active students', hint: 'Withdrawn students are never copied' },
  { key: 'staff', label: 'Staff (mentors, guides, supervisors)', hint: 'Only roles enabled in this cohort' },
  { key: 'keepDivision', label: 'Keep division', hint: 'Turn off to leave division blank' },
  { key: 'keepRoll', label: 'Keep roll numbers', hint: 'Off = rolls are cleared for the new term' },
];

export default function CopyMembersDialog({ open, onOpenChange, cohort, onDone }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const [source, setSource] = useState(null);
  const [opts, setOpts] = useState({ students: true, staff: false, keepDivision: true, keepRoll: false });
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setSource(null);
    setError('');
    setResult(null);
    setOpts({ students: true, staff: false, keepDivision: true, keepRoll: false });
  }, [open]);

  // find the old cohort (newest first, filtered by name)
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const { data } = await getCohorts({ q: q.trim(), limit: 8 }, { signal: ctrl.signal });
        setList(data.rows.filter((c) => c.id !== cohort.id));
      } catch (err) {
        if (err.code !== 'ERR_CANCELED') setList([]);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open, cohort.id]);

  const run = async () => {
    setError('');
    try {
      const { data } = await copyCohortMembers(cohort.id, { sourceId: source.id, ...opts });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not copy members');
      throw err;
    }
    await onDone?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Copy members</DialogTitle>
          <DialogDescription>
            Bring people from an earlier cohort into{' '}
            <span className="font-medium text-foreground">{cohort.name}</span>. Marks stay in the old cohort.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3">
            <p className="text-sm">
              <span className="font-medium">{result.students}</span> students and{' '}
              <span className="font-medium">{result.staff}</span> staff copied
              {result.skipped.length > 0 && <> · {result.skipped.length} skipped</>}
            </p>
            {result.skipped.length > 0 && (
              <ScrollArea className="h-40 rounded-lg border">
                <ul className="divide-y text-sm">
                  {result.skipped.map((s, i) => (
                    <li key={i} className="flex justify-between gap-3 px-3 py-2">
                      <span className="truncate">{s.name}</span>
                      <span className="shrink-0 text-muted-foreground">{s.reason}</span>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the cohort to copy from…" />
              <ScrollArea className="h-44 rounded-lg border">
                <ul className="divide-y text-sm">
                  {list.length === 0 && <li className="px-3 py-6 text-center text-muted-foreground">No cohorts found.</li>}
                  {list.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setSource(c)}
                        className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-muted ${
                          source?.id === c.id ? 'bg-muted' : ''
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{c.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {[c.academicYear, c.status === 'archived' && 'Archived'].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-muted-foreground">{c.studentCount} students</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>

            <div className="space-y-3">
              {OPTIONS.map((o) => (
                <label key={o.key} className="flex cursor-pointer items-center justify-between gap-4">
                  <span className="space-y-0.5">
                    <span className="block text-sm leading-none font-medium">{o.label}</span>
                    <span className="block text-xs text-muted-foreground">{o.hint}</span>
                  </span>
                  <Switch checked={opts[o.key]} onCheckedChange={(on) => setOpts((s) => ({ ...s, [o.key]: on }))} />
                </label>
              ))}
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {result ? 'Close' : 'Cancel'}
          </Button>
          {!result && (
            <Button onClick={run} disabled={!source} loadingText="Copying…">
              Copy members
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}