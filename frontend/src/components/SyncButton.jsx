import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function SyncButton({ onClick, syncing = false, label = 'Sync' }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} disabled={syncing} className="gap-2">
      <RefreshCw className={syncing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
      <span>{syncing ? 'Syncing…' : label}</span>
    </Button>
  );
}