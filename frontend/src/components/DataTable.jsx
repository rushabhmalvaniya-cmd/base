import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import SyncButton from '@/components/SyncButton';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

const DEFAULT_COL_WIDTH = 160; // used by frozen columns when no width is given

const ALL = '__all__'; // the select cannot hold '' so "All" uses this and is turned back into ''

/** Dropdown for the `filters` slot: <FilterSelect label="Roles" value=… onChange=… options=[{value,label}] /> */
export function FilterSelect({ label, value, onChange, options, className }) {
  const items = [{ value: ALL, label: `All ${label.toLowerCase()}` }, ...options];
  return (
    <Select
      items={items}
      value={value || ALL}
      onValueChange={(v) => onChange(v === ALL ? '' : v)}
    >
      <SelectTrigger aria-label={`Filter by ${label}`} className={cn('min-w-32', className)}>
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
  );
}

/**
 * Reusable server-side table. Pair it with useServerTable.
 *
 * COLUMN OPTIONS
 *   key        unique id (also the sort field sent to the server unless sortKey is set)
 *   header     header text
 *   cell       (row) => node          (default: row[key])
 *   sortable   true -> clickable header
 *   sortKey    field name for the server if different from key
 *   width      px number (needed for frozen columns, optional otherwise)
 *   sticky     'left' | 'right'       freeze this column while scrolling sideways
 *   align      'right' | 'center'
 *
 * ROW ACTIONS  (icon buttons in the last column, frozen on the right by default)
 *   { label, icon, onClick: async (row, table) => {}, variant, show: (row) => bool,
 *     confirm: 'Are you sure?' }
 *   onClick can be async: the button shows spinner / tick / error by itself.
 *   Throw inside it (after showing your message) to get the error state.
 */
export default function DataTable({
  table,
  columns,
  rowKey = 'id',
  rowActions,
  actionsHeader = 'Actions',
  actionsWidth = 110,
  stickyActions = true,
  filters, // node: dropdowns etc. shown next to the search box
  toolbarRight, // node: extra buttons (e.g. "Add user") shown on the right of the toolbar
  searchable = true,
  searchPlaceholder = 'Search…',
  refresh = true,
  emptyText = 'No results found.',
  className,
}) {
  const hasActions = !!rowActions?.length;
  const all = hasActions
    ? [
        ...columns,
        {
          key: '__actions',
          header: actionsHeader,
          width: actionsWidth,
          sticky: stickyActions ? 'right' : undefined,
          align: 'right',
          cell: (row) => (
            <div className="flex items-center justify-end gap-1">
              {rowActions
                .filter((a) => !a.show || a.show(row))
                .map((a) => (
                  <Button
                    key={a.label}
                    variant={a.variant ?? 'ghost'}
                    size="icon-sm"
                    aria-label={a.label}
                    title={a.label}
                    onClick={() => {
                      if (a.confirm && !window.confirm(a.confirm)) return; // sync -> no button state
                      return a.onClick(row, table); // async -> button shows loading / success / error
                    }}
                  >
                    {a.icon ? <a.icon /> : a.label}
                  </Button>
                ))}
            </div>
          ),
        },
      ]
    : columns;

  // ---- frozen columns: work out how far from the edge each one sticks ----
  const widthOf = (c) => c.width ?? DEFAULT_COL_WIDTH;
  const leftOffset = {};
  const rightOffset = {};
  let acc = 0;
  for (const c of all) {
    if (c.sticky === 'left') {
      leftOffset[c.key] = acc;
      acc += widthOf(c);
    }
  }
  acc = 0;
  for (const c of [...all].reverse()) {
    if (c.sticky === 'right') {
      rightOffset[c.key] = acc;
      acc += widthOf(c);
    }
  }
  const lastLeftKey = [...all].reverse().find((c) => c.sticky === 'left')?.key;
  const firstRightKey = all.find((c) => c.sticky === 'right')?.key;
  const hasSticky = all.some((c) => c.sticky);

  const cellProps = (c, isHeader) => {
    const align = c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : '';
    if (!c.sticky) {
      return {
        className: cn(align, 'group-hover:bg-muted/40'),
        style: c.width ? { width: c.width, minWidth: c.width } : undefined,
      };
    }
    const w = widthOf(c);
    const style = { width: w, minWidth: w, maxWidth: w, position: 'sticky', zIndex: isHeader ? 3 : 1 };
    if (c.sticky === 'left') style.left = leftOffset[c.key];
    else style.right = rightOffset[c.key];
    return {
      style,
      className: cn(
        align,
        'truncate',
        isHeader ? 'bg-muted' : 'bg-background group-hover:bg-muted',
        c.key === lastLeftKey && 'border-r',
        c.key === firstRightKey && 'border-l'
      ),
    };
  };

  const { total, page, totalPages, limit, loading } = table;
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
       <div className={cn('w-full min-w-0 max-w-full space-y-3', className)}>
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {searchable && (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={table.search}
              onChange={(e) => table.setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search table"
              className="pl-8"
            />
          </div>
        )}
            {filters}
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          {toolbarRight}
          {refresh && <SyncButton label="Refresh" onClick={table.reload} />}
        </div>
      </div>

      {table.error && <p className="text-sm text-destructive">{table.error}</p>}

      {/* table */}
      <ScrollArea className="w-full max-w-full rounded-lg border">
        <table className={cn('w-full text-sm mb-4', hasSticky && 'min-w-max')}>
          <thead className="border-b text-left text-xs text-muted-foreground">
            <tr className="bg-muted">
              {all.map((c) => {
                const p = cellProps(c, true);
                const sortField = c.sortKey ?? c.key;
                const sorted = table.sortBy === sortField;
                return (
                  <th
                    key={c.key}
                    style={p.style}
                    aria-sort={sorted ? (table.order === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn('px-3 py-2 font-medium', p.className)}
                  >
                    {c.sortable ? (
                      <button
                        type="button"
                        onClick={() => table.toggleSort(sortField)}
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        {c.header}
                        {sorted &&
                          (table.order === 'asc' ? (
                            <ChevronUp className="size-3" />
                          ) : (
                            <ChevronDown className="size-3" />
                          ))}
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className={cn('transition-opacity', loading && 'opacity-60')}>
            {table.rows.length === 0 ? (
              <tr>
                <td colSpan={all.length} className="px-3 py-10 text-center text-muted-foreground">
                  {loading ? 'Loading…' : emptyText}
                </td>
              </tr>
            ) : (
              table.rows.map((row) => (
                <tr key={row[rowKey]} className="group border-b last:border-0">
                  {all.map((c) => {
                    const p = cellProps(c, false);
                    return (
                      <td key={c.key} style={p.style} className={cn('px-3 py-2', p.className)}>
                        {c.cell ? c.cell(row) : (row[c.key] ?? '—')}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* pagination */}
      <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <span>
          Showing {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={table.pageSizes.map((n) => ({ value: String(n), label: `${n} / page` }))}
            value={String(limit)}
            onValueChange={(v) => table.setLimit(v)}
          >
            <SelectTrigger aria-label="Rows per page" className="min-w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="top">
              {table.pageSizes.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} / page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={page <= 1 || loading}
            onClick={() => table.setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
                    <span className="min-w-20 text-center whitespace-nowrap">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={page >= totalPages || loading}
            onClick={() => table.setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}