import { ALL_FEATURES } from '@/config/cohort';

export default function FeatureBadges({ features = {} }) {
  const on = ALL_FEATURES.filter((f) => features[f.key]);
  if (!on.length) return <span className="text-xs text-muted-foreground">No tools enabled</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {on.map((f) => (
        <span key={f.key} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
          {f.label}
        </span>
      ))}
    </div>
  );
}