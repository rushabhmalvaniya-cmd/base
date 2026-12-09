import { Navigate, useParams } from 'react-router-dom';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NAV } from '@/config/roles';

export default function RolePage() {
  const { role, page } = useParams();
  const item = NAV[role]?.find((i) => i.slug === page);
  if (!item) return <Navigate to={`/${role}`} replace />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{item.label}</CardTitle>
        <CardDescription>This page is not built yet.</CardDescription>
      </CardHeader>
    </Card>
  );
}