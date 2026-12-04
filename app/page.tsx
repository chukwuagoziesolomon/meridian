'use client';

import { motion } from 'framer-motion';
import MarketingNav from '@/components/MarketingNav';
import GrowthRing from '@/components/GrowthRing';
import { investmentPlans } from '@/lib/plans';
import Link from 'next/link';
import {
  ArrowUpRight,
  Leaf,
  ShieldCheck,
  TrendingUp,
  Quote,
} from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] },
  }),
};

const holdings = [
  { name: 'Global Equities', pct: 42, color: '#2C7A64' },
  { name: 'Fixed Income', pct: 28, color: '#C8A24A' },
  { name: 'Real Assets', pct: 18, color: '#6FBF97' },
  { name: 'Private Credit', pct: 12, color: '#8C7135' },
];

const method = [
  {
    ring: 'Ring one',
    title: 'Plant with intent',
    body: 'We start from your time horizon and obligations, not a risk-tolerance quiz. Every account begins with a written thesis.',
    icon: Leaf,
  },
  {
    ring: 'Ring five',
    title: 'Widen deliberately',
    body: 'Positions are added in tranches as conviction is earned, never all at once. Diversification is a discipline, not a checkbox.',
    icon: TrendingUp,
  },
  {
    ring: 'Ring twenty',
    title: 'Let compounding work',
    body: 'We rebalance on evidence, not on headlines. The rarest asset in investing is patience, so we protect yours.',
    icon: ShieldCheck,
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-ink">
      <MarketingNav />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-ring-grid" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-32">
          <motion.div
            initial="hidden"
            animate="show"
            variants={fadeUp}
          >
            <motion.p
              custom={0}
              variants={fadeUp}
              className="mb-5 font-mono text-xs uppercase tracking-[0.25em] text-brass"
            >
              A calmer way to grow capital
            </motion.p>
            <motion.h1
              custom={1}
              variants={fadeUp}
              className="text-balance font-display text-5xl font-medium leading-[1.05] text-parchment md:text-6xl"
            >
              Investing, measured
              <br />
              in <span className="shimmer-text italic">seasons</span>,
              not sessions.
            </motion.h1>
            <motion.p
              custom={2}
              variants={fadeUp}
              className="mt-6 max-w-md text-lg leading-relaxed text-mist"
            >
              Meridian builds portfolios the way a forester reads a tree —
              by the ring, by the year, by the decade. No tickers flashing
              red at midnight. Just capital, compounding on schedule.
            </motion.p>
            <motion.div
              custom={3}
              variants={fadeUp}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/login"
                className="group flex items-center gap-2 rounded-full bg-brass px-6 py-3.5 text-sm font-medium text-ink transition-all hover:bg-brass-bright hover:shadow-[0_0_30px_-5px_rgba(200,162,74,0.5)]"
              >
                Open an account
                <ArrowUpRight
                  size={16}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
              <a
                href="#method"
                className="text-sm text-mist underline decoration-brass/30 underline-offset-4 transition-colors hover:text-parchment hover:decoration-brass"
              >
                See our method
              </a>
            </motion.div>

            <motion.div
              custom={4}
              variants={fadeUp}
              className="mt-14 flex gap-10 border-t border-brass/10 pt-8"
            >
              <div>
                <p className="font-display text-2xl text-parchment">11.4%</p>
                <p className="mt-1 text-xs text-mist">
                  Avg. annualized, 10yr composite
                </p>
              </div>
              <div>
                <p className="font-display text-2xl text-parchment">$2.8B</p>
                <p className="mt-1 text-xs text-mist">Assets under care</p>
              </div>
              <div>
                <p className="font-display text-2xl text-parchment">19yr</p>
                <p className="mt-1 text-xs text-mist">Median client tenure</p>
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center justify-center"
          >
            <div className="animate-drift">
              <GrowthRing size={440} ringCount={11} interactive />
            </div>
          </motion.div>
        </div>
      </section>

      {/* METHOD */}
      <section id="method" className="border-t border-brass/10 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
            className="mb-16 max-w-xl"
          >
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-brass">
              The Meridian method
            </p>
            <h2 className="font-display text-3xl text-parchment md:text-4xl">
              Three rings. One discipline.
            </h2>
          </motion.div>

          <div className="grid gap-8 md:grid-cols-3">
            {method.map((m, i) => (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: i * 0.12 }}
                className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-8"
              >
                <m.icon size={22} className="text-brass" />
                <p className="mt-6 font-mono text-xs uppercase tracking-[0.2em] text-mist">
                  {m.ring}
                </p>
                <h3 className="mt-2 font-display text-xl text-parchment">
                  {m.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-mist">
                  {m.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOLDINGS */}
      <section id="holdings" className="border-t border-brass/10 px-6 py-24">
        <div className="mx-auto grid max-w-6xl gap-14 md:grid-cols-2 md:items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
          >
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-brass">
              Model allocation
            </p>
            <h2 className="font-display text-3xl text-parchment md:text-4xl">
              Built to be boring, on purpose.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-mist">
              A representative Meridian Core portfolio — the same
              framework we tailor to your own time horizon and tax
              situation before a single dollar moves.
            </p>
            <div className="mt-8 space-y-4">
              {holdings.map((h, i) => (
                <motion.div
                  key={h.name}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                >
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="text-parchment">{h.name}</span>
                    <span className="font-mono text-mist">{h.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-brass/10">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: h.color }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${h.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: i * 0.08 + 0.2, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7 }}
            className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-10"
          >
            <Quote size={20} className="text-brass" />
            <p className="mt-5 font-display text-xl italic leading-relaxed text-parchment">
              &ldquo;They talked me out of two bad decisions in the first
              year alone. That&rsquo;s the whole value proposition.&rdquo;
            </p>
            <p className="mt-6 text-sm text-mist">
              — Client since 2016, tech operator
            </p>
          </motion.div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-brass/10 px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
            className="mb-16 max-w-xl"
          >
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-brass">
              Investment plans
            </p>
            <h2 className="font-display text-3xl text-parchment md:text-4xl">
              Choose the plan that matches your capital.
            </h2>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {investmentPlans.map((p, i) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.6, delay: i * 0.1 }}
                className={`rounded-2xl border p-8 ${
                  p.featured
                    ? 'border-brass bg-emerald-deep/40'
                    : 'border-brass/15 bg-ink-2'
                }`}
              >
                <p className="text-center text-xs uppercase tracking-[0.16em] text-mist">
                  {p.displayName}
                </p>
                <p className="mt-5 text-center font-display text-4xl leading-tight text-brass">
                  {p.dailyRate * 100}% daily
                  <br />
                  for {p.duration}
                </p>
                <div className="mt-6 space-y-0 text-center text-sm">
                  <p className="border-t border-brass/20 py-3 text-mist">
                    Minimum: ${p.min.toLocaleString()}
                  </p>
                  <p className="border-t border-brass/20 py-3 text-mist">
                    Maximum: {p.max ? `$${p.max.toLocaleString()}` : 'Unlimited'}
                  </p>
                  <p className="border-y border-brass/20 py-3 text-mist">
                    Principal: {p.principal} · Withdrawal: {p.withdrawal}
                  </p>
                </div>
                <Link
                  href="/login"
                  className={`mt-8 flex items-center justify-center gap-1.5 rounded-full py-3 text-sm font-medium transition-colors ${
                    p.featured
                      ? 'bg-brass text-ink hover:bg-brass-bright'
                      : 'border border-brass/30 text-parchment hover:border-brass'
                  }`}
                >
                  Get started
                  <ArrowUpRight size={14} />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPANY RECORD */}
      <section className="border-t border-brass/10 px-6 py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[320px_1fr]">
          <a
            href="/certificate.png"
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-xl border border-brass/20 bg-white p-3 shadow-[0_20px_60px_-30px_rgba(200,162,74,0.35)] transition-transform hover:-translate-y-1"
            aria-label="Open company certificate"
          >
            <img
              src="/certificate.png"
              alt="Submitted certificate of incorporation document"
              className="h-auto w-full"
            />
          </a>
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-brass">
              Company record
            </p>
            <h2 className="font-display text-3xl text-parchment md:text-4xl">
              Review our incorporation record
            </h2>
            <p className="mt-5 max-w-2xl leading-relaxed text-mist">
              A copy of the certificate supplied to Meridian is available for
              account holders and prospective investors to review before funding
              an account.
            </p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-mist/80">
              The document shown is a user-submitted record and should be
              independently verified with the issuing authority before relying
              on it.
            </p>
            <a
              href="/certificate.png"
              target="_blank"
              rel="noreferrer"
              className="mt-7 inline-flex items-center gap-2 rounded-full border border-brass/30 px-5 py-3 text-sm text-parchment transition-colors hover:border-brass"
            >
              View full certificate
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-brass/10 px-6 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-mist md:flex-row">
          <p>© {new Date().getFullYear()} Meridian Capital Partners</p>
          <p>Investing involves risk, including loss of principal.</p>
        </div>
      </footer>
    </main>
  );
}
