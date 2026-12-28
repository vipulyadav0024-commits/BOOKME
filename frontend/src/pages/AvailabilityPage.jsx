import { useEffect, useMemo, useState } from 'react';
import { CopyCheck, Plus, Save, Trash2 } from 'lucide-react';
import { Button, Card, PageHeader, Skeleton, Switch } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { getAvailability, saveAvailability } from '../api/availability';
import { errorMessage } from '../api/client';
import { art } from '../lib/assets';
import { cn, formatTime } from '../lib/format';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // show Monday first
const DEFAULT_SLOT = { startTime: '09:00', endTime: '17:00' };

const serialize = (week) => JSON.stringify(week);

export default function AvailabilityPage() {
  const toast = useToast();
  const [week, setWeek] = useState(null); // { [dayOfWeek]: slots[] }
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getAvailability()
      .then(({ data }) => {
        const next = Object.fromEntries(DAYS.map((_, i) => [i, []]));
        (data.availability || []).forEach((d) => { next[d.dayOfWeek] = d.slots || []; });
        setWeek(next);
        setSaved(serialize(next));
      })
      .catch((e) => toast.error(errorMessage(e, 'Could not load availability')));
  }, [toast]);

  const dirty = useMemo(() => week && serialize(week) !== saved, [week, saved]);

  const setSlots = (day, slots) => setWeek((w) => ({ ...w, [day]: slots }));

  const updateSlot = (day, index, field, value) => {
    const slots = week[day].map((slot, i) => (i === index ? { ...slot, [field]: value } : slot));
    setSlots(day, slots);
  };

  const addSlot = (day) => {
    const slots = week[day];
    if (!slots.length) return setSlots(day, [{ ...DEFAULT_SLOT }]);
    const last = [...slots].sort((a, b) => a.endTime.localeCompare(b.endTime)).at(-1);
    const startH = parseInt(last.endTime.split(':')[0], 10);
    if (startH >= 22) return toast.error('No room left in the day for another slot');
    const pad = (n) => String(n).padStart(2, '0');
    setSlots(day, [...slots, { startTime: `${pad(startH + 1)}:00`, endTime: `${pad(Math.min(23, startH + 2))}:00` }]);
  };

  const copyToWeekdays = (day) => {
    setWeek((w) => ({ ...w, ...Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, w[day].map((s) => ({ ...s }))])) }));
    toast.info(`${DAYS[day]}'s hours copied to Mon–Fri. Save to apply.`);
  };

  const problemFor = (slots) => {
    const sorted = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (let i = 0; i < sorted.length; i += 1) {
      if (sorted[i].startTime >= sorted[i].endTime) return 'End time must be after start time';
      if (i > 0 && sorted[i].startTime < sorted[i - 1].endTime) return 'Time slots overlap';
    }
    return null;
  };

  const save = async () => {
    const bad = Object.entries(week).find(([, slots]) => problemFor(slots));
    if (bad) return toast.error(`${DAYS[bad[0]]}: ${problemFor(bad[1])}`);

    const previous = JSON.parse(saved);
    const changed = Object.keys(week).filter((d) => JSON.stringify(week[d]) !== JSON.stringify(previous[d]));
    setSaving(true);
    try {
      await Promise.all(changed.map((d) => saveAvailability({ dayOfWeek: Number(d), slots: week[d] })));
      setSaved(serialize(week));
      toast.success('Availability saved');
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save availability'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Availability"
        title="When can people book you?"
        text="Set your weekly hours. Customers only see time slots that fit inside these windows."
        image={art.P2}
        action={<Button icon={Save} loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button>}
      />

      {!week ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <div className="space-y-3">
          {ORDER.map((day) => {
            const slots = week[day];
            const open = slots.length > 0;
            const problem = problemFor(slots);
            return (
              <Card key={day} className={cn('p-5 transition', !open && 'bg-slate-50/60')}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <div className="flex w-52 shrink-0 items-center gap-3">
                    <Switch checked={open} onChange={(v) => setSlots(day, v ? [{ ...DEFAULT_SLOT }] : [])} label={`${DAYS[day]} open`} />
                    <div>
                      <p className="font-extrabold">{DAYS[day]}</p>
                      <p className="text-xs text-slate-500">{open ? `${slots.length} window${slots.length > 1 ? 's' : ''}` : 'Unavailable'}</p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {open ? (
                      slots.map((slot, i) => (
                        <div key={i} className="flex flex-wrap items-center gap-2.5">
                          <input type="time" value={slot.startTime} onChange={(e) => updateSlot(day, i, 'startTime', e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" aria-label="Start time" />
                          <span className="text-slate-400">to</span>
                          <input type="time" value={slot.endTime} onChange={(e) => updateSlot(day, i, 'endTime', e.target.value)} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100" aria-label="End time" />
                          <span className="hidden text-xs text-slate-400 sm:inline">{formatTime(slot.startTime)} – {formatTime(slot.endTime)}</span>
                          <button onClick={() => setSlots(day, slots.filter((_, idx) => idx !== i))} aria-label="Remove window" className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 md:ml-0"><Trash2 size={16} /></button>
                        </div>
                      ))
                    ) : (
                      <p className="pt-2 text-sm text-slate-400">Toggle on to add working hours.</p>
                    )}
                    {problem && <p className="text-xs font-semibold text-rose-600">{problem}</p>}
                  </div>

                  {open && (
                    <div className="flex gap-2 md:flex-col md:items-end">
                      <Button size="sm" variant="soft" icon={Plus} onClick={() => addSlot(day)}>Add window</Button>
                      <Button size="sm" variant="ghost" icon={CopyCheck} onClick={() => copyToWeekdays(day)}>Copy to Mon–Fri</Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
