import { useState } from 'react';
import { CATEGORIES, categoryThemes } from '../lib/categories';
import { toLocalInput } from '../lib/dates';

/**
 * Create or edit an event. Seats are set only on creation; after that the
 * admin uses "Add seats", so the seat count only changes through bookings,
 * cancellations and additions.
 */
export default function EventForm({ event, onSubmit, onCancel }) {
  const editing = Boolean(event);
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'concert',
    startsAt: event ? toLocalInput(event.startsAt) : '',
    price: event ? String(event.price) : '',
    imageUrl: event?.imageUrl ?? '',
    seatsAvailable: '',
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : '',
      price: form.price === '' ? '' : Number(form.price),
      imageUrl: form.imageUrl.trim() || null,
    };
    if (!editing) payload.seatsAvailable = form.seatsAvailable === '' ? '' : Number(form.seatsAvailable);

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Event code" id="code">
        <input id="code" value={form.code} onChange={set('code')} placeholder="e.g. SUN-25" className={`${inputClass} font-mono uppercase`} />
      </Field>
      <Field label="Category" id="category">
        <select id="category" value={form.category} onChange={set('category')} className={inputClass}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryThemes[c].label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Name" id="name" wide>
        <input id="name" value={form.name} onChange={set('name')} className={inputClass} />
      </Field>
      <Field label="Venue" id="venue" wide>
        <input id="venue" value={form.venue} onChange={set('venue')} className={inputClass} />
      </Field>
      <Field label="Date & time" id="startsAt">
        <input id="startsAt" type="datetime-local" value={form.startsAt} onChange={set('startsAt')} className={inputClass} />
      </Field>
      <Field label="Ticket price (₹)" id="price">
        <input id="price" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} className={inputClass} />
      </Field>
      <Field label="Poster image URL (optional)" id="imageUrl" wide>
        <div className="flex items-center gap-3">
          <input
            id="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={set('imageUrl')}
            placeholder="https://… (leave empty to use the artwork)"
            className={inputClass}
          />
          {form.imageUrl.trim() && (
            <img src={form.imageUrl.trim()} alt="Poster preview" className="h-12 w-16 shrink-0 rounded-lg object-cover ring-1 ring-ink/15" />
          )}
        </div>
      </Field>
      {!editing && (
        <Field label="Seats" id="seatsAvailable">
          <input id="seatsAvailable" type="number" min="0" step="1" value={form.seatsAvailable} onChange={set('seatsAvailable')} className={inputClass} />
        </Field>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-stamp/10 px-3 py-2 text-sm font-semibold text-stamp-dark sm:col-span-2">
          {error}
        </p>
      )}

      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className="flex-1 rounded-xl bg-ink px-4 py-3 font-bold text-paper hover:bg-stamp disabled:opacity-60">
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-xl px-4 py-3 font-bold underline">
          Cancel
        </button>
      </div>
    </form>
  );
}

const inputClass =
  'w-full rounded-xl border-2 border-ink/15 bg-white/80 px-3 py-2.5 focus:border-ink focus:outline-none';

function Field({ label, id, wide, children }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}
