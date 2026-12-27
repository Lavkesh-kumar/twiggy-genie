import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Clock3, Loader2, PackageCheck, RefreshCw, Truck } from 'lucide-react';
import { apiFetch, getToken } from '../lib/api';

function prettyStatus(status) {
  return String(status || '').toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [tracking, setTracking] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setOrders(await apiFetch('/api/orders', {}, getToken()));
    } catch (err) {
      setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  async function trackOrder(orderId) {
    setBusyId(orderId);
    setError('');
    try {
      const current = await apiFetch(`/api/orders/${orderId}/track`, {}, getToken());
      setTracking(previous => ({ ...previous, [orderId]: current }));
      setOrders(previous => previous.map(order => order.id === orderId ? { ...order, status: current.status } : order));
    } catch (err) {
      setError(err.message || 'Could not get the latest order status.');
    } finally {
      setBusyId('');
    }
  }

  async function cancelOrder(orderId) {
    setBusyId(orderId);
    setError('');
    try {
      const result = await apiFetch(`/api/orders/${orderId}/cancel`, { method: 'POST', body: JSON.stringify({}) }, getToken());
      setOrders(previous => previous.map(order => order.id === orderId ? { ...order, status: result.status } : order));
      setTracking(previous => ({ ...previous, [orderId]: { ...previous[orderId], status: result.status } }));
    } catch (err) {
      setError(err.message || 'Could not cancel this order.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8 lg:px-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-400">The good stuff, past and present</p>
          <h1 className="mt-2 text-3xl font-extrabold text-white">Your orders</h1>
          <p className="mt-2 text-sm text-gray-400">Track a delivery or check the details of an earlier order.</p>
        </div>
        <button onClick={loadOrders} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-700 px-4 py-2.5 text-sm font-semibold text-gray-200 hover:border-gray-500 disabled:opacity-50">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </header>

      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"><AlertCircle size={17} />{error}</div>}
      {loading && <div className="flex items-center gap-2 py-10 text-sm text-gray-400"><Loader2 size={17} className="animate-spin" /> Loading your orders…</div>}
      {!loading && !error && !orders.length && (
        <div className="rounded-2xl border border-gray-800 bg-gray-900 px-6 py-14 text-center">
          <PackageCheck size={34} className="mx-auto text-orange-300" />
          <h2 className="mt-4 text-lg font-bold text-white">Your next meal is waiting</h2>
          <p className="mt-2 text-sm text-gray-400">Once you place an order, its progress will show up here.</p>
        </div>
      )}

      <div className="space-y-4">
        {orders.map(order => {
          const current = tracking[order.id];
          const status = current?.status || order.status;
          const canCancel = ['PLACED', 'ACCEPTED'].includes(status);
          return (
            <article key={order.id} className="rounded-2xl border border-gray-800 bg-gray-900 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-300">
                  {status === 'DELIVERED' ? <PackageCheck size={22} /> : <Truck size={22} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-white">{order.restaurant_name}</h2>
                    <span className="rounded-full bg-gray-800 px-2.5 py-1 text-xs font-medium text-gray-300">{prettyStatus(status)}</span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Order {order.id} · {new Date(order.created_at).toLocaleString()}</p>
                  <p className="mt-3 text-lg font-extrabold text-orange-300">₹{order.total_amount}</p>
                  {current && (
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-300">
                      <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-blue-300" />~{current.minutes_remaining} min remaining</span>
                      <span>ETA: ~{current.eta_minutes} min</span>
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button disabled={busyId === order.id} onClick={() => trackOrder(order.id)} className="inline-flex items-center gap-2 rounded-xl border border-gray-700 px-3 py-2.5 text-sm font-semibold text-gray-200 hover:border-orange-400/50 disabled:opacity-50">
                    {busyId === order.id ? <Loader2 size={15} className="animate-spin" /> : <Truck size={15} />} Track
                  </button>
                  {canCancel && (
                    <button disabled={busyId === order.id} onClick={() => cancelOrder(order.id)} className="rounded-xl border border-red-500/20 px-3 py-2.5 text-sm font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50">Cancel</button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
