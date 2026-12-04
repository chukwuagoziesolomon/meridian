'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import CountUp from '@/components/CountUp';
import { Copy, Check, Users, Gift, Share2 } from 'lucide-react';

const REFERRAL_CODE = 'AMARA-4F82K';
const REFERRAL_LINK = `meridian.invest/join/${REFERRAL_CODE}`;

const tiers = [
  { count: '1st referral', reward: '$50 bonus', desc: 'Credited once they fund $1,000+' },
  { count: '5 referrals', reward: '$300 bonus', desc: 'Plus 0.05% fee reduction for a year' },
  { count: '10 referrals', reward: '$750 bonus', desc: 'Plus permanent Grove-tier pricing' },
];

export default function ReferralsPage() {
  const [referred, setReferred] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadReferrals() {
      try {
        const response = await fetch('/api/referrals');
        if (response.ok) {
          const data = await response.json();
          setReferred(data.referred);
        }
      } catch {
        // keep empty array on error
      } finally {
        setIsLoading(false);
      }
    }
    loadReferrals();
  }, []);

  function copyLink() {
    navigator.clipboard?.writeText(`https://${REFERRAL_LINK}`).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const totalEarned = referred.reduce((sum, r) => sum + (r.earned || 0), 0);

  return (
    <DashboardShell
      title="Referrals"
      subtitle="Share Meridian, and grow your own rings faster."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-7 lg:col-span-2"
        >
          <div className="flex items-center gap-2">
            <Share2 size={18} className="text-brass" />
            <h2 className="font-display text-xl text-parchment">
              Your referral link
            </h2>
          </div>
          <p className="mt-2 text-sm text-mist">
            Friends who sign up and fund an account with $1,000 or more earn
            you $50 — and get $25 themselves.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center justify-between rounded-lg border border-brass/20 bg-ink px-4 py-3">
              <span className="truncate font-mono text-sm text-parchment">
                {REFERRAL_LINK}
              </span>
            </div>
            <button
              onClick={copyLink}
              className="flex items-center justify-center gap-2 rounded-lg bg-brass px-5 py-3 text-sm font-medium text-ink hover:bg-brass-bright"
            >
              {copied ? (
                <>
                  <Check size={15} /> Copied
                </>
              ) : (
                <>
                  <Copy size={15} /> Copy link
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-mist">
            Or share your code:
            <span className="rounded-full bg-ink px-3 py-1 font-mono text-brass">
              {REFERRAL_CODE}
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card-grain flex flex-col justify-center rounded-2xl border border-brass/15 bg-ink-2 p-7"
        >
          <div className="flex items-center gap-2 text-mist">
            <Users size={16} />
            <span className="text-xs uppercase tracking-wide">Total referred</span>
          </div>
          <p className="mt-2 font-display text-3xl text-parchment">
            <CountUp value={referred.length} />
          </p>
          <div className="mt-5 flex items-center gap-2 text-mist">
            <Gift size={16} />
            <span className="text-xs uppercase tracking-wide">Total earned</span>
          </div>
          <p className="mt-2 font-display text-3xl text-brass">
            <CountUp value={totalEarned} prefix="$" />
          </p>
        </motion.div>
      </div>

      {/* Reward tiers */}
      <div className="mt-8">
        <p className="mb-4 font-display text-lg text-parchment">
          Reward tiers
        </p>
        <div className="grid gap-5 sm:grid-cols-3">
          {tiers.map((t, i) => (
            <motion.div
              key={t.count}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6"
            >
              <p className="text-xs uppercase tracking-wide text-mist">
                {t.count}
              </p>
              <p className="mt-2 font-display text-2xl text-brass">
                {t.reward}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-mist">
                {t.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Referred list */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="card-grain mt-8 rounded-2xl border border-brass/15 bg-ink-2 p-6"
      >
        <p className="font-display text-lg text-parchment">People you referred</p>
        {isLoading ? (
          <p className="mt-4 text-sm text-mist">Loading...</p>
        ) : referred.length === 0 ? (
          <p className="mt-4 text-sm text-mist">No referrals yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-brass/10">
          {referred.map((r) => {
            const referredName = r.referee?.name || r.refereeName || r.name;
            return (
            <div key={r.id} className="flex items-center justify-between py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-light to-brass text-xs font-medium text-ink">
                  {referredName
                      .split(' ')
                      .map((n: string) => n[0])
                      .join('')}
                  </div>
                  <div>
                  <p className="text-sm text-parchment">{referredName}</p>
                    <p className="text-xs text-mist">
                      Joined {new Date(r.joinedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm text-parchment">
                    {r.earned > 0 ? `+$${r.earned}` : '—'}
                  </p>
                  <p
                    className={`text-xs ${
                      r.status === 'funded' ? 'text-gain' : 'text-brass'
                    }`}
                  >
                    {r.status === 'funded' ? 'Funded' : 'Pending funding'}
                  </p>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </DashboardShell>
  );
}
