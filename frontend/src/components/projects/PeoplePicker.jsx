import { memo, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const MAX_ROWS = 60; // never paint hundreds of rows at once

// people: [{ userId, name, sub }]   value: selected userIds   locked: ids that cannot be unticked
const PeoplePicker = memo(function PeoplePicker({
  title,
  people,
  value,
  onChange,
  min = 0,
  max = null,
  locked = [],
  disabled = false,
}) {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();

  const byId = useMemo(() => new Map(people.map((p) => [p.userId, p])), [people]);
  const matches = useMemo(
    () => people.filter((p) => `${p.name} ${p.sub}`.toLowerCase().includes(term)),
    [people, term]
  );
  const shown = matches.slice(0, MAX_ROWS);

  const count = value.length;
  const out = count < min || (max !== null && count > max);
  const full = max !== null && count >= max;
  const need = max === null ? null : min === max ? `${min}` : `${min}–${max}`;

  const toggle = (id, on) => onChange(on ? [...value, id] : value.filter((v) => v !== id));

  return (
    <div className="space-y-2.5">
      {/* header: title + live counter */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">{title}</p>
          {need && <p className="text-xs text-muted-foreground">Pick {need}</p>}
        </div>
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
            out
              ? 'bg-destructive/10 text-destructive'
              : count
                ? 'bg-primary/10 text-primary'
                : 'bg-muted text-muted-foreground'
          )}
        >
          {count}
          {max !== null && ` / ${max}`} selected
        </span>
      </div>

      {/* selected people as removable chips */}
      {count > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => {
            const lockedOne = locked.includes(id);
            return (
              <span
                key={id}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 py-0.5 pr-1 pl-2.5 text-xs font-medium text-primary"
              >
                <span className="truncate">{byId.get(id)?.name ?? 'Selected'}</span>
                {lockedOne || disabled ? (
                  <span className="pr-1.5" />
                ) : (
                  <button
                    type="button"
                    aria-label="Remove"
                    className="rounded-full p-0.5 hover:bg-primary/20"
                    onClick={() => toggle(id, false)}
                  >
                    <X className="size-3" />
                  </button>
                )}
              </span>
            );
          })}
        </div>
      )}

      {/* search */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or roll number…"
          aria-label={`Search ${title}`}
          className="pl-8"
          disabled={disabled}
        />
      </div>

      {/* list */}
      <ScrollArea className="h-56 rounded-lg border">
        <ul className="divide-y">
          {shown.length === 0 && (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">Nobody found.</li>
          )}
          {shown.map((p) => {
            const checked = value.includes(p.userId);
            const off = disabled || locked.includes(p.userId) || (!checked && full);
            return (
              <li key={p.userId}>
                <label
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 text-sm transition-colors',
                    off ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-muted/50',
                    checked && 'bg-primary/5'
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={off}
                    onCheckedChange={(on) => toggle(p.userId, !!on)}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                  {p.sub && (
                    <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                      {p.sub}
                    </span>
                  )}
                </label>
              </li>
            );
          })}
          {matches.length > shown.length && (
            <li className="px-3 py-2 text-center text-xs text-muted-foreground">
              Showing {shown.length} of {matches.length}. Type to narrow it down.
            </li>
          )}
        </ul>
      </ScrollArea>

      {full && !disabled && (
        <p className="text-xs text-muted-foreground">Maximum reached. Untick someone to pick another person.</p>
      )}
    </div>
  );
});

export default PeoplePicker;