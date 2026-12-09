import { useEffect, useState } from 'react';
import { getHealth } from '@/services/healthService';
import { Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

function HealthStatus() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then((data) => setHealth(data))
      .catch(() => setHealth({ server: 'unreachable', db: 'unknown' }));
  }, []);

  const isUnreachable = health?.server === 'unreachable';

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Alert
        variant={isUnreachable ? 'destructive' : 'default'}
        className="w-auto py-2 px-3 backdrop-blur bg-background/95"
      >
        <AlertDescription className="flex items-center gap-2.5 text-xs">
          {!health ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
              <span>Checking...</span>
            </>
          ) : (
            <>
              <span
                className={`h-2 w-2 rounded-full ${
                  isUnreachable
                    ? 'bg-destructive animate-pulse'
                    : 'bg-emerald-500'
                }`}
              />
              <span className="flex items-center gap-2">
                <span>
                  <strong className="font-medium">Server:</strong> {health.server}
                </span>
                <span className="opacity-40">|</span>
                <span>
                  <strong className="font-medium">DB:</strong> {health.db}
                </span>
              </span>
            </>
          )}
        </AlertDescription>
      </Alert>
    </div>
  );
}

export default HealthStatus;