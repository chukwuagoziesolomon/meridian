'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import DashboardShell from '@/components/DashboardShell';
import { Clock, Check, X, AlertTriangle, RefreshCw } from 'lucide-react';

interface Withdrawal {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  destinationType: string;
  destination: string;
  status: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState<string | null>(null);

  useEffect(() => {
    async function loadWithdrawals() {
      try {
        const response = await fetch('/api/admin/withdrawals');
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

  async function handleApprove(id: string) {
    setActionId(id);
    try {
      const response = await fetch(`/api/admin/withdrawals/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });

      if (response.ok) {
        setWithdrawals((prev) =>
          prev.map((w) => (w.id === id ? { ...w, status: 'approved' } : w))
        );
      }
    } catch {
      setError('Failed to approve withdrawal');
    } finally {
      setActionId(null);
    }
  }

  async function handleReject(id: string) {
    if (!rejectionReason.trim()) return;

    setActionId(id);
    try {
      const response = await fetch(`/api/admin/withdrawals/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', reason: rejectionReason }),
      });

      if (response.ok) {
        setWithdrawals((prev) =>
          prev.map((w) => (w.id === id ? { ...w, status: 'rejected' } : w))
        );
        setShowRejectForm(null);
        setRejectionReason('');
      }
    } catch {
      setError('Failed to reject withdrawal');
    } finally {
      setActionId(null);
    }
  }

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending');
  const processedWithdrawals = withdrawals.filter((w) => w.status !== 'pending');

  return (
    <DashboardShell
      title="Withdrawal approvals"
      subtitle="Review and authorize withdrawal requests."
    >
      {error && (
        <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-sm text-loss">
          {error}
        </div>
      )}

      <Link
        href="/admin"
        className="mt-4 inline-flex rounded-full border border-brass/30 px-4 py-2 text-xs text-parchment transition-colors hover:border-brass"
      >
        Open full admin console
      </Link>

      {/* Pending approvals */}
      <div className="mt-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock size={18} className="text-brass" />
          <p className="font-display text-lg text-parchment">
            Pending approvals ({pendingWithdrawals.length})
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-mist">Loading...</p>
        ) : pendingWithdrawals.length === 0 ? (
          <p className="text-sm text-mist">No pending withdrawals to review.</p>
        ) : (
          <div className="grid gap-4">
            {pendingWithdrawals.map((w) => (
              <motion.div
                key={w.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brass/10">
                        <span className="font-mono text-sm text-brass">
                          {w.amount.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm text-parchment">
                          {w.user.name || w.user.email}
                        </p>
                        <p className="text-xs text-mist">
                          {new Date(w.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-brass/10 bg-ink px-4 py-3">
                        <p className="text-xs text-mist">Destination type</p>
                        <p className="mt-1 text-sm text-parchment">
                          {w.destinationType === 'crypto_wallet' ? 'Crypto wallet' : 'Bank account'}
                        </p>
                      </div>
                      <div className="rounded-lg border border-brass/10 bg-ink px-4 py-3">
                        <p className="text-xs text-mist">Destination</p>
                        <p className="mt-1 font-mono text-sm text-parchment">
                          {w.destination}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="ml-4 flex flex-col gap-2">
                    <button
                      onClick={() => handleApprove(w.id)}
                      disabled={actionId === w.id}
                      className="flex items-center gap-2 rounded-full bg-gain px-4 py-2 text-xs font-medium text-ink hover:bg-gain/90 disabled:opacity-50"
                    >
                      {actionId === w.id ? (
                        <RefreshCw size={14} className="animate-spin" />
                      ) : (
                        <Check size={14} />
                      )}
                      Approve
                    </button>
                    <button
                      onClick={() => setShowRejectForm(w.id)}
                      disabled={actionId === w.id}
                      className="flex items-center gap-2 rounded-full border border-loss/30 px-4 py-2 text-xs text-loss hover:bg-loss/10 disabled:opacity-50"
                    >
                      <X size={14} />
                      Reject
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {showRejectForm === w.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 overflow-hidden"
                    >
                      <div className="rounded-lg border border-loss/20 bg-loss/5 p-4">
                        <label className="mb-2 block text-xs uppercase tracking-wide text-mist">
                          Rejection reason
                        </label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Reason for rejection..."
                          className="w-full rounded-lg border border-brass/20 bg-ink px-3.5 py-2.5 text-sm text-parchment outline-none placeholder:text-mist/50 focus:border-brass"
                          rows={2}
                        />
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => handleReject(w.id)}
                            disabled={!rejectionReason.trim() || actionId === w.id}
                            className="rounded-full border border-loss/40 px-4 py-2 text-xs text-loss hover:bg-loss/10 disabled:opacity-50"
                          >
                            Confirm rejection
                          </button>
                          <button
                            onClick={() => {
                              setShowRejectForm(null);
                              setRejectionReason('');
                            }}
                            className="rounded-full border border-brass/25 px-4 py-2 text-xs text-parchment hover:border-brass"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Recently processed */}
      {processedWithdrawals.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-mist" />
            <p className="font-display text-lg text-parchment">
              Recently processed
            </p>
          </div>
          <div className="card-grain overflow-hidden rounded-2xl border border-brass/15 bg-ink-2">
            <div className="divide-y divide-brass/10">
              {processedWithdrawals.slice(0, 10).map((w) => (
                <div key={w.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm text-parchment">
                      {w.user.name || w.user.email}
                    </p>
                    <p className="text-xs text-mist">
                      {w.destinationType === 'crypto_wallet' ? 'Crypto wallet' : 'Bank'} ·{' '}
                      {new Date(w.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm text-parchment">
                      ${w.amount.toLocaleString()}
                    </p>
                    <span
                      className={`text-xs ${
                        w.status === 'approved'
                          ? 'text-gain'
                          : w.status === 'rejected'
                          ? 'text-loss'
                          : 'text-brass'
                      }`}
                    >
                      {w.status === 'approved'
                        ? 'Approved'
                        : w.status === 'rejected'
                        ? 'Rejected'
                        : w.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
