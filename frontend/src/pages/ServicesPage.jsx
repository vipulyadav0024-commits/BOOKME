import { useCallback, useEffect, useState } from 'react';
import { Clock, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Skeleton, Switch, Textarea } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { createService, deleteService, listServices, updateService } from '../api/services';
import { errorMessage } from '../api/client';
import { art, iconFor, SERVICE_ICONS } from '../lib/assets';
import { cn, formatPrice } from '../lib/format';

const EMPTY = { name: '', duration: 30, price: 0, description: '', icon: 'C1.png', isActive: true };
const DURATIONS = [15, 30, 45, 60, 90, 120];

export default function ServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // service object, or EMPTY for new
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    listServices()
      .then(({ data }) => setServices(data.services || []))
      .catch((e) => toast.error(errorMessage(e, 'Could not load services')))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: editing.name.trim(),
      duration: Number(editing.duration),
      price: Number(editing.price) || 0,
      description: editing.description,
      icon: editing.icon,
      isActive: editing.isActive,
    };
    try {
      if (editing._id) {
        const { data } = await updateService(editing._id, payload);
        setServices((list) => list.map((s) => (s._id === data.service._id ? data.service : s)));
        toast.success('Service updated');
      } else {
        const { data } = await createService(payload);
        setServices((list) => [data.service, ...list]);
        toast.success('Service created');
      }
      setEditing(null);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save service'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (service, isActive) => {
    setServices((list) => list.map((s) => (s._id === service._id ? { ...s, isActive } : s)));
    try {
      await updateService(service._id, { isActive });
    } catch (err) {
      setServices((list) => list.map((s) => (s._id === service._id ? { ...s, isActive: !isActive } : s)));
      toast.error(errorMessage(err, 'Could not update service'));
    }
  };

  const confirmDelete = async () => {
    setSaving(true);
    try {
      await deleteService(deleting._id);
      setServices((list) => list.filter((s) => s._id !== deleting._id));
      toast.success('Service deleted');
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete service'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Services"
        title="Shape what customers can book"
        text="Each service has a duration and a price. Active services appear on your public booking page."
        image={art.P6}
        action={<Button icon={Plus} onClick={() => setEditing({ ...EMPTY })}>New service</Button>}
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-52" />)}</div>
      ) : services.length === 0 ? (
        <Card>
          <EmptyState image={art.P6} title="Create your first service" text="Add what you offer, like a 30-minute consultation or a one-hour class." action={<Button icon={Plus} onClick={() => setEditing({ ...EMPTY })}>Add service</Button>} />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((s) => (
            <Card key={s._id} className={cn('flex flex-col p-5 transition', !s.isActive && 'opacity-70')}>
              <div className="flex items-start gap-4">
                <img src={iconFor(s.icon)} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-extrabold">{s.name}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone="slate"><Clock size={11} />{s.duration} min</Badge>
                    <Badge tone={s.price > 0 ? 'violet' : 'green'}>{formatPrice(s.price)}</Badge>
                  </div>
                </div>
              </div>
              <p className="mt-4 line-clamp-2 min-h-10 text-sm text-slate-500">{s.description || 'No description yet.'}</p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <label className="flex items-center gap-2.5 text-[13px] font-semibold text-slate-600">
                  <Switch checked={s.isActive} onChange={(v) => toggleActive(s, v)} label={`${s.name} active`} />
                  {s.isActive ? 'Bookable' : 'Hidden'}
                </label>
                <div className="flex gap-1">
                  <button onClick={() => setEditing({ ...s })} aria-label={`Edit ${s.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-700"><Pencil size={16} /></button>
                  <button onClick={() => setDeleting(s)} aria-label={`Delete ${s.name}`} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={16} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?._id ? 'Edit service' : 'New service'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button loading={saving} type="submit" form="service-form" icon={Sparkles}>{editing?._id ? 'Save changes' : 'Create service'}</Button>
          </>
        }
      >
        {editing && (
          <form id="service-form" onSubmit={save} className="space-y-4">
            <Input label="Service name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. Career coaching session" required />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Input label="Duration (minutes)" type="number" min={5} max={600} step={5} value={editing.duration} onChange={(e) => setEditing({ ...editing, duration: e.target.value })} required />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {DURATIONS.map((d) => (
                    <button type="button" key={d} onClick={() => setEditing({ ...editing, duration: d })} className={cn('rounded-lg px-2 py-1 text-[11px] font-bold', Number(editing.duration) === d ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}>{d}m</button>
                  ))}
                </div>
              </div>
              <Input label="Price (₹)" type="number" min={0} step={1} value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} hint="Enter 0 for a free service" />
            </div>
            <Textarea label="Description" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} placeholder="What will customers get?" />
            <div>
              <p className="mb-2 text-[13px] font-semibold text-slate-700">Icon</p>
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
                {Object.keys(SERVICE_ICONS).sort().map((key) => (
                  <button type="button" key={key} onClick={() => setEditing({ ...editing, icon: key })} aria-label={`Icon ${key}`} className={cn('overflow-hidden rounded-xl ring-offset-2 transition', editing.icon === key ? 'ring-2 ring-brand-600' : 'opacity-70 hover:opacity-100')}>
                    <img src={SERVICE_ICONS[key]} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        size="sm"
        title="Delete this service?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(null)}>Keep it</Button>
            <Button variant="danger" loading={saving} onClick={confirmDelete}>Delete</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600"><b>{deleting?.name}</b> will no longer be bookable. Existing bookings are kept.</p>
      </Modal>
    </>
  );
}
