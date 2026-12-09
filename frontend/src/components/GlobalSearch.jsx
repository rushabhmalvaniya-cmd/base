import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '@base-ui/react/dialog';
import { CornerDownLeft, LoaderCircle, Search, UserRound } from 'lucide-react';
import { NAV, ROLE_LABELS } from '@/config/roles';
import { searchUsers } from '@/services/apis/userService';

// only these roles are allowed to search users on the backend
const CAN_SEARCH_USERS = ['admin', 'superadmin'];

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent);

export default function GlobalSearch({ role }) {
  const navigate = useNavigate();
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const canSearchUsers = CAN_SEARCH_USERS.includes(role);

  // Ctrl/Cmd + K toggles the popup
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const onOpenChange = (next) => {
    setOpen(next);
    if (!next) {
      setQuery('');
      setUsers([]);
      setActive(0);
    }
  };

  // pages = local (sidebar items), users = asked from the server (debounced)
  const pages = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = NAV[role] ?? [];
    return q ? items.filter((i) => i.label.toLowerCase().includes(q)) : items;
  }, [query, role]);

  useEffect(() => {
    const q = query.trim();
    if (!open || !canSearchUsers || q.length < 2) {
      setUsers([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await searchUsers(q, { signal: ctrl.signal });
        setUsers(data.users);
      } catch (err) {
        if (err.code === 'ERR_CANCELED') return;
        setUsers([]);
      }
      setLoading(false);
    }, 250);
    return () => {
      clearTimeout(timer);
      ctrl.abort(); // a newer keystroke cancels the older request
    };
  }, [query, open, canSearchUsers]);

  // one flat list so arrow keys move across both sections
  const flat = useMemo(
    () => [
      ...pages.map((p) => ({ type: 'page', key: `p-${p.slug || 'home'}`, data: p })),
      ...users.map((u) => ({ type: 'user', key: `u-${u.id}`, data: u })),
    ],
    [pages, users]
  );

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [active, flat]);

  const choose = (item) => {
    if (!item) return;
    if (item.type === 'page') {
      navigate(item.data.slug ? `/${role}/${item.data.slug}` : `/${role}`);
    } else {
      // opens the Users page already filtered to this person
      navigate(`/${role}/users?q=${encodeURIComponent(item.data.email)}`);
    }
    onOpenChange(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, flat.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(flat[active]);
    }
  };

  const row = (item, index, icon, title, subtitle) => (
    <li key={item.key}>
      <button
        type="button"
        data-active={index === active}
        onMouseMove={() => active !== index && setActive(index)}
        onClick={() => choose(item)}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${
          index === active ? 'bg-muted' : ''
        }`}
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-muted-foreground ring-1 ring-foreground/10">
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          {subtitle && (
            <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
          )}
        </span>
        {index === active && <CornerDownLeft className="size-3.5 text-muted-foreground" />}
      </button>
    </li>
  );

  return (
    <>
      {/* the box in the header: only opens the popup */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open search"
        className="flex h-8 w-40 items-center gap-2 rounded-lg border border-input bg-transparent px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted sm:w-64 dark:bg-input/30"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">Search…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 text-[10px] sm:block">
          {isMac ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup className="fixed top-[14vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-foreground/10 transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Dialog.Title className="sr-only">Search</Dialog.Title>

            <div className="flex items-center gap-3 border-b px-4">
              <Search className="size-5 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder={canSearchUsers ? 'Search pages and people…' : 'Search pages…'}
                aria-label="Global search"
                className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground"
              />
              {loading && (
                <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />
              )}
            </div>

            <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
              {flat.length === 0 && !loading && (
                <li className="px-3 py-8 text-center text-sm text-muted-foreground">
                  No results found
                </li>
              )}

              {pages.length > 0 && (
                <li className="px-3 pt-1 pb-1 text-xs font-medium text-muted-foreground">Pages</li>
              )}
              {pages.map((p, i) =>
                row(flat[i], i, <p.icon className="size-4" />, p.label)
              )}

              {users.length > 0 && (
                <li className="px-3 pt-3 pb-1 text-xs font-medium text-muted-foreground">People</li>
              )}
              {users.map((u, i) =>
                row(
                  flat[pages.length + i],
                  pages.length + i,
                  <UserRound className="size-4" />,
                  u.name,
                  `${u.email} · ${ROLE_LABELS[u.role] ?? u.role}${u.isActive ? '' : ' · Inactive'}`
                )
              )}

              {canSearchUsers && query.trim().length === 1 && (
                <li className="px-3 py-2 text-xs text-muted-foreground">
                  Type 2+ letters to search people
                </li>
              )}
            </ul>

            <div className="flex items-center gap-4 border-t px-4 py-2 text-xs text-muted-foreground">
              <span>↑↓ navigate</span>
              <span>↵ open</span>
              <span>esc close</span>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}