import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Loader2, Save, ShieldCheck, UserRound } from 'lucide-react';
import { apiFetch, getToken } from '../lib/api';
import { CITIES, DIETS } from '../lib/constants';

const fieldClass = 'mt-1.5 w-full rounded-xl border border-gray-700 bg-gray-900 px-3.5 py-3 text-sm text-white outline-none transition focus:border-orange-400';

export default function ProfilePage({ user, onUserUpdated }) {
  const [form, setForm] = useState({
    name: user.name || '',
    address: user.address || '',
    city: user.city || CITIES[0],
    diet: user.diet || DIETS[0],
    allergens: (user.allergens || []).join(', '),
    budget: user.budget ?? 500,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({
      name: user.name || '',
      address: user.address || '',
      city: user.city || CITIES[0],
      diet: user.diet || DIETS[0],
      allergens: (user.allergens || []).join(', '),
      budget: user.budget ?? 500,
    });
  }, [user]);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const updated = await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          ...form,
          address: form.address.trim(),
          budget: Number(form.budget),
          allergens: form.allergens.split(',').map(item => item.trim().toLowerCase()).filter(Boolean),
        }),
      }, getToken());
      onUserUpdated?.(updated);
      setSaved(true);
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-7 px-5 py-8 sm:px-8 lg:px-10">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">Made for your table</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white">Your profile</h1>
        <p className="mt-2 text-sm text-gray-400">Keep your city and food preferences up to date so Genie can personalize suggestions and flag menu conflicts.</p>
      </header>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/5 p-4">
        <ShieldCheck size={19} className="mt-0.5 shrink-0 text-emerald-400" />
        <p className="text-sm leading-6 text-gray-300">Allergen and diet information is used to flag dishes and guard cart additions. Always confirm ingredient details with the restaurant for serious allergies.</p>
      </div>

      <form onSubmit={saveProfile} className="space-y-5 rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-7">
        <div className="flex items-center gap-3 border-b border-gray-800 pb-5">
          <div className="rounded-xl bg-orange-500/10 p-3 text-orange-300"><UserRound size={20} /></div>
          <div>
            <p className="font-bold text-white">{user.email || 'Your account'}</p>
            <p className="mt-1 text-xs text-gray-500">Profile preferences</p>
          </div>
        </div>

        <label className="block text-sm font-medium text-gray-300">Name
          <input required maxLength={100} className={fieldClass} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
        </label>

        <label className="block text-sm font-medium text-gray-300">Delivery address
          <input maxLength={500} className={fieldClass} value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} placeholder="Street, area, landmark" />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-gray-300">City
            <select className={fieldClass} value={form.city} onChange={event => setForm({ ...form, city: event.target.value })}>
              {CITIES.map(city => <option key={city} value={city}>{city}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-gray-300">Food preference
            <select className={fieldClass} value={form.diet} onChange={event => setForm({ ...form, diet: event.target.value })}>
              {DIETS.map(diet => <option key={diet} value={diet}>{diet === 'nonveg' ? 'Non-veg' : diet[0].toUpperCase() + diet.slice(1)}</option>)}
            </select>
          </label>
        </div>

        <label className="block text-sm font-medium text-gray-300">Allergens
          <input className={fieldClass} value={form.allergens} onChange={event => setForm({ ...form, allergens: event.target.value })} placeholder="Peanut, dairy (comma-separated)" />
          <span className="mt-1.5 block text-xs font-normal text-gray-500">Separate multiple allergens with commas.</span>
        </label>

        <label className="block text-sm font-medium text-gray-300">Typical meal budget (₹)
          <input type="number" min="0" max="2147483647" step="1" required className={fieldClass} value={form.budget} onChange={event => setForm({ ...form, budget: event.target.value })} />
        </label>

        {error && <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300"><AlertCircle size={16} />{error}</p>}
        {saved && <p role="status" className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-300"><Check size={16} />Profile saved.</p>}

        <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-bold text-white transition hover:bg-orange-400 disabled:opacity-50 sm:w-auto">
          {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />} Save preferences
        </button>
      </form>
    </div>
  );
}
