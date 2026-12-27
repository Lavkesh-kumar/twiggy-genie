import React, { useEffect, useState, useCallback } from 'react';
import { ArrowRight, ShoppingCart, Trash2 } from 'lucide-react';
import { apiFetch, getToken } from '../lib/api';

export default function CartPanel({ refreshTrigger = 0, onOpenCart, onCartUpdate }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchCart = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      setLoading(true);
      setError('');
      setCart(await apiFetch('/api/cart', {}, token));
    } catch (err) {
      setError(err.message || 'Could not load cart.');
    }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCart(); }, [fetchCart, refreshTrigger]);

  async function removeItem(dishId) {
    try {
      setCart(await apiFetch(`/api/cart/items/${dishId}`, { method: 'DELETE' }, getToken()));
      setError('');
      onCartUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not remove this item.');
    }
  }

  async function clearCart() {
    try {
      await apiFetch('/api/cart', { method: 'DELETE' }, getToken());
      fetchCart();
      onCartUpdate?.();
    } catch (err) {
      setError(err.message || 'Could not clear cart.');
    }
  }

  if (!getToken()) return null;
  const hasItems = cart && cart.items?.length > 0;

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-700 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <ShoppingCart size={16} className="text-brand-400" />
          <span>Your Cart</span>
          {hasItems && <span className="bg-brand-500 text-white text-xs rounded-full px-1.5 py-0.5">{cart.items.length}</span>}
        </div>
        {hasItems && (
          <button onClick={clearCart} className="text-gray-500 hover:text-red-400 transition-colors" title="Clear cart">
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {error && <p role="alert" className="px-4 pt-3 text-xs text-red-300">{error}</p>}
      {loading && !cart ? (
        <p className="text-gray-500 text-sm px-4 py-3 animate-pulse">Loading cart…</p>
      ) : !hasItems ? (
        <p className="text-gray-500 text-sm px-4 py-3">Cart is empty</p>
      ) : (
        <div className="p-4 space-y-3">
          {cart.restaurant_name && <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{cart.restaurant_name}</p>}
          <div className="space-y-2">
            {cart.items.map(item => (
              <div key={item.dish_id} className="flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{item.dish_name}</p>
                  <p className="text-xs text-gray-400">× {item.quantity}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-brand-400">₹{item.unit_price * item.quantity}</span>
                  <button onClick={() => removeItem(item.dish_id)} className="text-gray-600 hover:text-red-400 transition-colors">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-700 pt-3 space-y-1 text-xs text-gray-400">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{cart.subtotal}</span></div>
            <div className="flex justify-between"><span>Delivery</span><span>₹{cart.delivery_fee}</span></div>
            <div className="flex justify-between"><span>GST (5%)</span><span>₹{cart.taxes}</span></div>
            <div className="flex justify-between font-semibold text-white text-sm pt-1"><span>Total</span><span>₹{cart.total}</span></div>
            {cart.eta_minutes && <p className="text-brand-400 font-medium pt-1">ETA: ~{cart.eta_minutes} min</p>}
          </div>
        </div>
      )}
      <button onClick={onOpenCart} className="flex w-full items-center justify-center gap-2 border-t border-gray-700 px-4 py-3 text-xs font-semibold text-orange-300 transition hover:bg-gray-800">
        Review cart <ArrowRight size={14} />
      </button>
    </div>
  );
}
