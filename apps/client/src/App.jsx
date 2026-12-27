import React, { useCallback, useState } from 'react';
import {
  Compass, Flame, House, LogOut, MessageCircle, PackageCheck, ShoppingCart, UserRound,
} from 'lucide-react';
import AuthModal from './components/AuthModal';
import CartPage from './components/CartPage';
import CartPanel from './components/CartPanel';
import ChatWindow from './components/ChatWindow';
import ExplorePage from './components/ExplorePage';
import { DashboardHome, LandingPage } from './components/HomePage';
import OrdersPage from './components/OrdersPage';
import ProfilePage from './components/ProfilePage';
import { useAuth } from './hooks/useAuth';
import { logout } from './lib/auth';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'genie', label: 'Genie', icon: MessageCircle },
  { id: 'orders', label: 'Orders', icon: PackageCheck },
  { id: 'cart', label: 'Cart', icon: ShoppingCart },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export default function App() {
  const { user, loading, refresh, signOut, updateUser } = useAuth();
  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [activePage, setActivePage] = useState('home');
  const [cartTick, setCartTick] = useState(0);
  const [chatPrompt, setChatPrompt] = useState('');
  const [notice, setNotice] = useState('');

  const handleCartUpdate = useCallback(() => setCartTick(tick => tick + 1), []);
  const openAuth = mode => {
    setAuthMode(mode);
    setShowAuth(true);
  };
  const startPrompt = prompt => {
    setChatPrompt(prompt);
    setActivePage('genie');
  };
  const handleAuthSuccess = () => {
    setShowAuth(false);
    setActivePage('home');
    refresh();
  };
  const handleLogout = () => {
    logout();
    signOut();
    setActivePage('home');
    setChatPrompt('');
    setNotice('');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-950">
        <div className="animate-pulse text-lg text-orange-400">Loading Twiggy Genie…</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gray-950 text-gray-100">
      <header className="z-20 flex h-16 shrink-0 items-center justify-between border-b border-gray-800 bg-gray-950/95 px-4 sm:px-6">
        <button onClick={() => setActivePage('home')} className="flex items-center gap-2.5 text-left">
          <span className="rounded-xl bg-orange-500 p-2 text-white shadow-lg shadow-orange-950/30"><Flame size={18} /></span>
          <span>
            <span className="block text-base font-extrabold leading-tight text-white">Twiggy Genie</span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-gray-500 sm:block">Good food, one wish away</span>
          </span>
        </button>

        {!user ? (
          <div className="flex items-center gap-2">
            <button onClick={() => openAuth('login')} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-300 transition hover:bg-gray-800 hover:text-white">Sign in</button>
            <button onClick={() => openAuth('signup')} className="rounded-lg bg-orange-500 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-orange-400">Create account</button>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3">
            <button onClick={() => setActivePage('profile')} className="hidden items-center gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-gray-900 sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/15 text-sm font-bold text-orange-300">{user.name?.[0]?.toUpperCase() || 'U'}</span>
              <span className="max-w-40">
                <span className="block truncate text-xs font-semibold text-white">{user.name}</span>
                <span className="block truncate text-[10px] capitalize text-gray-500">{user.city} · {user.diet}</span>
              </span>
            </button>
            <button onClick={() => setActivePage('profile')} aria-label="Open profile" className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-white sm:hidden"><UserRound size={18} /></button>
            <button onClick={handleLogout} aria-label="Log out" className="inline-flex items-center gap-2 rounded-lg border border-gray-800 px-3 py-2 text-sm font-semibold text-gray-300 transition hover:border-gray-600 hover:bg-gray-900 hover:text-white">
              <LogOut size={15} /><span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        )}
      </header>

      {!user ? (
        <LandingPage onLogin={() => openAuth('login')} onSignUp={() => openAuth('signup')} />
      ) : (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <aside className="hidden w-56 shrink-0 flex-col border-r border-gray-800 bg-gray-950 px-3 py-5 lg:flex">
            <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-600">Your Twiggy</p>
            <nav className="space-y-1">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => { setActivePage(id); setNotice(''); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${activePage === id ? 'bg-orange-500/10 text-orange-300' : 'text-gray-400 hover:bg-gray-900 hover:text-white'}`}>
                  <Icon size={17} />
                  {label}
                  {id === 'cart' && <span className="ml-auto rounded-full bg-gray-800 px-2 py-0.5 text-[10px] text-gray-300">Open</span>}
                </button>
              ))}
            </nav>
            <div className="mt-auto rounded-2xl border border-gray-800 bg-gray-900/70 p-4">
              <p className="text-sm font-bold text-white">Your food, your way</p>
              <p className="mt-1 text-xs leading-5 text-gray-500">Genie follows the diet and allergen preferences saved in your profile.</p>
              <button onClick={() => setActivePage('profile')} className="mt-3 text-xs font-semibold text-orange-300 hover:text-orange-200">Review preferences</button>
            </div>
          </aside>

          <main key={activePage} className={`min-w-0 flex-1 pb-20 lg:pb-0 ${activePage === 'genie' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
            {notice && <div role="status" className="mx-5 mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 sm:mx-8">{notice}</div>}
            {activePage === 'home' && <DashboardHome user={user} onNavigate={setActivePage} onStartPrompt={startPrompt} />}
            {activePage === 'explore' && <ExplorePage user={user} onCartUpdate={handleCartUpdate} />}
            {activePage === 'genie' && <ChatWindow onCartUpdate={handleCartUpdate} initialPrompt={chatPrompt} onInitialPromptUsed={() => setChatPrompt('')} />}
            {activePage === 'orders' && <OrdersPage />}
            {activePage === 'cart' && (
              <CartPage
                onCartUpdate={handleCartUpdate}
                onExplore={() => setActivePage('explore')}
                onOrderPlaced={order => {
                  setNotice(`Order placed. Your order ID is ${order.order_id}.`);
                  setActivePage('orders');
                }}
              />
            )}
            {activePage === 'profile' && <ProfilePage user={user} onUserUpdated={profile => { updateUser(profile); setNotice('Your preferences were saved.'); }} />}
          </main>

          {activePage !== 'cart' && activePage !== 'profile' && (
            <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-gray-800 p-4 xl:block">
              <CartPanel refreshTrigger={cartTick} onOpenCart={() => setActivePage('cart')} onCartUpdate={handleCartUpdate} />
              <div className="mt-4 rounded-xl border border-gray-800 bg-gray-900/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Ordering from</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-white"><span>📍</span>{user.city}</p>
                <button onClick={() => setActivePage('profile')} className="mt-2 text-xs font-semibold text-orange-300 hover:text-orange-200">Change preferences</button>
              </div>
            </aside>
          )}

          <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t border-gray-800 bg-gray-950/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => { setActivePage(id); setNotice(''); }} aria-current={activePage === id ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${activePage === id ? 'text-orange-300' : 'text-gray-500'}`}>
                <Icon size={18} />
                {label}
              </button>
            ))}
          </nav>
        </div>
      )}

      {showAuth && <AuthModal initialMode={authMode} onSuccess={handleAuthSuccess} onClose={() => setShowAuth(false)} />}
    </div>
  );
}
