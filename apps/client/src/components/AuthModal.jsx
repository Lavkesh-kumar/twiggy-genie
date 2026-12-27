import React, { useState } from 'react';
import { X } from 'lucide-react';
import { login, signup } from '../lib/auth';
import { CITIES, DIETS } from '../lib/constants';

export default function AuthModal({ onSuccess, onClose, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [diet, setDiet] = useState('veg');
  const [allergenInput, setAllergenInput] = useState('');
  const [budget, setBudget] = useState(500);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup({
          email, password, name, address, city, diet, budget: Number(budget),
          allergens: allergenInput.split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
        });
      }
      onSuccess();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full bg-gray-800 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500';

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div role="dialog" aria-modal="true" aria-label="Account access" className="bg-gray-900 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 relative shadow-2xl border border-gray-700">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <X size={20} />
        </button>

        <div className="flex gap-2 mb-6">
          {['login', 'signup'].map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-lg font-medium transition-colors ${mode === m ? 'bg-brand-500 text-white' : 'bg-gray-800 text-gray-400 hover:text-white'}`}>
              {m === 'login' ? 'Log In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required className={inputCls} />
          )}
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required className={inputCls} />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required className={inputCls} />

          {mode === 'signup' && (
            <>
              <input type="text" placeholder="Delivery address" value={address} onChange={e => setAddress(e.target.value)} maxLength={500} className={inputCls} />
              <select value={city} onChange={e => setCity(e.target.value)} className={inputCls}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={diet} onChange={e => setDiet(e.target.value)} className={inputCls}>
                {DIETS.map(d => <option key={d} value={d}>{d === 'nonveg' ? 'Non-veg' : d[0].toUpperCase() + d.slice(1)}</option>)}
              </select>
              <input type="text" placeholder="Allergens (comma-separated: peanut, dairy)" value={allergenInput} onChange={e => setAllergenInput(e.target.value)} className={inputCls} />
              <div className="flex items-center gap-3">
                <label className="text-gray-400 text-sm whitespace-nowrap">Budget (₹)</label>
                <input type="number" value={budget} min={0} max={2147483647} step={1} required onChange={e => setBudget(e.target.value === '' ? '' : Number.parseInt(e.target.value, 10))} className={inputCls} />
              </div>
            </>
          )}

          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold py-3 rounded-lg transition-colors">
            {loading ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
