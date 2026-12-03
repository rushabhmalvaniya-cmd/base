import { useEffect, useState } from 'react';
import { getHealth } from '@/services/healthService';
// added new thing

function HealthStatus() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    getHealth()
      .then((data) => setHealth(data))
      .catch(() => setHealth({ server: 'unreachable', db: 'unknown' }));
  }, []);

  if (!health) return <p>Checking backend...</p>;

  return (
    <div>
      <p>Server: {health.server}</p>
      <p>DB: {health.db}</p>
    </div>
  );
}

export default HealthStatus;