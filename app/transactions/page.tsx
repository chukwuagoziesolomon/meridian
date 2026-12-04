'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
  Coins,
  Search,
  Download,
} from 'lucide-react';

type TxType =
  | 'deposit'
  | 'withdrawal'
  | 'invest'
  | 'dividend'
  | 'rebalance'
  | 'fee'
  | 'settlement'
  | 'admin_adjustment'
  | 'other';

interface Tx {
  id: string;
  type: TxType;
  label: string;
  detail: string;
  amount: number;
  date: string;
  status: 'Completed' | 'Pending' | 'Failed';
}

const config: Record<
  TxType,
  { icon: typeof ArrowDownToLine; color: string; bg: string }
> = {
  deposit: { icon: ArrowDownToLine, color: 'text-gain', bg: 'bg-gain/10' },
  withdrawal: { icon: ArrowUpFromLine, color: 'text-loss', bg: 'bg-loss/10' },
  invest: { icon: Coins, color: 'text-brass', bg: 'bg-brass/10' },
  dividend: { icon: Coins, color: 'text-brass', bg: 'bg-brass/10' },
  rebalance: { icon: RefreshCw, color: 'text-emerald-light', bg: 'bg-emerald-light/10' },
  fee: { icon: Coins, color: 'text-mist', bg: 'bg-mist/10' },
  settlement: { icon: ArrowDownToLine, color: 'text-gain', bg: 'bg-gain/10' },
  admin_adjustment: { icon: RefreshCw, color: 'text-brass', bg: 'bg-brass/10' },
  other: { icon: Coins, color: 'text-mist', bg: 'bg-mist/10' },
};

const filters: { id: 'all' | TxType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'deposit', label: 'Deposits' },
  { id: 'withdrawal', label: 'Withdrawals' },
  { id: 'invest', label: 'Investments' },
  { id: 'dividend', label: 'Dividends' },
  { id: 'rebalance', label: 'Rebalances' },
  { id: 'fee', label: 'Fees' },
  { id: 'settlement', label: 'Settlements' },
  { id: 'admin_adjustment', label: 'Adjustments' },
];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [filter, setFilter] = useState<'all' | TxType>('all');
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadTransactions() {
      try {
        setError(null);
        const url = new URL('/api/transactions', window.location.origin);
        if (filter !== 'all') url.searchParams.set('filter', filter);
        if (query) url.searchParams.set('query', query);

        const response = await fetch(url.toString());
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to load transactions');
        }
        setTransactions(data.transactions);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load transactions');
      } finally {
        setIsLoading(false);
      }
    }
    loadTransactions();
  }, [filter, query]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const matchesQuery =
        query.trim() === '' ||
        t.label.toLowerCase().includes(query.toLowerCase()) ||
        t.detail.toLowerCase().includes(query.toLowerCase()) ||
        t.id.toLowerCase().includes(query.toLowerCase());
      return matchesQuery;
    });
  }, [transactions, query]);

  return (
    <DashboardShell
      title="Transaction history"
      subtitle="Every deposit, withdrawal, and adjustment, in one place."
    >
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                filter === f.id
                  ? 'bg-brass text-ink'
                  : 'border border-brass/20 text-mist hover:border-brass hover:text-parchment'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-brass/20 bg-ink-2 px-3.5 py-2">
            <Search size={14} className="text-mist" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search transactions"
              className="w-40 bg-transparent text-sm text-parchment outline-none placeholder:text-mist/50"
            />
          </div>
          <button className="flex items-center gap-1.5 rounded-full border border-brass/20 px-3.5 py-2 text-xs text-mist hover:border-brass hover:text-parchment">
            <Download size={13} />
            Export
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-sm text-loss">
          {error}
        </div>
      )}

      <div className="card-grain overflow-hidden rounded-2xl border border-brass/15 bg-ink-2">
        {isLoading ? (
          <p className="px-6 py-10 text-center text-sm text-mist">
            Loading transactions...
          </p>
        ) : filtered.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-mist">
            No transactions match your filters.
          </p>
        ) : (
          <>
            <div className="hidden grid-cols-[1.6fr_1fr_1fr_0.8fr] gap-4 border-b border-brass/10 px-6 py-3 text-xs uppercase tracking-wide text-mist md:grid">
              <span>Transaction</span>
              <span>Date</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Status</span>
            </div>

            <div className="divide-y divide-brass/10">
              {filtered.map((t, i) => {
                const c = config[t.type];
                return (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.3) }}
                    className="grid grid-cols-2 items-center gap-4 px-6 py-4 md:grid-cols-[1.6fr_1fr_1fr_0.8fr]"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${c.bg}`}>
                        <c.icon size={15} className={c.color} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-parchment">{t.label}</p>
                        <p className="truncate text-xs text-mist">
                          {t.detail} · {t.id}
                        </p>
                      </div>
                    </div>
                    <span className="hidden text-sm text-mist md:block">
                      {new Date(t.date).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                    <span
                      className={`text-right font-mono text-sm md:text-right ${
                        t.amount > 0 ? 'text-gain' : t.amount < 0 ? 'text-loss' : 'text-mist'
                      }`}
                    >
                      {t.amount === 0
                        ? '—'
                        : `${t.amount > 0 ? '+' : ''}$${Math.abs(t.amount).toLocaleString()}`}
                    </span>
                    <span
                      className={`text-right text-xs md:text-right ${
                        t.status === 'Completed'
                          ? 'text-gain'
                          : t.status === 'Pending'
                          ? 'text-brass'
                          : 'text-loss'
                      }`}
                    >
                      {t.status}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
