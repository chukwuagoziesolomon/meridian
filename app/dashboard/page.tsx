'use client';

import { motion } from 'framer-motion';
import DashboardShell from '@/components/DashboardShell';
import CountUp from '@/components/CountUp';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  DashboardStats,
  Snapshot,
  ActivityItem,
  PlanAllocation,
  DailyContribution,
} from '@/types/dashboard';

const COLORS = ['#2C7A64', '#C8A24A', '#6FBF97', '#8C7135'];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.07 },
  }),
};

function StatCard({ s, i }: { s: DashboardStats; i: number }) {
  return (
    <motion.div
      custom={i}
      initial="hidden"
      animate="show"
      variants={fadeUp}
      className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-5"
    >
      <p className="text-xs text-mist">{s.label}</p>
      <p className="mt-2 font-display text-2xl text-parchment">
        <CountUp
          value={s.value}
          prefix={s.prefix}
          suffix={s.suffix}
          decimals={s.decimals ?? 0}
        />
      </p>
      {s.change && (
        <div
          className={`mt-2 flex items-center gap-1 text-xs ${
            s.up === undefined ? 'text-mist' : s.up ? 'text-gain' : 'text-loss'
          }`}
        >
          {s.up === true && <ArrowUpRight size={13} />}
          {s.up === false && <ArrowDownRight size={13} />}
          {s.change}
        </div>
      )}
    </motion.div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [allocation, setAllocation] = useState<PlanAllocation[]>([]);
  const [contributions, setContributions] = useState<DailyContribution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [dashboardRes, chartsRes] = await Promise.all([
          fetch('/api/dashboard'),
          fetch('/api/dashboard/charts'),
        ]);

        if (!dashboardRes.ok) {
          throw new Error('Failed to load dashboard data');
        }
        if (!chartsRes.ok) {
          throw new Error('Failed to load dashboard charts');
        }

        const dashboardData = await dashboardRes.json();
        setStats(dashboardData.stats);
        setActivity(dashboardData.activity);

        const chartsData = await chartsRes.json();
        setSnapshots(chartsData.snapshots);
        setAllocation(chartsData.allocation);
        setContributions(chartsData.contributions);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (isLoading) {
    return (
      <DashboardShell title="Overview" subtitle="Loading your rings...">
        <div className="flex items-center justify-center py-20 text-sm text-mist">
          Loading dashboard...
        </div>
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell title="Overview" subtitle="Something went wrong">
        <div className="rounded-lg border border-loss/20 bg-loss/10 px-4 py-3 text-sm text-loss">
          {error}
        </div>
      </DashboardShell>
    );
  }

  const growthData = snapshots.map((s) => ({
    m: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    v: Math.round(s.growth),
  }));

  const allocationData = allocation.filter((item) => item.value > 0);

  const contributionsData = contributions.map((item) => ({
    m: new Date(`${item.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    v: Math.round(item.amount),
  }));
  const periodChange =
    snapshots.length > 1 && snapshots[0].growth !== 0
      ? ((snapshots[snapshots.length - 1].growth - snapshots[0].growth) /
          snapshots[0].growth) *
        100
      : null;

  return (
    <DashboardShell
      title="Overview"
      subtitle="Here's how your rings have grown this year."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <StatCard key={s.label} s={s} i={i} />
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6 lg:col-span-2"
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="font-display text-lg text-parchment">
                Portfolio growth
              </p>
              <p className="text-xs text-mist">Last 30 days</p>
            </div>
            {periodChange !== null && Number.isFinite(periodChange) && (
              <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs ${
                periodChange >= 0 ? 'bg-gain/10 text-gain' : 'bg-loss/10 text-loss'
              }`}>
                <TrendingUp size={12} /> {periodChange >= 0 ? '+' : ''}{periodChange.toFixed(1)}%
              </span>
            )}
          </div>
          {growthData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={growthData} margin={{ left: -20, right: 10 }}>
                <defs>
                  <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C8A24A" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#C8A24A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="m"
                  stroke="#B9C7C1"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#B9C7C1"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  contentStyle={{
                    background: '#0F2A24',
                    border: '1px solid rgba(200,162,74,0.2)',
                    borderRadius: 10,
                    fontSize: 12,
                    color: '#F2ECDD',
                  }}
                  formatter={(v: number) => [`$${v.toLocaleString()}`, 'Value']}
                />
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke="#E0BE6E"
                  strokeWidth={2}
                  fill="url(#growthFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-sm text-mist">
              No portfolio history recorded yet.
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.22 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6"
        >
          <p className="font-display text-lg text-parchment">Allocation</p>
          <p className="text-xs text-mist">By investment plan</p>
          {allocationData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={allocationData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={3}
                    startAngle={90}
                    endAngle={-270}
                  >
                    {allocationData.map((a, index) => (
                      <Cell key={a.planId} fill={COLORS[index % COLORS.length]} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#0F2A24',
                      border: '1px solid rgba(200,162,74,0.2)',
                      borderRadius: 10,
                      fontSize: 12,
                      color: '#F2ECDD',
                    }}
                    formatter={(value: number, _name, item) => [
                      `${Number(value).toFixed(1)}% · $${item.payload.amount.toLocaleString()}`,
                      item.payload.name,
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 space-y-2">
                {allocationData.map((a, i) => (
                  <div
                    key={a.planId}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-2 text-mist">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      {a.name}
                    </span>
                    <span className="font-mono text-parchment">{a.value.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="flex h-[220px] items-center justify-center text-sm text-mist">
              No invested plans yet.
            </p>
          )}
        </motion.div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6"
        >
          <p className="font-display text-lg text-parchment">
            Contributions
          </p>
          <p className="text-xs text-mist">Daily deposits</p>
          {contributionsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={contributionsData} margin={{ left: -20 }}>
              <XAxis
                dataKey="m"
                stroke="#B9C7C1"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  background: '#0F2A24',
                  border: '1px solid rgba(200,162,74,0.2)',
                  borderRadius: 10,
                  fontSize: 12,
                  color: '#F2ECDD',
                }}
              />
                <Bar dataKey="v" fill="#2C7A64" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[180px] items-center justify-center text-sm text-mist">
              No deposits recorded in the last 30 days.
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.34 }}
          className="card-grain rounded-2xl border border-brass/15 bg-ink-2 p-6 lg:col-span-2"
        >
          <p className="font-display text-lg text-parchment">
            Recent activity
          </p>
          <div className="mt-4 divide-y divide-brass/10">
            {activity.map((a, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm text-parchment">{a.label}</p>
                  <p className="mt-0.5 text-xs text-mist">{a.detail}</p>
                </div>
                <span className="whitespace-nowrap text-xs text-mist">
                  {a.time}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </DashboardShell>
  );
}
