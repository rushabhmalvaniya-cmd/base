import { useState } from 'react';
import { Copy, UserPlus } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import AddUserDialog from '@/components/users/AddUserDialog';
import DataTable, { FilterSelect } from '@/components/DataTable';
import useServerTable from '@/hooks/useServerTable';
import { getUsers } from '@/services/apis/userService';
import { ROLE_LABELS } from '@/config/roles';

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

// <Route path="users" element={<Users />} />
// <Route path="admins" element={<Users fixedRole="admin" title="Admins" />} />
export default function Users({ fixedRole = '', title = 'Users' }) {
  const [addOpen, setAddOpen] = useState(false);
  const table = useServerTable({
    fetcher: getUsers,
    filterKeys: ['role', 'status'],
    fixed: fixedRole ? { role: fixedRole } : {},
    defaults: { sortBy: 'createdAt', order: 'desc' },
  });

  const columns = [
    { key: 'name', header: 'Name', sortable: true, cell: (u) => <span className="font-medium">{u.name}</span> },
    { key: 'email', header: 'Email', sortable: true, cell: (u) => <span className="text-muted-foreground">{u.email}</span> },
    { key: 'role', header: 'Role', sortable: true, cell: (u) => ROLE_LABELS[u.role] ?? u.role },
    {
      key: 'status',
      header: 'Status',
      cell: (u) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${
            u.isActive ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'
          }`}
        >
          {u.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      cell: (u) => <span className="text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</span>,
    },
  ];

  // icon buttons in the last column. async onClick -> button shows spinner / tick by itself
  const rowActions = [
    {
      label: 'Copy email',
      icon: Copy,
      onClick: (u) => navigator.clipboard.writeText(u.email),
    },
    // step 3 (Deactivate) will add here, e.g.
    // { label: 'Deactivate', icon: UserX, variant: 'destructive', confirm: 'Deactivate this user?',
    //   show: (u) => u.isActive,
    //   onClick: async (u, t) => { await deactivateUser(u.id); await t.reload(); } },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={`${table.total.toLocaleString()} ${table.total === 1 ? 'person' : 'people'} found`}
        actions={
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <UserPlus data-icon="inline-start" />
            Add user
          </Button>
        }
      />
      <DataTable
        table={table}
        columns={columns}
        rowActions={rowActions}
        searchPlaceholder="Search name, email, phone…"
        emptyText="No users match your search."
        filters={
          <>
            {!fixedRole && (
              <FilterSelect label="Roles" value={table.filters.role} onChange={(v) => table.setFilter('role', v)} options={ROLE_OPTIONS} />
            )}
            <FilterSelect
              label="Statuses"
              value={table.filters.status}
              onChange={(v) => table.setFilter('status', v)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' },
              ]}
            />
          </>
        }
      />
      <AddUserDialog open={addOpen} onOpenChange={setAddOpen} fixedRole={fixedRole} onCreated={table.reload} />
    </div>
  );
}