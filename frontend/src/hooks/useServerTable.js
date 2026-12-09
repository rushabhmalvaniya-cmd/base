import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

// default: backend answers { users | rows, total, totalPages, page }
const defaultMap = (d) => ({
  rows: d.rows ?? d.users ?? [],
  total: d.total ?? 0,
  totalPages: d.totalPages ?? 1,
  page: d.page ?? 1,
});

/**
 * Server-side table state (search, filters, sort, page) kept in the URL.
 *
 *   const table = useServerTable({
 *     fetcher: getUsers,                 // (params, { signal }) => axios promise
 *     filterKeys: ['role', 'status'],    // extra filters you want in the URL
 *     fixed: { role: 'admin' },          // filters the user cannot change
 *     defaults: { sortBy: 'createdAt', order: 'desc', limit: 25 },
 *   });
 *
 * Pass `table` to <DataTable table={table} ... />.
 */
export default function useServerTable({
  fetcher,
  filterKeys = [],
  fixed = {},
  defaults = {},
  pageSizes = [10, 25, 50, 100],
  mapResponse = defaultMap,
  debounceMs = 300,
}) {
  const [params, setParams] = useSearchParams();

  const defSortBy = defaults.sortBy || '';
  const defOrder = defaults.order === 'asc' ? 'asc' : 'desc';
  const defLimit = pageSizes.includes(defaults.limit) ? defaults.limit : 25;

  // ---- read everything from the URL ----
  const urlQ = params.get('q') || '';
  const sortBy = params.get('sortBy') || defSortBy;
  const order = params.get('order') ? (params.get('order') === 'asc' ? 'asc' : 'desc') : defOrder;
  const page = Math.max(Number(params.get('page')) || 1, 1);
  const limitParam = Number(params.get('limit'));
  const limit = pageSizes.includes(limitParam) ? limitParam : defLimit;

  const filters = {};
  for (const k of filterKeys) filters[k] = fixed[k] ?? params.get(k) ?? '';
  const filterKey = JSON.stringify(filters); // stable value to use in dependency lists

  const [search, setSearch] = useState(urlQ);
  const [data, setData] = useState({ rows: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // change URL params; goes back to page 1 unless `page` is part of the change
  const update = useCallback(
    (patch) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === '' || v == null) next.delete(k);
            else next.set(k, String(v));
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  // typing waits, then updates the URL -> one request instead of one per key
  useEffect(() => {
    if (search.trim() === urlQ) return;
    const t = setTimeout(() => update({ q: search.trim() }), debounceMs);
    return () => clearTimeout(t);
  }, [search, urlQ, update, debounceMs]);

  // URL changed from outside (e.g. the global search popup) -> show it in the box
  useEffect(() => {
    setSearch((s) => (s.trim() === urlQ ? s : urlQ));
  }, [urlQ]);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const res = await fetcher(
          { q: urlQ, ...JSON.parse(filterKey), sortBy, order, page, limit },
          { signal }
        );
        setData(mapResponse(res.data));
      } catch (err) {
        if (err.code === 'ERR_CANCELED') return;
        setError(err.response?.data?.message || 'Could not load data');
        throw err; // lets a Refresh button show its error state
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    // fetcher / mapResponse are meant to be stable functions
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [urlQ, filterKey, sortBy, order, page, limit]
  );

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal).catch(() => {});
    return () => ctrl.abort(); // filters changed again -> drop the older request
  }, [load]);

  return {
    // data
    rows: data.rows,
    total: data.total,
    totalPages: data.totalPages,
    page: data.page, // the server may clamp a too-high page
    limit,
    pageSizes,
    loading,
    error,
    // search
    search,
    setSearch,
    // filters
    filters,
    setFilter: (key, value) => !(key in fixed) && update({ [key]: value }),
    // sort
    sortBy,
    order,
    toggleSort: (key) =>
      update({ sortBy: key, order: sortBy === key && order === 'asc' ? 'desc' : 'asc' }),
    // paging
    setPage: (p) => update({ page: p }),
    setLimit: (n) => update({ limit: n }),
    // reload the current view (throws on failure, so it works inside an async Button onClick)
    reload: () => load(),
  };
}