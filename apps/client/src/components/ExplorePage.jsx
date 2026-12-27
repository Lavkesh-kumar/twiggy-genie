import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Clock3, Leaf, Loader2, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import { apiFetch, getToken } from '../lib/api';
import { CITIES } from '../lib/constants';

const fieldClass = 'w-full rounded-xl border border-gray-700 bg-gray-900 px-3.5 py-3 text-sm text-white outline-none transition focus:border-orange-400';

export default function ExplorePage({ user, onCartUpdate }) {
  const [filters, setFilters] = useState({ city: user.city, cuisine: '', max_price: '', min_rating: '', veg_only: false, jain_only: false });
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [menu, setMenu] = useState(null);
  const [menuLoading, setMenuLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    Object.entries(appliedFilters).forEach(([key, value]) => {
      if (value !== '' && value !== false && value != null) params.set(key, String(value));
    });
    try {
      setRestaurants(await apiFetch(`/api/restaurants?${params}`, {}, getToken()));
    } catch (err) {
      setError(err.message || 'Could not load restaurants.');
    } finally {
      setLoading(false);
    }
  }, [appliedFilters]);

  useEffect(() => { loadRestaurants(); }, [loadRestaurants]);

  async function submitFilters(event) {
    event.preventDefault();
    setSelectedId('');
    setMenu(null);
    setAppliedFilters({ ...filters });
  }

  async function toggleMenu(restaurant) {
    if (selectedId === restaurant.id) {
      setSelectedId('');
      setMenu(null);
      return;
    }
    setSelectedId(restaurant.id);
    setMenu(null);
    setMenuLoading(true);
    setActionMessage('');
    setActionError('');
    try {
      setMenu(await apiFetch(`/api/restaurants/${restaurant.id}/menu`, {}, getToken()));
    } catch (err) {
      setActionError(err.message || 'Could not load this menu.');
    } finally {
      setMenuLoading(false);
    }
  }

  async function addDish(dish) {
    setActionMessage('');
    setActionError('');
    try {
      await apiFetch('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ dish_id: dish.id, quantity: 1 }),
      }, getToken());
      setActionMessage(`${dish.name} added to your cart.`);
      onCartUpdate?.();
    } catch (err) {
      setActionError(err.message || 'Could not add this dish.');
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-5 py-8 sm:px-8 lg:px-10">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">Find your next favorite</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white">Explore restaurants</h1>
        <p className="mt-2 text-sm text-gray-400">Browse open kitchens in {user.city}. Your diet and allergen flags are included on every menu.</p>
      </header>

      <form onSubmit={submitFilters} className="grid gap-3 rounded-2xl border border-gray-800 bg-gray-900/80 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <label className="text-xs font-medium text-gray-400">
          City
          <select className={`${fieldClass} mt-1.5`} value={filters.city} onChange={event => setFilters({ ...filters, city: event.target.value })}>
            {CITIES.map(city => <option key={city} value={city}>{city}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-400">
          Cuisine
          <input className={`${fieldClass} mt-1.5`} value={filters.cuisine} onChange={event => setFilters({ ...filters, cuisine: event.target.value })} placeholder="South Indian, pizza…" />
        </label>
        <label className="text-xs font-medium text-gray-400">
          Max dish price
          <select className={`${fieldClass} mt-1.5`} value={filters.max_price} onChange={event => setFilters({ ...filters, max_price: event.target.value })}>
            <option value="">Any</option>
            <option value="200">Up to ₹200</option>
            <option value="400">Up to ₹400</option>
            <option value="700">Up to ₹700</option>
          </select>
        </label>
        <label className="text-xs font-medium text-gray-400">
          Min rating
          <select className={`${fieldClass} mt-1.5`} value={filters.min_rating} onChange={event => setFilters({ ...filters, min_rating: event.target.value })}>
            <option value="">Any</option>
            <option value="3.5">3.5+</option>
            <option value="4">4.0+</option>
            <option value="4.5">4.5+</option>
          </select>
        </label>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2 sm:col-span-2 lg:col-span-1 lg:flex-col lg:items-start lg:justify-center">
          <label className="flex items-center gap-2 text-xs text-gray-300"><input type="checkbox" checked={filters.veg_only} onChange={event => setFilters({ ...filters, veg_only: event.target.checked })} className="accent-orange-500" /> Veg options</label>
          <label className="flex items-center gap-2 text-xs text-gray-300"><input type="checkbox" checked={filters.jain_only} onChange={event => setFilters({ ...filters, jain_only: event.target.checked })} className="accent-orange-500" /> Jain-friendly</label>
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-400 sm:col-span-2 lg:col-span-1">
          <Search size={16} /> Search
        </button>
      </form>

      {actionMessage && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">{actionMessage}</p>}
      {actionError && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{actionError}</p>}

      <div className="flex items-center justify-between text-sm text-gray-400">
        <span>{loading ? 'Searching restaurants…' : `${restaurants.length} restaurants found`}</span>
        {loading && <Loader2 size={16} className="animate-spin text-orange-400" />}
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} /> <span className="flex-1">{error}</span>
          <button onClick={loadRestaurants} className="font-semibold underline">Try again</button>
        </div>
      )}

      {!loading && !error && restaurants.length === 0 && (
        <div className="rounded-2xl border border-gray-800 bg-gray-900 p-10 text-center">
          <span className="text-4xl">🍽️</span>
          <h2 className="mt-4 font-bold text-white">No matches this time</h2>
          <p className="mt-2 text-sm text-gray-400">Try another cuisine or relax a filter.</p>
        </div>
      )}

      <div className="space-y-4">
        {restaurants.map(restaurant => (
          <article key={restaurant.id} className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-300/20 to-rose-500/20 text-3xl">🍛</div>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-lg font-bold text-white">{restaurant.name}</h2>
                <p className="mt-1 text-sm text-gray-400">{restaurant.cuisine} <span className="px-1 text-gray-600">·</span> <MapPin size={13} className="inline" /> {restaurant.city}</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-400">
                  <span><Star size={13} className="mr-1 inline text-amber-400" />{Number(restaurant.rating).toFixed(1)}</span>
                  <span><Clock3 size={13} className="mr-1 inline text-blue-300" />~{restaurant.estimated_eta_minutes} min</span>
                  <span className={restaurant.is_open ? 'text-emerald-400' : 'text-red-400'}>{restaurant.is_open ? 'Open now' : 'Closed'}</span>
                </div>
              </div>
              <button onClick={() => toggleMenu(restaurant)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-200 transition hover:border-orange-400/60 hover:text-white">
                {selectedId === restaurant.id ? 'Hide menu' : 'View menu'}
                {selectedId === restaurant.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>

            {selectedId === restaurant.id && (
              <div className="border-t border-gray-800 bg-gray-950/50 p-5">
                {menuLoading && <div className="flex items-center gap-2 text-sm text-gray-400"><Loader2 size={16} className="animate-spin" /> Loading menu…</div>}
                {!menuLoading && menu && (
                  <>
                    <div className="mb-4 flex items-center gap-2 text-xs text-gray-400"><ShieldCheck size={15} className="text-emerald-400" /> Diet and allergen checks use your saved profile.</div>
                    <div className="grid gap-3 md:grid-cols-2">
                      {menu.dishes.map(dish => (
                        <div key={dish.id} className="flex items-center gap-3 rounded-xl border border-gray-800 bg-gray-900 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-white">{dish.name}</p>
                            <p className="mt-1 text-sm text-orange-300">₹{dish.price} <span className="px-1 text-gray-600">·</span> {dish.veg_type}</p>
                            <div className="mt-2 flex flex-wrap gap-2 text-xs">
                              <span className={dish.safe_for_user ? 'text-emerald-400' : 'text-red-300'}>
                                {dish.safe_for_user ? <Leaf size={12} className="mr-1 inline" /> : <AlertCircle size={12} className="mr-1 inline" />}
                                {dish.safe_for_user ? 'Fits your profile' : 'Profile conflict'}
                              </span>
                              {dish.flagged_allergens?.length > 0 && <span className="text-red-300">Contains {dish.flagged_allergens.join(', ')}</span>}
                              {!dish.diet_ok && <span className="text-red-300">Diet mismatch</span>}
                            </div>
                          </div>
                          <button disabled={!dish.safe_for_user || !restaurant.is_open} onClick={() => addDish(dish)} className="shrink-0 rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-500">Add</button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
