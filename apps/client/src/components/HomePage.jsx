import React from 'react';
import {
  ArrowRight, ChefHat, Clock3, Leaf, MapPin, MessageCircle, ShieldCheck, Sparkles,
} from 'lucide-react';
import { CITIES } from '../lib/constants';

const PROMPTS = [
  { icon: '🌶️', label: 'Something spicy', prompt: 'Find me something spicy to eat' },
  { icon: '🥗', label: 'Veg under ₹300', prompt: 'Find vegetarian food under ₹300' },
  { icon: '🌱', label: 'Jain friendly', prompt: 'Find Jain-friendly food in my city' },
];

export function LandingPage({ onLogin, onSignUp }) {
  return (
    <main className="flex-1 overflow-y-auto">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_35%,rgba(249,115,22,0.16),transparent_42%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-24">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-orange-300">
              <Sparkles size={14} />
              A little magic for your next meal
            </div>
            <h1 className="text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-6xl">
              Tell Genie what you crave.
              <span className="mt-2 block text-orange-400">Dinner, handled.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-gray-300 sm:text-lg">
              Find a meal that fits your mood, budget, and food preferences. Genie helps you explore, build your cart, and review your order before you confirm.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button onClick={onSignUp} className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 font-bold text-white shadow-lg shadow-orange-950/30 transition hover:bg-orange-400">
                Start ordering <ArrowRight size={18} />
              </button>
              <button onClick={onLogin} className="rounded-xl border border-gray-700 bg-gray-900/70 px-6 py-3.5 font-semibold text-gray-100 transition hover:border-gray-500 hover:bg-gray-800">
                I already have an account
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {PROMPTS.map(item => (
                <button key={item.label} onClick={onSignUp} className="rounded-full border border-gray-700 bg-gray-900/70 px-3.5 py-2 text-sm text-gray-300 transition hover:border-orange-400/50 hover:text-white">
                  <span className="mr-1.5">{item.icon}</span>{item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-8 rounded-full bg-orange-500/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-orange-300 via-orange-500 to-rose-700 p-5 shadow-2xl shadow-black/40 sm:p-7">
              <div className="absolute -right-10 -top-14 h-52 w-52 rounded-full border-[28px] border-white/10" />
              <div className="relative flex items-center justify-between text-white">
                <div>
                  <p className="text-sm font-semibold text-orange-50/80">GENIE'S PICK</p>
                  <p className="mt-1 text-xl font-extrabold">A craving, solved.</p>
                </div>
                <div className="rounded-2xl bg-white/15 p-3 backdrop-blur"><ChefHat size={24} /></div>
              </div>
              <div className="relative my-6 flex min-h-56 items-center justify-center rounded-[1.5rem] bg-orange-950/15">
                <div className="absolute h-44 w-44 rounded-full border-[14px] border-orange-100/70 bg-amber-100 shadow-[0_20px_50px_rgba(70,20,0,0.35)] sm:h-52 sm:w-52">
                  <div className="absolute inset-4 rounded-full bg-gradient-to-br from-emerald-500 via-lime-500 to-amber-400" />
                  <div className="absolute left-9 top-8 h-8 w-10 rounded-full bg-rose-500 shadow-[42px_14px_0_2px_#f97316,18px_55px_0_1px_#facc15,62px_60px_0_0_#dc2626]" />
                  <div className="absolute left-12 top-16 text-4xl">🍚</div>
                </div>
                <span className="absolute right-4 top-4 rounded-xl bg-white px-3 py-2 text-xs font-bold text-gray-900 shadow-lg">Under ₹300</span>
                <span className="absolute bottom-4 left-4 rounded-xl bg-gray-950/75 px-3 py-2 text-xs font-semibold text-white backdrop-blur">🌶️ Just the right kick</span>
              </div>
              <div className="relative flex items-center gap-3 rounded-2xl bg-white/15 p-4 text-white backdrop-blur">
                <div className="rounded-xl bg-white/20 p-2"><MessageCircle size={18} /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-orange-50/80">YOU TELL GENIE</p>
                  <p className="truncate text-sm font-semibold">“Something spicy under ₹300”</p>
                </div>
                <ArrowRight size={18} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-gray-800 bg-gray-900/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-5 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-200">
            <MapPin size={16} className="text-orange-400" />
            Serving six cities
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-400">
            {CITIES.map(city => <span key={city}>{city}</span>)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-400">Simple by design</p>
          <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">From craving to cart in a few words.</h2>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {[
            { icon: MessageCircle, title: 'Say what sounds good', detail: 'Tell Genie about your mood, cuisine, budget, or dietary needs.' },
            { icon: ShieldCheck, title: 'Explore with confidence', detail: 'Menus show diet and allergen flags, with server-side checks when adding dishes.' },
            { icon: Clock3, title: 'Review before you order', detail: 'See your cart, fees, and ETA. Your order is placed only after you confirm.' },
          ].map(({ icon: Icon, title, detail }, index) => (
            <article key={title} className="rounded-2xl border border-gray-800 bg-gray-900/70 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                <Icon size={20} />
              </div>
              <p className="mt-5 text-xs font-bold uppercase tracking-widest text-gray-500">0{index + 1}</p>
              <h3 className="mt-2 text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-400">{detail}</p>
            </article>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl border border-emerald-500/15 bg-emerald-500/5 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Leaf size={20} className="mt-0.5 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">Your food preferences matter.</p>
              <p className="mt-1 text-sm text-gray-400">Choose veg, Jain, eggetarian, or non-veg preferences and tell us about allergens.</p>
            </div>
          </div>
          <button onClick={onSignUp} className="shrink-0 text-sm font-bold text-emerald-300 hover:text-emerald-200">Set up your profile <ArrowRight size={15} className="ml-1 inline" /></button>
        </div>
      </section>
      <footer className="border-t border-gray-800 px-5 py-6 text-center text-xs text-gray-500">
        Twiggy Genie · Food ordering demo · Available in Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune
      </footer>
    </main>
  );
}

export function DashboardHome({ user, onNavigate, onStartPrompt }) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-5 py-8 sm:px-8 lg:px-10">
      <section className="relative overflow-hidden rounded-3xl border border-orange-300/10 bg-gradient-to-br from-orange-500/20 via-gray-900 to-gray-900 p-6 sm:p-9">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-orange-500/10 blur-2xl" />
        <div className="relative">
          <p className="text-sm font-semibold text-orange-300">GOOD FOOD, GOOD DAY</p>
          <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">What sounds good, {user.name.split(' ')[0]}?</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-gray-300">Genie is ready to find something delicious around {user.city} that fits your preferences.</p>
          <button onClick={() => onNavigate('genie')} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-400">
            <MessageCircle size={17} /> Chat with Genie <ArrowRight size={16} />
          </button>
        </div>
        <div className="absolute bottom-5 right-6 hidden text-7xl sm:block">🧞</div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gray-500">Start with a craving</p>
            <h2 className="mt-1 text-xl font-bold text-white">Quick picks for you</h2>
          </div>
          <button onClick={() => onNavigate('explore')} className="text-sm font-semibold text-orange-300 hover:text-orange-200">Explore restaurants <ArrowRight size={15} className="ml-1 inline" /></button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {PROMPTS.map((item, index) => (
            <button key={item.label} onClick={() => onStartPrompt(item.prompt)} className={`group rounded-2xl border p-5 text-left transition hover:-translate-y-0.5 ${index === 0 ? 'border-rose-300/15 bg-rose-400/5 hover:border-rose-300/40' : index === 1 ? 'border-emerald-300/15 bg-emerald-400/5 hover:border-emerald-300/40' : 'border-lime-300/15 bg-lime-400/5 hover:border-lime-300/40'}`}>
              <span className="text-3xl">{item.icon}</span>
              <span className="mt-4 block font-bold text-white">{item.label}</span>
              <span className="mt-1 block text-xs text-gray-400">Ask Genie <ArrowRight size={13} className="ml-1 inline transition group-hover:translate-x-1" /></span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <button onClick={() => onNavigate('orders')} className="flex items-center gap-4 rounded-2xl border border-gray-800 bg-gray-900 p-5 text-left transition hover:border-gray-700">
          <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300"><Clock3 size={20} /></div>
          <div className="flex-1">
            <p className="font-bold text-white">Your orders</p>
            <p className="mt-1 text-sm text-gray-400">Track a delivery or revisit an earlier order.</p>
          </div>
          <ArrowRight size={17} className="text-gray-500" />
        </button>
        <button onClick={() => onNavigate('profile')} className="flex items-center gap-4 rounded-2xl border border-gray-800 bg-gray-900 p-5 text-left transition hover:border-gray-700">
          <div className="rounded-xl bg-purple-400/10 p-3 text-purple-300"><ShieldCheck size={20} /></div>
          <div className="flex-1">
            <p className="font-bold text-white">Your food profile</p>
            <p className="mt-1 text-sm text-gray-400">{user.diet} · {user.allergens?.length ? `Avoiding ${user.allergens.join(', ')}` : 'No allergens listed'}</p>
          </div>
          <ArrowRight size={17} className="text-gray-500" />
        </button>
      </section>
    </div>
  );
}