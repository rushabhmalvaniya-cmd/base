import { useEffect, useState } from 'react';
import { getHealth } from '@/services/healthService';
import { Loader2 } from 'lucide-react';

function HealthStatus() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then((data) => setHealth(data))
      .catch(() => setHealth({ server: 'unreachable', db: 'unknown' }));
  }, []);

  const isUnreachable = health?.server === 'unreachable';

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs shadow-md transition-colors ${
        isUnreachable
          ? 'border-destructive/50 bg-destructive text-destructive-foreground'
          : 'border-border bg-background/95 text-foreground backdrop-blur'
      }`}
    >
      {!health ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
          <span className="text-muted-foreground">Checking...</span>
        </>
      ) : (
        <>
          <span
            className={`h-2 w-2 rounded-full ${
              isUnreachable ? 'bg-white animate-pulse' : 'bg-emerald-500'
            }`}
          />
          <div className="flex items-center gap-2">
            <span>
              <strong className="font-medium">Server:</strong> {health.server}
            </span>
            <span className="opacity-40">|</span>
            <span>
              <strong className="font-medium">DB:</strong> {health.db}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default HealthStatus;