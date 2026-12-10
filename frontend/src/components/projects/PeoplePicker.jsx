import { memo, useState } from 'react';
import { Input } from '@/components/ui/input';

const MAX_ROWS = 60; // never paint hundreds of rows at once

// plain-HTML checklist with search. memo: typing elsewhere in the form does not re-render it.
// people: [{ userId, name, sub }]   value: selected userIds
const PeoplePicker = memo(function PeoplePicker({ title, people, value, onChange, min = 0, max = null, locked = [] }) {
  const out = value.length < min || (max !== null && value.length > max);
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const matches = people.filter((p) => `${p.name} ${p.sub}`.toLowerCase().includes(term));
  const shown = matches.slice(0, MAX_ROWS);
  const full = max !== null && value.length >= max;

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
      <ul className="h-36 divide-y overflow-y-auto rounded-lg border">
        {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-muted-foreground">Nobody found.</li>}
        {shown.map((p) => {
          const checked = value.includes(p.userId);
          return (
            <li key={p.userId}>
              <label className="flex cursor-pointer items-center gap-3 px-3 py-1.5 text-sm">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-primary"
                  checked={checked}
                  disabled={locked.includes(p.userId) || (!checked && full)}
                  onChange={(e) => toggle(p.userId, e.target.checked)}
                />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="text-xs text-muted-foreground">{p.sub}</span>
              </label>
            </li>
          );
        })}
        {matches.length > shown.length && (
          <li className="px-3 py-2 text-center text-xs text-muted-foreground">
            Showing {shown.length} of {matches.length}. Type to search.
          </li>
        )}
      </ul>
    </div>
  );
});

export default PeoplePicker;