import { Fragment } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { NAV, ROLE_LABELS } from '@/config/roles';
import { useBreadcrumbLabels } from '@/context/BreadcrumbContext';

const SEGMENT_LABELS = { pods: 'Pods', profile: 'Profile' };
const isId = (s) => /^[0-9a-f]{24}$/i.test(s);
const pretty = (s) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ');

export default function Crumbs() {
  const { role } = useParams();
  const { pathname } = useLocation();
  const labels = useBreadcrumbLabels();

  const segs = pathname.split('/').filter(Boolean).slice(1); // everything after /:role
  const crumbs = [{ label: ROLE_LABELS[role], to: `/${role}` }];

  if (segs.length === 0) {
    crumbs.push({ label: NAV[role]?.find((i) => !i.slug)?.label ?? 'Dashboard' });
  }
  segs.forEach((seg, i) => {
    const to = `/${role}/${segs.slice(0, i + 1).join('/')}`;
    const label =
      i === 0
        ? (NAV[role]?.find((n) => n.slug === seg)?.label ?? SEGMENT_LABELS[seg] ?? pretty(seg))
        : (labels[seg] ?? SEGMENT_LABELS[seg] ?? (isId(seg) ? '…' : pretty(seg)));
    crumbs.push({ label, to });
  });

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={c.to ?? c.label}>
              {i > 0 && <BreadcrumbSeparator />}
              <BreadcrumbItem className="min-w-0 max-w-[9rem] sm:max-w-[16rem]">
                {last ? (
                  <BreadcrumbPage className="block truncate">{c.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink className="block truncate" render={<Link to={c.to} />}>
                    {c.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}