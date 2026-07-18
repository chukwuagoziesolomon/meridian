'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import {
  Leaf,
  TreeDeciduous,
  Trees,
  ArrowRight,
  Check,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

const plans = [
  {
    id: 'seedling',
    name: 'Seedling',
    icon: Leaf,
    min: 1000,
    range: '6–9%',
    risk: 'Conservative',
    lock: 'No lock-in',
    fee: '0.65%',
    desc: 'Mostly fixed income and blue-chip equities. Built for capital preservation with modest growth.',
  },
  {
    id: 'grove',
    name: 'Grove',
    icon: TreeDeciduous,
    min: 10000,
    range: '9–13%',
    risk: 'Balanced',
    lock: '90-day notice',
    fee: '0.45%',
    desc: 'A diversified core of global equities, real assets, and credit. Our most popular plan.',
    featured: true,
  },
  {
    id: 'canopy',
    name: 'Canopy',
    icon: Trees,
    min: 50000,
    range: '13–18%',
    risk: 'Growth',
    lock: '1-year lock-in',
    fee: '0.30%',
    desc: 'Higher equity weight and private credit access for investors with a longer runway.',
  },
];

export default function PlansPage() {
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'idle' | 'processing' | 'done'>('idle');
  const [activePlans, setActivePlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    async function loadPlans() {
      try {
        const [plansRes, userRes] = await Promise.all([
          fetch('/api/plans'),
          fetch('/api/auth/me'),
        ]);
        if (plansRes.ok) {
          const data = await plansRes.json();
          setActivePlans(data.activePlans);
        }
        if (userRes.ok) {
          const userData = await userRes.json();
          setIsAdmin(userData.user?.role === 'admin');
        }
      } catch {
        // keep empty on error
      } finally {
        setIsLoading(false);
      }
    }
    loadPlans();
  }, []);

  const activePlan = plans.find((p) => p.id === selected);

  async function handleInvest(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setStep('processing');

    try {
      const response = await fetch('/api/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: selected, amount: Number(amount) }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Investment failed');
      }

      setActivePlans((prev) => {
        const exists = prev.find((p) => p.planId === selected);
        if (exists) {
          return prev.map((p) =>
            p.planId === selected
              ? { ...p, invested: p.invested + Number(amount), currentValue: (p.currentValue || p.invested) + Number(amount) }
              : p
          );
        }
        return [...prev, { ...data.plan, currentValue: Number(amount), dailyReturn: 0 }];
      });

      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Investment failed');
      setStep('idle');
    }
  }

  async function handleAdminUpdate(planId: string, field: string, value: any) {
    try {
      const response = await fetch('/api/admin/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, action: 'update', [field]: value }),
      });

      if (response.ok) {
        const data = await response.json();
        setActivePlans((prev) =>
          prev.map((p) => (p.id === planId ? { ...p, ...data.plan } : p))
        );
      }
    } catch {
      setError('Failed to update plan');
    }
  }

  function closePanel() {
    setSelected(null);
    setAmount('');
    setStep('idle');
    setError(null);
  }

  return (
    <DashboardShell
      title="Investment plans"
      subtitle="Choose a discipline that matches your time horizon."
    >
      {/* Active plans */}
      <div className="mb-8">
        <p className="mb-4 font-display text-lg text-parchment">
          Your active plans
        </p>
        {isLoading ? (
          <p className="text-sm text-mist">Loading plans...</p>
        ) : activePlans.length === 0 ? (
          <p className="text-sm text-mist">No active plans yet.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {activePlans.map((a) => {
              const pct = Math.round((a.invested / a.target) * 100);
              const plan = plans.find((p) => p.id === a.planId);
              const currentValue = a.currentValue || a.invested;
              const dailyReturn = a.dailyReturn || 0;
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-parchment">{a.name} plan</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs ${
                      a.status === 'active' ? 'bg-brass/15 text-brass' : 'bg-mist/15 text-mist'
                    }`}>
                      {a.status === 'active' ? 'Active' : a.status}
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-xl text-parchment">
                    ${currentValue.toLocaleString()}
                    <span className="text-sm text-mist"> / ${a.target.toLocaleString()} target</span>
                  </p>
                  {dailyReturn > 0 && (
                    <p className="mt-1 text-xs text-gain">
                      +${dailyReturn.toFixed(2)} today
                    </p>
                  )}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-brass/10">
                    <motion.div
                      className="h-full rounded-full bg-brass"
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                  <div className="mt-3 flex justify-between text-xs text-mist">
                    <span>Started {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                    <span>{pct}% funded</span>
                  </div>
                  {isAdmin && (
                    <div className="mt-3 flex gap-2 border-t border-brass/10 pt-3">
                      <button
                        onClick={() => {
                          const newAmount = prompt('New invested amount:', a.invested);
                          if (newAmount && !isNaN(Number(newAmount))) {
                            handleAdminUpdate(a.id, 'invested', Number(newAmount));
                          }
                        }}
                        className="flex-1 rounded-full border border-brass/25 py-1.5 text-xs text-parchment hover:border-brass"
                      >
                        Edit amount
                      </button>
                      <button
                        onClick={() => {
                          const newTarget = prompt('New target amount:', a.target);
                          if (newTarget && !isNaN(Number(newTarget))) {
                            handleAdminUpdate(a.id, 'target', Number(newTarget));
                          }
                        }}
                        className="flex-1 rounded-full border border-brass/25 py-1.5 text-xs text-parchment hover:border-brass"
                      >
                        Edit target
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Plan tiers */}
      <p className="mb-4 font-display text-lg text-parchment">
        Available plans
      </p>
      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className={`card-grain flex flex-col rounded-2xl border p-7 ${
              p.featured
                ? 'border-brass bg-emerald-deep/30'
                : 'border-brass/15 bg-ink-2'
            }`}
          >
            <p.icon size={22} className="text-brass" />
            <p className="mt-5 font-display text-xl text-parchment">
              {p.name}
            </p>
            <p className="mt-1 text-xs text-mist">Minimum ${p.min.toLocaleString()}</p>
            <p className="mt-5 font-display text-3xl text-brass">
              {p.range}
              <span className="text-sm text-mist"> / yr</span>
            </p>
            <p className="mt-4 text-sm leading-relaxed text-mist">{p.desc}</p>

            <div className="mt-5 space-y-2 border-t border-brass/10 pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-mist">Risk profile</span>
                <span className="text-parchment">{p.risk}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-mist">Liquidity</span>
                <span className="text-parchment">{p.lock}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-mist">Management fee</span>
                <span className="text-parchment">{p.fee}</span>
              </div>
            </div>

            <button
              onClick={() => setSelected(p.id)}
              className={`mt-6 flex items-center justify-center gap-1.5 rounded-full py-3 text-sm font-medium transition-colors ${
                p.featured
                  ? 'bg-brass text-ink hover:bg-brass-bright'
                  : 'border border-brass/30 text-parchment hover:border-brass'
              }`}
            >
              Invest in {p.name} <ArrowRight size={14} />
            </button>
          </motion.div>
        ))}
      </div>

      {/* Invest panel */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 px-6 backdrop-blur-sm"
            onClick={closePanel}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="card-grain w-full max-w-md rounded-2xl border border-brass/20 bg-ink-2 p-7"
            >
              <AnimatePresence mode="wait">
                {step === 'idle' && (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleInvest}
                    className="space-y-5"
                  >
                    <div className="flex items-center gap-3">
                      {activePlan && (
                        <activePlan.icon size={20} className="text-brass" />
                      )}
                      <div>
                        <p className="font-display text-lg text-parchment">
                          Invest in {activePlan?.name}
                        </p>
                        <p className="text-xs text-mist">
                          Minimum ${activePlan?.min.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-xs text-loss">
                        {error}
                      </div>
                    )}

                    <div className="flex items-center gap-2.5 rounded-lg border border-brass/20 bg-ink px-3.5 py-3 focus-within:border-brass">
                      <span className="text-mist">$</span>
                      <input
                        type="number"
                        min={activePlan?.min}
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder={String(activePlan?.min ?? 0)}
                        className="w-full bg-transparent font-mono text-lg text-parchment outline-none placeholder:text-mist/40"
                      />
                    </div>

                    <div className="flex items-start gap-2.5 rounded-lg bg-ink px-4 py-3 text-xs text-mist">
                      <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brass" />
                      Funds move from your available cash balance. No new
                      deposit required if you have sufficient cash on hand.
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={closePanel}
                        className="flex-1 rounded-full border border-brass/25 py-3 text-sm text-parchment hover:border-brass"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brass py-3 text-sm font-medium text-ink hover:bg-brass-bright"
                      >
                        Confirm <ArrowRight size={14} />
                      </button>
                    </div>
                  </motion.form>
                )}

                {step === 'processing' && (
                  <motion.div
                    key="processing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center py-10 text-center"
                  >
                    <Loader2 size={26} className="animate-spin text-brass" />
                    <p className="mt-4 text-sm text-mist">
                      Allocating your investment…
                    </p>
                  </motion.div>
                )}

                {step === 'done' && (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center py-10 text-center"
                  >
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gain/15">
                      <Check size={24} className="text-gain" />
                    </div>
                    <p className="mt-4 font-display text-xl text-parchment">
                      You&rsquo;re invested
                    </p>
                    <p className="mt-1 text-sm text-mist">
                      ${Number(amount).toLocaleString()} added to your{' '}
                      {activePlan?.name} plan
                    </p>
                    <button
                      onClick={closePanel}
                      className="mt-6 rounded-full border border-brass/30 px-5 py-2.5 text-sm text-parchment hover:border-brass"
                    >
                      Done
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
