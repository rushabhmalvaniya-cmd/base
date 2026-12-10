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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/config/roles';
import { createUser } from '@/services/apis/userService';

const EMPTY = { name: '', email: '', password: '', role: 'student' };

export default function AddUserDialog({ open, onOpenChange, fixedRole = '', onCreated }) {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  // only superadmin may create admins
  const roles = ['student', 'mentor', 'guide', 'supervisor', ...(user.role === 'superadmin' ? ['admin'] : [])];
  const items = roles.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({ ...EMPTY, role: fixedRole || 'student' });
  }, [open, fixedRole]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    setError('');
    if (!form.name.trim() || !form.email.trim()) {
      setError('Name and email are required');
      throw new Error('validation');
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      throw new Error('validation');
    }
    try {
      await createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create user');
      throw err;
    }
    await onCreated?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add user</DialogTitle>
          <DialogDescription>Creates an account. Share the email and password with the person.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Name</label>
            <Input value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Email</label>
            <Input type="email" value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Role</label>
              <Select
                items={items}
                value={form.role}
                onValueChange={(v) => set({ role: v })}
                disabled={!!fixedRole}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Password</label>
              <Input value={form.password} onChange={(e) => set({ password: e.target.value })} placeholder="Min 6 characters" />
            </div>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} loadingText="Creating…" successText="Created">
            Create user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}