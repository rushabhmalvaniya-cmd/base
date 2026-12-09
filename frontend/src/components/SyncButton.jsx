import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SyncButton({ onClick, label = 'Sync' }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      loadingText="Syncing…"
      successText="Synced"
      errorText="Failed"
    >
      <RefreshCw data-icon="inline-start" />
      {label}
    </Button>
  );
}