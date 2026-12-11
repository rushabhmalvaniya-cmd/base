import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, Plus, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PeoplePicker from '@/components/projects/PeoplePicker';
import { getPodForm, submitPodForm } from '@/services/apis/publicPodService';

// PUBLIC page (no login, no sidebar): /pod-form/:cohortId/:token
function Shell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="size-9 rounded-lg object-contain" />
          <span className="text-sm text-muted-foreground">Botrus Workspace</span>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{title}</CardTitle>
            {subtitle && <CardDescription>{subtitle}</CardDescription>}
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </div>
  );
}

function Step({ n, title, hint, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {n}
        </span>
        <div>
          <h3 className="text-sm leading-6 font-medium">{title}</h3>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="sm:pl-9">{children}</div>
    </section>
  );
}

function FormBody({ data, cohortId, token, onDone, onRefresh }) {
  const { cohort, students } = data;
  const titleRef = useRef(null);
  const descRef = useRef(null); // title + description are uncontrolled: typing re-renders nothing
  const [members, setMembers] = useState([]);
  const [details, setDetails] = useState([]);
  const [error, setError] = useState('');

  // if the list refreshed and someone I picked is gone, drop them so I can never get stuck
  useEffect(() => {
    const ok = new Set(students.map((s) => s.userId));
    setMembers((m) => (m.every((id) => ok.has(id)) ? m : m.filter((id) => ok.has(id))));
  }, [students]);

  const outOfRange = members.length < cohort.podMin || members.length > cohort.podMax;
  const setDetail = (i, patch) => setDetails((list) => list.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));

  const submit = async () => {
    setError('');
    const title = titleRef.current?.value.trim() ?? '';
    if (!title) {
      setError('Please enter the pod name');
      throw new Error('validation');
    }
    try {
      await submitPodForm(cohortId, token, {
        title,
        description: descRef.current?.value ?? '',
        members,
        details,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit. Check your connection and try again.');
      onRefresh(); // somebody may have taken a partner meanwhile
      throw err;
    }
    onDone(title);
  };

    const need = cohort.podMin === cohort.podMax ? `${cohort.podMin}` : `${cohort.podMin} to ${cohort.podMax}`;

  return (
    <div className="space-y-7">
      <Step n={1} title="Name your pod" hint="Your project name or research paper title.">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="pod-title" className="text-sm font-medium">
              Pod name <span className="text-destructive">*</span>
            </label>
            <Input
              id="pod-title"
              ref={titleRef}
              placeholder="e.g. E-commerce site for local shops"
              maxLength={150}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="pod-desc" className="text-sm font-medium">
              Description <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <textarea
              id="pod-desc"
              ref={descRef}
              rows={2}
              maxLength={2000}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>
      </Step>

      <Step
        n={2}
        title="Choose your members"
        hint={`Select yourself and your partners (${need} students). Students already in a pod are not listed.`}
      >
        <PeoplePicker
          title="Members"
          people={students}
          value={members}
          onChange={setMembers}
          min={cohort.podMin}
          max={cohort.podMax}
        />
      </Step>

      <Step n={3} title="Extra details" hint="Optional. Anything staff should know, like a PDF name or a link.">
        <div className="space-y-2">
          {details.map((d, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                className="w-2/5 min-w-0"
                value={d.label}
                maxLength={40}
                onChange={(e) => setDetail(i, { label: e.target.value })}
                placeholder="e.g. PDF name"
              />
              <Input
                className="min-w-0"
                value={d.value}
                maxLength={300}
                onChange={(e) => setDetail(i, { value: e.target.value })}
                placeholder="Value"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Remove detail"
                onClick={() => setDetails((l) => l.filter((_, idx) => idx !== i))}
              >
                <X />
              </Button>
            </div>
          ))}
          {details.length < 12 && (
            <Button variant="outline" size="sm" onClick={() => setDetails((l) => [...l, { label: '', value: '' }])}>
              <Plus data-icon="inline-start" />
              Add detail
            </Button>
          )}
        </div>
      </Step>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="space-y-2">
        <Button className="w-full" onClick={submit} disabled={outOfRange} loadingText="Submitting…">
          Submit pod
        </Button>
        {outOfRange && (
          <p className="text-center text-xs text-muted-foreground">
            Select {need} members to submit. You have picked {members.length}.
          </p>
        )}
      </div>
    </div>
  );
  // return (
  //   <div className="space-y-4">
  //     <div className="space-y-1.5">
  //       <label className="text-sm font-medium">Pod name *</label>
  //       <Input ref={titleRef} placeholder="e.g. your project name or research paper title" maxLength={150} />
  //     </div>

  //     <div className="space-y-1.5">
  //       <label className="text-sm font-medium">Description</label>
  //       <textarea
  //         ref={descRef}
  //         rows={2}
  //         maxLength={2000}
  //         className="w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
  //       />
  //     </div>

  //     <div className="space-y-1">
  //       <PeoplePicker
  //         title="Pod members *"
  //         people={students}
  //         value={members}
  //         onChange={setMembers}
  //         min={cohort.podMin}
  //         max={cohort.podMax}
  //       />
  //       <p className="text-xs text-muted-foreground">Select yourself and your partners. Students already in a pod are not listed.</p>
  //     </div>

  //     <div className="space-y-1.5">
  //       <label className="text-sm font-medium">Extra details</label>
  //       {details.map((d, i) => (
  //         <div key={i} className="flex items-center gap-2">
  //           <Input className="w-2/5" value={d.label} maxLength={40} onChange={(e) => setDetail(i, { label: e.target.value })} placeholder="e.g. PDF name" />
  //           <Input value={d.value} maxLength={300} onChange={(e) => setDetail(i, { value: e.target.value })} placeholder="Value" />
  //           <Button variant="ghost" size="icon-sm" aria-label="Remove detail" onClick={() => setDetails((l) => l.filter((_, idx) => idx !== i))}>
  //             <X />
  //           </Button>
  //         </div>
  //       ))}
  //       {details.length < 12 && (
  //         <Button variant="outline" size="sm" onClick={() => setDetails((l) => [...l, { label: '', value: '' }])}>
  //           <Plus data-icon="inline-start" />
  //           Add detail
  //         </Button>
  //       )}
  //     </div>

  //     {error && <p className="text-sm text-destructive">{error}</p>}

  //     <Button className="w-full" onClick={submit} disabled={outOfRange} loadingText="Submitting…">
  //       Submit
  //     </Button>
  //   </div>
  // );
}

export default function PodFormPage() {
  const { cohortId, token } = useParams();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [done, setDone] = useState(null); // title of the pod just submitted
  const [round, setRound] = useState(0); // new round = brand-new empty form

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setData(null);
        setLoadError('');
      }
      try {
        const res = await getPodForm(cohortId, token);
        setData(res.data);
      } catch (err) {
        if (!silent) setLoadError(err.response?.data?.message || 'Could not load the form. Check your connection and try again.');
      }
    },
    [cohortId, token]
  );

  useEffect(() => {
    load();
  }, [load]);

  if (loadError) {
    return (
      <Shell title="Pod form">
        <p className="text-sm text-destructive">{loadError}</p>
        <Button className="mt-4" variant="outline" onClick={() => load()}>
          Try again
        </Button>
      </Shell>
    );
  }

  if (!data) {
    return (
      <Shell title="Pod form">
        <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
      </Shell>
    );
  }

  const { cohort } = data;
  const subtitle = [cohort.name, cohort.academicYear].filter(Boolean).join(' · ');

  if (done) {
    return (
      <Shell title="Response submitted" subtitle={subtitle}>
        <div className="flex items-start gap-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
          <p>
            Your pod <span className="font-medium">“{done}”</span> has been saved.
          </p>
        </div>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => {
            setDone(null);
            setRound((r) => r + 1);
            load();
          }}
        >
          Submit another response
        </Button>
      </Shell>
    );
  }

  if (!cohort.open) {
    return (
      <Shell title="Pod form" subtitle={subtitle}>
        <p className="text-sm text-muted-foreground">This form is closed right now. Please ask your staff.</p>
      </Shell>
    );
  }

  return (
    <Shell title="Create your pod" subtitle={subtitle}>
      <FormBody
        key={round}
        data={data}
        cohortId={cohortId}
        token={token}
        onDone={setDone}
        onRefresh={() => load({ silent: true })}
      />
    </Shell>
  );
}