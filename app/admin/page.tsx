'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import { useAuth } from '@/contexts/AuthContext';
import { Check, Loader2, LockKeyhole, RefreshCw, Shield, Unlock, Wallet } from 'lucide-react';

type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  isBlocked: boolean;
  createdAt: string;
};

type AdminPlan = {
  id: string;
  name: string;
  planId: string;
  invested: number;
  currentValue: number;
  status: string;
  createdAt: string;
  user: { id: string; name: string | null; email: string };
};

type AdminDeposit = {
  id: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  txHash: string | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string };
};

type AdminWithdrawal = {
  id: string;
  amount: number;
  destinationType: string;
  destination: string;
  status: string;
  createdAt: string;
  user: { id: string; name: string | null; email: string };
};

type AdminSection = 'overview' | 'deposits' | 'withdrawals' | 'investments' | 'users';

const sections: { id: AdminSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'deposits', label: 'Deposits' },
  { id: 'withdrawals', label: 'Withdrawals' },
  { id: 'investments', label: 'Investments & settlement' },
  { id: 'users', label: 'Users & access' },
];

export default function AdminPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [hasAdminAccess, setHasAdminAccess] = useState<boolean | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [deposits, setDeposits] = useState<AdminDeposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);
  const [increaseAmounts, setIncreaseAmounts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const endpoints = [
        '/api/admin/users',
        '/api/admin/plans',
        '/api/admin/deposits',
        '/api/admin/withdrawals',
      ];
      const responses = await Promise.all(endpoints.map((endpoint) => fetch(endpoint)));
      const payloads = await Promise.all(responses.map((response) => response.json()));
      const failedIndex = responses.findIndex((response) => !response.ok);
      if (failedIndex !== -1) {
        if ([401, 403].includes(responses[failedIndex].status)) {
          setHasAdminAccess(false);
        }
        throw new Error(payloads[failedIndex].error || 'Failed to load admin data');
      }

      setHasAdminAccess(true);
      setUsers(payloads[0].users);
      setPlans(payloads[1].plans);
      setDeposits(payloads[2].deposits);
      setWithdrawals(payloads[3].withdrawals);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load admin data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      loadData();
    } else if (!authLoading) {
      setHasAdminAccess(false);
      setIsLoading(false);
    }
  }, [authLoading, user?.id, loadData]);

  async function performAction(
    key: string,
    endpoint: string,
    body: Record<string, unknown>
  ) {
    setWorking(key);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Admin action failed');
      }
      const notice = data.emailSent === false
        ? `${data.message || 'Action completed'}. The notification email could not be sent.`
        : data.emailSent === true
          ? `${data.message || 'Action completed'}. Email sent.`
          : data.message || 'Action completed';
      setNotice(notice);
      await loadData();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Admin action failed');
    } finally {
      setWorking(null);
    }
  }

  if (authLoading || isLoading) {
    return (
      <DashboardShell title="Admin console" subtitle="Loading account operations...">
        <div className="flex items-center justify-center py-20 text-sm text-mist">
          <Loader2 className="mr-2 animate-spin" size={16} /> Loading admin data...
        </div>
      </DashboardShell>
    );
  }

  if (hasAdminAccess !== true) {
    return (
      <DashboardShell title="Admin console" subtitle="Account operations">
        <div className={`rounded-lg border px-4 py-3 text-sm ${
          hasAdminAccess === false
            ? 'border-loss/20 bg-loss/10 text-loss'
            : 'border-brass/20 bg-ink-2 text-mist'
        }`}>
          {hasAdminAccess === false
            ? 'You do not have permission to access this page.'
            : error || 'Unable to verify admin access.'}
        </div>
        {hasAdminAccess === null && (
          <button
            onClick={loadData}
            className="mt-4 rounded-full border border-brass/30 px-4 py-2 text-xs text-parchment"
          >
            Retry
          </button>
        )}
      </DashboardShell>
    );
  }

  const pendingDeposits = deposits.filter((item) => item.status === 'pending');
  const pendingWithdrawals = withdrawals.filter((item) => item.status === 'pending');
  const unsettledPlans = plans.filter((item) => item.status !== 'settled');
  const adminUser = (entry: { name: string | null; email: string }) => entry.name || entry.email;

  return (
    <DashboardShell title="Admin console" subtitle="Review account activity and manage balances.">
      <div className="mb-6 flex flex-wrap gap-2">
        {sections.map((item) => (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            className={`rounded-full px-4 py-2 text-xs transition-colors ${
              section === item.id
                ? 'bg-brass text-ink'
                : 'border border-brass/20 text-mist hover:border-brass hover:text-parchment'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-sm text-loss" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-lg border border-gain/20 bg-gain/10 px-4 py-3 text-sm text-gain" role="status">
          {notice}
        </div>
      )}

      {section === 'overview' && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Users', value: users.length, icon: Shield },
            { label: 'Pending deposits', value: pendingDeposits.length, icon: Wallet },
            { label: 'Pending withdrawals', value: pendingWithdrawals.length, icon: RefreshCw },
            { label: 'Investments being tracked', value: unsettledPlans.length, icon: Check },
          ].map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6"
            >
              <item.icon size={18} className="text-brass" />
              <p className="mt-4 text-xs text-mist">{item.label}</p>
              <p className="mt-1 font-display text-3xl text-parchment">{item.value}</p>
            </motion.div>
          ))}
          <div className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6 sm:col-span-2 xl:col-span-4">
            <p className="font-display text-lg text-parchment">Admin actions</p>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              Approve or reject deposits and withdrawals, track investments, make recorded value
              adjustments, settle plans into user cash balances, and block or restore user access.
              Balance changes are recorded in transaction history.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={() => setSection('users')}
                className="rounded-full border border-brass/30 px-4 py-2 text-xs text-parchment hover:border-brass"
              >
                Manage users
              </button>
              <button
                onClick={() => setSection('investments')}
                className="rounded-full border border-brass/30 px-4 py-2 text-xs text-parchment hover:border-brass"
              >
                Increase or settle investments
              </button>
            </div>
          </div>
        </div>
      )}

      {section === 'deposits' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg text-parchment">Deposit review</h2>
          {deposits.length === 0 ? (
            <p className="text-sm text-mist">No deposits to show.</p>
          ) : deposits.map((deposit) => (
            <div key={deposit.id} className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-parchment">{adminUser(deposit.user)}</p>
                  <p className="text-xs text-mist">{deposit.user.email} · {deposit.method} · {deposit.status}</p>
                  <p className="mt-2 font-mono text-sm text-parchment">
                    ${deposit.amount.toLocaleString()} {deposit.currency}
                  </p>
                  {deposit.txHash && <p className="mt-1 break-all font-mono text-xs text-mist">Tx: {deposit.txHash}</p>}
                </div>
                {deposit.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      disabled={working !== null}
                      onClick={() => performAction(deposit.id, `/api/admin/deposits/${deposit.id}`, { action: 'approve' })}
                      className="rounded-full bg-gain px-4 py-2 text-xs font-medium text-ink disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      disabled={working !== null}
                      onClick={() => {
                        const reason = window.prompt('Reason for rejecting this deposit (optional):') || '';
                        performAction(deposit.id, `/api/admin/deposits/${deposit.id}`, { action: 'reject', reason });
                      }}
                      className="rounded-full border border-loss/30 px-4 py-2 text-xs text-loss disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'withdrawals' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg text-parchment">Withdrawal review</h2>
          {withdrawals.length === 0 ? (
            <p className="text-sm text-mist">No withdrawals to show.</p>
          ) : withdrawals.map((withdrawal) => (
            <div key={withdrawal.id} className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-parchment">{adminUser(withdrawal.user)}</p>
                  <p className="text-xs text-mist">{withdrawal.user.email} · {withdrawal.destinationType} · {withdrawal.status}</p>
                  <p className="mt-2 font-mono text-sm text-parchment">
                    ${withdrawal.amount.toLocaleString()} · {withdrawal.destination}
                  </p>
                </div>
                {withdrawal.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      disabled={working !== null}
                      onClick={() => performAction(withdrawal.id, `/api/admin/withdrawals/${withdrawal.id}`, { action: 'approve' })}
                      className="rounded-full bg-gain px-4 py-2 text-xs font-medium text-ink disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      disabled={working !== null}
                      onClick={() => {
                        const reason = window.prompt('Reason for rejecting this withdrawal:');
                        if (reason?.trim()) {
                          performAction(withdrawal.id, `/api/admin/withdrawals/${withdrawal.id}`, { action: 'reject', reason });
                        }
                      }}
                      className="rounded-full border border-loss/30 px-4 py-2 text-xs text-loss disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'investments' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg text-parchment">Investment tracking and settlement</h2>
          {plans.length === 0 ? (
            <p className="text-sm text-mist">No investments to show.</p>
          ) : plans.map((plan) => (
            <div key={plan.id} className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-parchment">{plan.name} · {adminUser(plan.user)}</p>
                  <p className="text-xs text-mist">{plan.user.email} · {plan.status}</p>
                  <p className="mt-2 font-mono text-sm text-parchment">
                    Current value: ${plan.currentValue.toLocaleString()} · Principal: ${plan.invested.toLocaleString()}
                  </p>
                </div>
                {plan.status !== 'settled' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={increaseAmounts[plan.id] || ''}
                      onChange={(event) => setIncreaseAmounts((current) => ({ ...current, [plan.id]: event.target.value }))}
                      placeholder="Increase by"
                      className="w-32 rounded-lg border border-brass/20 bg-ink px-3 py-2 text-sm text-parchment"
                    />
                    <button
                      disabled={!increaseAmounts[plan.id] || working === plan.id}
                      onClick={() => {
                        const amount = Number(increaseAmounts[plan.id]);
                        if (Number.isFinite(amount) && amount > 0) {
                          performAction(plan.id, '/api/admin/plans', { action: 'increase', planId: plan.id, amount });
                          setIncreaseAmounts((current) => ({ ...current, [plan.id]: '' }));
                        }
                      }}
                      className="rounded-full border border-brass/30 px-4 py-2 text-xs text-parchment disabled:opacity-50"
                    >
                      Increase value
                    </button>
                    <button
                      disabled={working !== null}
                      onClick={() => {
                        const finalValue = plan.currentValue > 0 ? plan.currentValue : plan.invested;
                        if (window.confirm(`Settle this investment and credit $${finalValue.toLocaleString()} to ${adminUser(plan.user)}'s cash balance?`)) {
                          performAction(plan.id, '/api/admin/plans', { action: 'settle', planId: plan.id });
                        }
                      }}
                      className="rounded-full bg-brass px-4 py-2 text-xs font-medium text-ink disabled:opacity-50"
                    >
                      Settle to cash
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'users' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg text-parchment">User access</h2>
          {users.length === 0 ? (
            <p className="text-sm text-mist">No users to show.</p>
          ) : users.map((entry) => (
            <div key={entry.id} className="card-grain flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brass/15 bg-ink-2 p-5">
              <div>
                <p className="text-sm text-parchment">{adminUser(entry)}</p>
                <p className="text-xs text-mist">{entry.email} · Joined {new Date(entry.createdAt).toLocaleDateString()}</p>
                <p className={`mt-1 text-xs ${entry.isBlocked ? 'text-loss' : 'text-gain'}`}>
                  {entry.isBlocked ? 'Blocked' : 'Active'}
                </p>
              </div>
              <button
                disabled={working !== null}
                onClick={() => performAction(entry.id, '/api/admin/users', { userId: entry.id, isBlocked: !entry.isBlocked })}
                className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs disabled:opacity-50 ${
                  entry.isBlocked ? 'border-gain/30 text-gain' : 'border-loss/30 text-loss'
                }`}
              >
                {entry.isBlocked ? <Unlock size={14} /> : <LockKeyhole size={14} />}
                {entry.isBlocked ? 'Unblock user' : 'Block user'}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
