import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext({ labels: {}, setLabel: () => {} });

export function BreadcrumbProvider({ children }) {
  const [labels, setLabels] = useState({});
  const setLabel = useCallback(
    (key, label) => setLabels((l) => (l[key] === label ? l : { ...l, [key]: label })),
    []
  );
  const value = useMemo(() => ({ labels, setLabel }), [labels, setLabel]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useBreadcrumbLabels = () => useContext(Ctx).labels;

/** Call inside a page: useBreadcrumbLabel(cohortId, cohort?.name) */
export function useBreadcrumbLabel(key, label) {
  const { setLabel } = useContext(Ctx);
  useEffect(() => {
    if (key && label) setLabel(key, label);
  }, [key, label, setLabel]);
}