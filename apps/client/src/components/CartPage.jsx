import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Clock3, Loader2, Minus, ShieldCheck, Trash2 } from 'lucide-react';
import { apiFetch, getToken } from '../lib/api';

export default function CartPage({ onCartUpdate, onOrderPlaced, onExplore }) {
  const [cart, setCart] = useState(null);
  const [preview, setPreview] = useState(null);
  const [budgetConfirmed, setBudgetConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCart(await apiFetch('/api/cart', {}, getToken()));
    } catch (err) {
      setError(err.message || 'Could not load your cart.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCart(); }, [loadCart]);

  async function removeItem(dishId) {
    setWorking(true);
    setError('');
    setPreview(null);
    try {
      setCart(await apiFetch(`/api/cart/items/${dishId}`, { method: 'DELETE' }, getToken()));
      setBudgetConfirmed(false);
      onCartUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not remove this item.');
    } finally {
      setWorking(false);
    }
  }

  async function clearCart() {
    setWorking(true);
    setError('');
    setPreview(null);
    try {
      await apiFetch('/api/cart', { method: 'DELETE' }, getToken());
      setBudgetConfirmed(false);
      await loadCart();
      onCartUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not clear the cart.');
    } finally {
      setWorking(false);
    }
  }

  async function reviewOrder() {
    setWorking(true);
    setError('');
    setPreview(null);
    setBudgetConfirmed(false);
    try {
      setPreview(await apiFetch('/api/orders/preview', { method: 'POST', body: JSON.stringify({}) }, getToken()));
    } catch (err) {
      setError(err.message || 'Could not prepare an order preview.');
    } finally {
      setWorking(false);
    }
  }

  async function placeOrder() {
    if (!preview) return;
    setWorking(true);
    setError('');
    try {
      const order = await apiFetch('/api/orders/place', {
        method: 'POST',
        body: JSON.stringify({
          confirmation_id: preview.confirmation_id,
          budget_confirmed: preview.needs_budget_confirmation ? budgetConfirmed : false,
        }),
      }, getToken());
      setPreview(null);
      setBudgetConfirmed(false);
      await loadCart();
      onCartUpdate?.();
      onOrderPlaced?.(order);
    } catch (err) {
      setError(err.message || 'Could not place this order.');
    } finally {
      setWorking(false);
    }
  }

  if (loading && !cart) {
    return <div className="mx-auto flex max-w-5xl items-center gap-2 px-5 py-12 text-sm text-gray-400"><Loader2 size={17} className="animate-spin" /> Loading your cart…</div>;
  }

  const hasItems = Boolean(cart?.items?.length);
  const orderSummary = preview?.summary;
  const previewExpired = preview && new Date(preview.expires_at).getTime() <= Date.now();

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8 lg:px-10">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">One last look</p>
        <h1 className="mt-2 text-3xl font-extrabold text-white">Review your cart</h1>
        <p className="mt-2 text-sm text-gray-400">Check your items and total before you place the order.</p>
      </header>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"><AlertCircle size={17} />{error}</div>}

      {!hasItems ? (
        <div className="rounded-2xl border border-gray-800 bg-gray-900 px-6 py-14 text-center">
          <span className="text-4xl">🛒</span>
          <h2 className="mt-4 text-lg font-bold text-white">Your cart is taking a breather</h2>
          <p className="mt-2 text-sm text-gray-400">Explore menus to find something delicious.</p>
          <button onClick={onExplore} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-400">Explore restaurants <ArrowRight size={16} /></button>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
          <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-gray-800 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Your kitchen</p>
                <h2 className="mt-1 text-lg font-bold text-white">{cart.restaurant_name || 'Cart items'}</h2>
              </div>
              <button disabled={working} onClick={clearCart} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400 hover:text-red-300 disabled:opacity-50"><Trash2 size={14} /> Clear cart</button>
            </div>
            <div className="divide-y divide-gray-800">
              {cart.items.map(item => (
                <div key={item.dish_id} className="flex items-center gap-3 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-xl">🍽️</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-white">{item.dish_name}</p>
                    <p className="mt-1 text-xs text-gray-400">₹{item.unit_price} each · quantity {item.quantity}</p>
                  </div>
                  <span className="font-bold text-orange-300">₹{item.unit_price * item.quantity}</span>
                  <button aria-label={`Remove ${item.dish_name}`} disabled={working} onClick={() => removeItem(item.dish_id)} className="rounded-lg p-2 text-gray-500 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"><Minus size={15} /></button>
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-gray-800 bg-gray-900 p-5">
              <h2 className="font-bold text-white">Bill details</h2>
              <div className="mt-4 space-y-3 text-sm text-gray-400">
                <div className="flex justify-between"><span>Subtotal</span><span>₹{cart.subtotal}</span></div>
                <div className="flex justify-between"><span>Delivery</span><span>₹{cart.delivery_fee}</span></div>
                <div className="flex justify-between"><span>Taxes</span><span>₹{cart.taxes}</span></div>
                <div className="flex justify-between border-t border-gray-800 pt-3 text-base font-bold text-white"><span>Total</span><span>₹{cart.total}</span></div>
                {cart.eta_minutes && <p className="flex items-center gap-2 text-xs text-blue-300"><Clock3 size={14} />Estimated delivery: ~{cart.eta_minutes} min</p>}
              </div>
              {!preview && <button onClick={reviewOrder} disabled={working} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 font-bold text-white transition hover:bg-orange-400 disabled:opacity-50">{working ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />} Review order</button>}
            </section>

            {preview && (
              <section className="rounded-2xl border border-orange-400/20 bg-orange-400/5 p-5">
                <div className="flex items-center gap-2 text-orange-300"><ShieldCheck size={18} /><h2 className="font-bold">Order preview</h2></div>
                {previewExpired ? (
                  <div className="mt-3 space-y-3">
                    <p className="text-sm text-red-300">This preview expired. Make a fresh one before placing the order.</p>
                    <button onClick={reviewOrder} disabled={working} className="w-full rounded-xl border border-orange-300/30 px-4 py-2.5 text-sm font-bold text-orange-200">Refresh preview</button>
                  </div>
                ) : (
                  <>
                    <p className="mt-3 text-sm text-gray-300">{orderSummary?.restaurant_name}</p>
                    <div className="mt-3 space-y-2 text-xs text-gray-400">
                      {(orderSummary?.items || []).map(item => <div key={item.dish_id} className="flex justify-between gap-3"><span>{item.dish_name} × {item.quantity}</span><span>₹{item.unit_price * item.quantity}</span></div>)}
                    </div>
                    <div className="mt-4 flex justify-between border-t border-gray-700 pt-3 font-bold text-white"><span>Order total</span><span>₹{orderSummary?.total}</span></div>
                    {preview.needs_budget_confirmation && (
                      <label className="mt-4 flex cursor-pointer items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">
                        <input type="checkbox" checked={budgetConfirmed} onChange={event => setBudgetConfirmed(event.target.checked)} className="mt-1 accent-orange-500" />
                        I understand this order exceeds ₹2,000 and explicitly confirm the total.
                      </label>
                    )}
                    <p className="mt-3 text-xs text-gray-500">Preview expires {new Date(preview.expires_at).toLocaleTimeString()}.</p>
                    <button onClick={placeOrder} disabled={working || previewExpired || (preview.needs_budget_confirmation && !budgetConfirmed)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-bold text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-gray-700 disabled:text-gray-400">
                      {working ? <Loader2 size={17} className="animate-spin" /> : <Check size={17} />} Confirm and place order
                    </button>
                    <button onClick={() => { setPreview(null); setBudgetConfirmed(false); }} disabled={working} className="mt-2 w-full rounded-xl px-4 py-2 text-sm font-semibold text-gray-400 hover:text-white">Back to cart</button>
                  </>
                )}
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
