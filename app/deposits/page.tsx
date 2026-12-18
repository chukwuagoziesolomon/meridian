'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import CountUp from '@/components/CountUp';
import {
  Bitcoin,
  ArrowRight,
  Check,
  Loader2,
  ArrowDownToLine,
  Copy,
} from 'lucide-react';
import type { FinanceSummary } from '@/types/finances';

const quickAmounts = [500, 1000, 2500, 5000];

export default function DepositsPage() {
  const [amount, setAmount] = useState('');
  const [step, setStep] = useState<'form' | 'processing' | 'done'>('form');
  const [emailSent, setEmailSent] = useState<boolean | null>(null);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [cryptoWalletAddress, setCryptoWalletAddress] = useState('');
  const [cryptoWalletCoin, setCryptoWalletCoin] = useState('USDT');
  const [cryptoWalletNetwork, setCryptoWalletNetwork] = useState('TRON');
  const [copied, setCopied] = useState(false);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [summaryRes, depositsRes] = await Promise.all([
          fetch('/api/finances/summary'),
          fetch('/api/deposits'),
        ]);

        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          setSummary(summaryData);
        }

        if (depositsRes.ok) {
          const data = await depositsRes.json();
          setDeposits(data.deposits);
          setCryptoWalletAddress(data.cryptoWalletAddress || '');
          setCryptoWalletCoin(data.cryptoWalletCoin || 'USDT');
          setCryptoWalletNetwork(data.cryptoWalletNetwork || 'TRON');
          if (!data.cryptoWalletAddress) {
            setError('Crypto deposit wallet is not configured. Please contact support.');
          }
        } else {
          const data = await depositsRes.json();
          throw new Error(data.error || 'Failed to load deposit details');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load deposits');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  function copyAddress() {
    if (!cryptoWalletAddress) return;
    navigator.clipboard?.writeText(cryptoWalletAddress).catch((err) => {
      setError(err instanceof Error ? err.message : 'Could not copy wallet address');
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    if (!cryptoWalletAddress) {
      setError('Crypto deposit wallet is not configured. Please contact support.');
      return;
    }

    setStep('processing');

    try {
      const response = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'crypto',
          amount: Number(amount),
          txHash: txHash || undefined,
          walletAddress: walletAddress || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Deposit failed');
      }

      setDeposits([data.deposit, ...deposits]);
      setEmailSent(data.emailSent);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit failed');
      setStep('form');
    }
  }

  function reset() {
    setStep('form');
    setAmount('');
    setTxHash('');
    setWalletAddress('');
    setError(null);
    setEmailSent(null);
  }

  return (
    <DashboardShell
      title="Deposits"
      subtitle="Add funds to put new capital to work."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Available cash</p>
          <p className="mt-2 font-display text-2xl text-parchment">
            <CountUp value={summary?.availableCash ?? 0} prefix="$" />
          </p>
          <p className="mt-2 text-xs text-mist">Ready to invest or withdraw</p>
        </div>
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Deposited this year</p>
          <p className="mt-2 font-display text-2xl text-parchment">
            <CountUp value={summary?.thisYearDeposits ?? summary?.totalDeposited ?? 0} prefix="$" />
          </p>
          <p className="mt-2 text-xs text-mist">
            {isLoading ? 'Loading...' : `${summary?.depositsCount ?? 0} deposits`}
          </p>
        </div>
        <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
          <p className="text-xs text-mist">Next auto-deposit</p>
          <p className="mt-2 font-display text-2xl text-parchment">$2,400</p>
          <p className="mt-2 text-xs text-mist">Scheduled for Aug 1</p>
        </div>
      </div>

      <a
        href="/certificate.png"
        target="_blank"
        rel="noreferrer"
        className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-brass/15 bg-ink-2 px-5 py-4 sm:flex-row"
      >
        <div>
          <p className="text-sm font-medium text-parchment">
            Company incorporation record
          </p>
          <p className="mt-1 text-xs text-mist">
            Review the submitted certificate before making a payment.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-brass/30 px-4 py-2 text-xs text-brass">
          View certificate
        </span>
      </a>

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
                  <div className="flex items-center gap-2">
                    <Bitcoin size={20} className="text-brass" />
                    <h2 className="font-display text-xl text-parchment">
                      Crypto deposit
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-mist">
                    Send cryptocurrency to the wallet address below. Deposits are confirmed after 1 network confirmation.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-xs text-loss">
                    {error}
                  </div>
                )}

                <div className="rounded-xl border border-brass/20 bg-ink p-5">
                  <p className="text-xs uppercase tracking-wide text-mist">
                    Send crypto to this address
                  </p>
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-brass/20 bg-ink-2 px-4 py-3">
                    <code className="flex-1 truncate font-mono text-xs text-parchment">
                      {cryptoWalletAddress || 'Deposit wallet unavailable'}
                    </code>
                    <button
                      type="button"
                      onClick={copyAddress}
                      disabled={!cryptoWalletAddress}
                      className="shrink-0 rounded-full border border-brass/30 px-3 py-1.5 text-xs text-brass hover:border-brass"
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-mist">
                    Only send {cryptoWalletCoin} on the {cryptoWalletNetwork} network to this address. Sending other assets or using another network may result in lost funds.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                      Transaction Hash
                    </label>
                    <input
                      type="text"
                      value={txHash}
                      required
                      onChange={(e) => setTxHash(e.target.value)}
                      placeholder="0x..."
                      className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 font-mono text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs uppercase tracking-wide text-mist">
                      Wallet Address (optional)
                    </label>
                    <input
                      type="text"
                      value={walletAddress}
                      onChange={(e) => setWalletAddress(e.target.value)}
                      placeholder="Your sending address"
                      className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 font-mono text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-xs uppercase tracking-wide text-mist">
                    Amount (USD)
                  </p>
                  <div className="flex items-center gap-2.5 rounded-lg border border-brass/20 bg-ink px-3.5 py-3 transition-colors focus-within:border-brass">
                    <span className="text-mist">$</span>
                    <input
                      type="number"
                      min="1"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent font-mono text-lg text-parchment outline-none placeholder:text-mist/40"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickAmounts.map((a) => (
                      <button
                        type="button"
                        key={a}
                        onClick={() => setAmount(String(a))}
                        className="rounded-full border border-brass/20 px-3.5 py-1.5 text-xs text-mist hover:border-brass hover:text-parchment"
                      >
                        ${a.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!cryptoWalletAddress}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brass py-3.5 text-sm font-medium text-ink hover:bg-brass-bright disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-8"
                >
                  Submit deposit <ArrowRight size={15} />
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
                  Processing your deposit of ${Number(amount).toLocaleString()}…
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
                  Deposit initiated
                </p>
                <p className="mt-1 text-sm text-mist">
                  ${Number(amount).toLocaleString()} via crypto
                </p>
                <p className={`mt-2 text-xs ${emailSent ? 'text-gain' : 'text-loss'}`}>
                  {emailSent
                    ? 'A deposit notification was sent to your email.'
                    : 'Email could not be sent. Please contact support.'}
                </p>
                <button
                  onClick={reset}
                  className="mt-6 rounded-full border border-brass/30 px-5 py-2.5 text-sm text-parchment hover:border-brass"
                >
                  Make another deposit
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
            Recent deposits
          </p>
          {isLoading ? (
            <p className="mt-4 text-sm text-mist">Loading...</p>
          ) : deposits.length === 0 ? (
            <p className="mt-4 text-sm text-mist">No deposits yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-brass/10">
              {deposits.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gain/10">
                      <ArrowDownToLine size={14} className="text-gain" />
                    </div>
                    <div>
                      <p className="text-sm text-parchment">{d.method}</p>
                      <p className="text-xs text-mist">
                        {new Date(d.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm text-parchment">
                      +${d.amount.toLocaleString()}
                    </p>
                    <p className={`text-xs ${d.status === 'completed' ? 'text-gain' : 'text-brass'}`}>
                      {d.status}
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
