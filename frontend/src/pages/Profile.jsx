import { useState } from 'react';
import { Check, Copy, Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/components/theme-provider';
import { Switch } from '@/components/ui/switch';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import PageHeader from '@/components/PageHeader';
import SyncButton from '@/components/SyncButton';
import { ROLE_LABELS } from '@/config/roles';

function CopyValue({ value, underline = false }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label="Copy"
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
      <span className={underline ? 'underline underline-offset-4' : undefined}>
        {value}
      </span>
    </span>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [syncing, setSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState(null);

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  // dummy sync: replace the timeout with your real API call
  const handleSync = async () => {
    setSyncing(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setLastSynced(new Date());
    } finally {
      setSyncing(false);
    }
  };

  const dash = (v) => v || '—';

  const rows = [
    { label: 'Name', value: dash(user?.name) },
    {
      label: 'Email',
      value: user?.email ? <CopyValue value={user.email} underline /> : '—',
    },
    { label: 'Role', value: ROLE_LABELS[user?.role] || dash(user?.role) },
    { label: 'University', value: dash(user?.university) },
    {
      label: 'Plan',
      value: (
        <span className="inline-flex items-center gap-2">
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
            {dash(user?.plan)}
          </span>
          <button type="button" className="text-xs hover:underline">
            View plans
          </button>
        </span>
      ),
    },
    { label: 'Institution type', value: dash(user?.institutionType) },
    { label: 'Address', value: dash(user?.address) },
    { label: 'City', value: dash(user?.city) },
    { label: 'State', value: dash(user?.state) },
    { label: 'Pincode', value: dash(user?.pincode) },
    {
      label: 'Phone',
      value: user?.phone ? <CopyValue value={user.phone} /> : '—',
    },
    { label: 'College email', value: dash(user?.collegeEmail) },
    { label: 'Website', value: dash(user?.website) },
    {
      label: 'Dark mode',
      value: (
        <Switch
          checked={isDark}
          onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
          aria-label="Toggle dark mode"
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="My account"
        description="Your details. Ask your administrator if something needs to change."
        actions={
          <>
            <HoverCard>
              <HoverCardTrigger
                render={
                  <button
                    type="button"
                    aria-label="About syncing"
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  />
                }
              >
                <Info className="h-4 w-4" />
              </HoverCardTrigger>
              <HoverCardContent>
                <p className="font-medium">Sync account</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pulls the latest details from your institution.
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Last synced:{' '}
                  {lastSynced ? lastSynced.toLocaleTimeString() : 'not yet'}
                </p>
              </HoverCardContent>
            </HoverCard>
            <SyncButton onClick={handleSync} syncing={syncing} />
          </>
        }
      />

      <dl className="divide-y divide-border">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 py-3 text-sm"
          >
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="text-right font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}