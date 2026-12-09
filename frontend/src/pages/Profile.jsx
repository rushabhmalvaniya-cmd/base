import { useState } from 'react';
import { Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/components/theme-provider';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';
import PageHeader from '@/components/PageHeader';
import SyncButton from '@/components/SyncButton';
import CopyText from '@/components/CopyText';
import { getMe, updateMe } from '@/services/authService';
import { ROLE_LABELS } from '@/config/roles';

// picks only the fields this page shows
const toData = (u) => ({
  name: u?.name || '',
  email: u?.email || '',
  university: u?.university || '',
  institutionType: u?.institutionType || '',
  address: u?.address || '',
  city: u?.city || '',
  state: u?.state || '',
  pincode: u?.pincode || '',
  phone: u?.phone || '',
  collegeEmail: u?.collegeEmail || '',
});

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [lastSynced, setLastSynced] = useState(null);
  const [data, setData] = useState(() => toData(user));
  const [draft, setDraft] = useState(data);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const startEdit = () => {
    setDraft(data);
    setError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    setError('');
    setEditing(false);
  };

  // async + throws on failure -> the Button shows loading / success / error by itself
  const saveEdit = async () => {
    setError('');
    try {
      const { data: res } = await updateMe(draft);
      updateUser(res.user);
      setData(toData(res.user));
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save changes');
      throw err;
    }
  };

  // Sync = reload the latest details from the server
  const handleSync = async () => {
    setError('');
    try {
      const { data: res } = await getMe();
      updateUser(res.user);
      setData(toData(res.user));
      setLastSynced(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Sync failed');
      throw err;
    }
  };

  const dash = (v) => v || '—';

  // one editable text row: text (or CopyText) normally, an Input in edit mode
  const textRow = (key, label, { copy = false, underline = false, type = 'text' } = {}) => ({
    label,
    value: editing ? (
      <Input
        type={type}
        value={draft[key]}
        onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
        aria-label={label}
        className="h-8 w-64 max-w-full text-right sm:w-80"
      />
    ) : data[key] ? (
      copy ? <CopyText value={data[key]} underline={underline} /> : data[key]
    ) : (
      '—'
    ),
  });

  const rows = [
    textRow('name', 'Name'),
    textRow('email', 'Email', { copy: true, underline: true, type: 'email' }),
    { label: 'Role', value: ROLE_LABELS[user?.role] || dash(user?.role) },
    { label: 'University', value: dash(data.university) },
    { label: 'Institution type', value: dash(data.institutionType) },
    textRow('address', 'Address'),
    textRow('city', 'City'),
    textRow('state', 'State'),
    textRow('pincode', 'Pincode'),
    textRow('phone', 'Phone', { copy: true, type: 'tel' }),
    textRow('collegeEmail', 'College email', { type: 'email' }),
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
        description={
          editing ? (
            "You're editing your details. Press Save when you're done."
          ) : (
            <>
              Your details. Click{' '}
              <button
                type="button"
                onClick={startEdit}
                className="underline underline-offset-4 transition-colors hover:text-foreground"
              >
                edit
              </button>{' '}
              if you want to edit.
            </>
          )
        }
        actions={
          editing ? (
            <>
              <Button variant="outline" size="sm" onClick={cancelEdit}>
                Cancel
              </Button>
                   <Button
                size="sm"
                onClick={saveEdit}
                loadingText="Saving…"
                successText="Saved!"
                errorText="Try again"
                successIcon={false}
                onSettled={(result) => result === 'success' && setEditing(false)}
              >
                Save
              </Button>
            </>
          ) : (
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
              <SyncButton onClick={handleSync} />
            </>
          )
        }
      />

      {error && <p className="text-sm text-destructive">{error}</p>}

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