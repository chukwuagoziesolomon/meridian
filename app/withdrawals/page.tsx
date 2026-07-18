'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import CountUp from '@/components/CountUp';
import {
  Landmark,
  ArrowRight,
  Check,
  Loader2,
  ArrowUpFromLine,
  Clock,
  AlertTriangle,
  Wallet,
  Copy,
} from 'lucide-react';

const destinationTypes = [
  { id: 'bank', label: 'Bank account', icon: Landmark },
  { id: 'crypto_wallet', label: 'Crypto wallet', icon: Wallet },
];

export default function WithdrawalsPage() {
  const [account, setAccount] = useState('bank');
  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'form' | 'processing' | 'done'>('form');
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [availableCash, setAvailableCash] = useState(4250);

  const numAmount = Number(amount) || 0;
  const overLimit = numAmount > availableCash;

  useEffect(() => {
    async function loadWithdrawals() {
      try {
        const response = await fetch('/api/withdrawals');
        if (response.ok) {
          const data = await response.json();
          setWithdrawals(data.withdrawals);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load withdrawals');
      } finally {
        setIsLoading(false);
      }
    }
    loadWithdrawals();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || numAmount <= 0 || overLimit || !destination) return;

    setStep('processing');

    try {
      const response = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: numAmount,
          destinationType: account,
          destination,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Withdrawal failed');
      }

      setWithdrawals([data.withdrawal, ...withdrawals]);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed');
      setStep('form');
    }
  }

  function reset() {
    setStep('form');
    setAmount('');
    setDestination('');
    setError(null);
  }

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending');
  const processedWithdrawals = withdrawals.filter((w) => w.status !== 'pending');

  return (
    <DashboardShell
      title="Withdrawals"
      subtitle="Move cash out to your linked accounts or crypto wallets."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Available to withdraw</p>
          <p className="mt-2 font-display text-2xl text-parchment">
            <CountUp value={availableCash} prefix="$" />
          </p>
          <p className="mt-2 text-xs text-mist">Uninvested cash balance</p>
        </div>
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Withdrawn this year</p>
          <p className="mt-2 font-display text-2xl text-parchment">
            <CountUp value={4500} prefix="$" />
          </p>
          <p className="mt-2 text-xs text-mist">Across 3 withdrawals</p>
        </div>
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Pending approvals</p>
          <p className="mt-2 font-display text-2xl text-parchment">
            {pendingWithdrawals.length}
          </p>
          <p className="mt-2 text-xs text-mist">
            {pendingWithdrawals.length === 1 ? 'Awaiting admin review' : 'Awaiting admin review'}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-7 lg:col-span-3"
        >
          <AnimatePresence mode="wait">
            {step === 'form' && (
              <motion.form
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                <div>
                  <h2 className="font-display text-xl text-parchment">
                    Request a withdrawal
                  </h2>
                  <p className="mt-1 text-sm text-mist">
                    Funds are pulled from cash first. Withdrawals require admin
                    approval before processing.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-xs text-loss">
                    {error}
                  </div>
                )}

                <div>
                  <p className="mb-2.5 text-xs uppercase tracking-wide text-mist">
                    Destination type
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {destinationTypes.map((dt) => (
                      <button
                        type="button"
                        key={dt.id}
                        onClick={() => setAccount(dt.id)}
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                          account === dt.id
                            ? 'border-brass bg-emerald-deep/40'
                            : 'border-brass/15 hover:border-brass/40'
                        }`}
                      >
                        <dt.icon size={18} className="text-brass" />
                        <div>
                          <p className="text-sm text-parchment">{dt.label}</p>
                          <p className="text-xs text-mist">
                            {dt.id === 'bank' ? 'ACH transfer' : 'External wallet'}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-xs uppercase tracking-wide text-mist">
                    {account === 'crypto_wallet' ? 'Wallet Address' : 'Destination Account'}
                  </p>
                  <div className="flex items-center gap-2.5 rounded-lg border border-brass/20 bg-ink px-3.5 py-3 transition-colors focus-within:border-brass">
                    {account === 'crypto_wallet' ? (
                      <Wallet size={16} className="text-mist" />
                    ) : (
                      <Landmark size={16} className="text-mist" />
                    )}
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder={
                        account === 'crypto_wallet'
                          ? '0x...'
                          : 'Account number or IBAN'
                      }
                      className="w-full bg-transparent font-mono text-sm text-parchment outline-none placeholder:text-mist/50"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-xs uppercase tracking-wide text-mist">
                    Amount
                  </p>
                  <div
                    className={`flex items-center gap-2.5 rounded-lg border bg-ink px-3.5 py-3 transition-colors ${
                      overLimit
                        ? 'border-loss'
                        : 'border-brass/20 focus-within:border-brass'
                    }`}
                  >
                    <span className="text-mist">$</span>
                    <input
                      type="number"
                      min="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent font-mono text-lg text-parchment outline-none placeholder:text-mist/40"
                    />
                    <button
                      type="button"
                      onClick={() => setAmount(String(availableCash))}
                      className="whitespace-nowrap rounded-full border border-brass/20 px-3 py-1 text-xs text-mist hover:border-brass hover:text-parchment"
                    >
                      Max
                    </button>
                  </div>
                  {overLimit && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-loss">
                      <AlertTriangle size={13} />
                      Amount exceeds your available cash balance of $
                      {availableCash.toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex items-start gap-2.5 rounded-lg bg-ink px-4 py-3 text-xs text-mist">
                  <Clock size={14} className="mt-0.5 shrink-0 text-brass" />
                  Withdrawals are reviewed by our team within 1–2 business days.
                  Crypto withdrawals are sent immediately after approval.
                </div>

                <button
                  type="submit"
                  disabled={overLimit || numAmount <= 0 || !destination}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brass py-3.5 text-sm font-medium text-ink transition-opacity hover:bg-brass-bright disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-8"
                >
                  Review withdrawal <ArrowRight size={15} />
                </button>
              </motion.form>
            )}

            {step === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <Loader2 size={28} className="animate-spin text-brass" />
                <p className="mt-4 text-sm text-mist">
                  Submitting your withdrawal request…
                </p>
              </motion.div>
            )}

            {step === 'done' && (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-16 text-center"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gain/15">
                  <Check size={24} className="text-gain" />
                </div>
                <p className="mt-4 font-display text-xl text-parchment">
                  Withdrawal requested
                </p>
                <p className="mt-1 text-sm text-mist">
                  ${numAmount.toLocaleString()} to {destination}
                </p>
                <p className="mt-1 text-xs text-brass">
                  Awaiting admin approval
                </p>
                <button
                  onClick={reset}
                  className="mt-6 rounded-full border border-brass/30 px-5 py-2.5 text-sm text-parchment hover:border-brass"
                >
                  Request another withdrawal
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6 lg:col-span-2"
        >
          <p className="font-display text-lg text-parchment">
            Withdrawal history
          </p>
          {isLoading ? (
            <p className="mt-4 text-sm text-mist">Loading...</p>
          ) : withdrawals.length === 0 ? (
            <p className="mt-4 text-sm text-mist">No withdrawals yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-brass/10">
              {withdrawals.map((h) => (
                <div key={h.id} className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      h.status === 'pending' ? 'bg-brass/10' : 'bg-loss/10'
                    }`}>
                      <ArrowUpFromLine
                        size={14}
                        className={h.status === 'pending' ? 'text-brass' : 'text-loss'}
                      />
                    </div>
                    <div>
                      <p className="text-sm text-parchment">
                        {h.destinationType === 'crypto_wallet' ? 'Crypto wallet' : 'Bank account'}
                      </p>
                      <p className="text-xs text-mist">
                        {new Date(h.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm text-parchment">
                      -${h.amount.toLocaleString()}
                    </p>
                    <p
                      className={`text-xs ${
                        h.status === 'completed'
                          ? 'text-gain'
                          : h.status === 'pending'
                          ? 'text-brass'
                          : 'text-loss'
                      }`}
                    >
                      {h.status === 'pending'
                        ? 'Awaiting approval'
                        : h.status === 'approved'
                        ? 'Approved'
                        : h.status === 'rejected'
                        ? 'Rejected'
                        : h.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </DashboardShell>
  );
}
