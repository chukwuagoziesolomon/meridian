import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [
    totalDeposits,
    totalWithdrawals,
    totalInvested,
    totalSettlements,
    thisYearDeposits,
    investmentPlans,
    recentTx,
    recentDeposits,
    recentWithdrawals,
  ] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'deposit', status: 'Completed' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'withdrawal', status: 'Completed' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'invest', status: 'Completed' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, type: 'settlement', status: 'Completed' },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId: user.id,
        type: 'deposit',
        status: 'Completed',
        date: { gte: new Date(new Date().getFullYear(), 0, 1) },
      },
      _sum: { amount: true },
    }),
    prisma.plan.findMany({
      where: { userId: user.id, status: { not: 'settled' } },
      select: { invested: true, currentValue: true, createdAt: true },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: 'desc' },
      take: 5,
    }),
    prisma.deposit.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.withdrawal.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ]);

  const depositsSum = totalDeposits._sum.amount ?? 0;
  const withdrawalsSum = totalWithdrawals._sum.amount ?? 0;
  const cashAvailable = Math.max(
    0,
    depositsSum -
      withdrawalsSum -
      (totalInvested._sum.amount ?? 0) +
      (totalSettlements._sum.amount ?? 0)
  );
  const yearlyDeposits = thisYearDeposits._sum.amount ?? 0;
  const investedPrincipal = investmentPlans.reduce((total, plan) => total + plan.invested, 0);
  const currentPlanValue = investmentPlans.reduce(
    (total, plan) => total + (plan.currentValue > 0 ? plan.currentValue : plan.invested),
    0
  );
  const firstInvestmentAt = investmentPlans.reduce<Date | null>(
    (first, plan) => (first === null || plan.createdAt < first ? plan.createdAt : first),
    null
  );
  const elapsedDays = firstInvestmentAt
    ? Math.max(1, (Date.now() - firstInvestmentAt.getTime()) / (24 * 60 * 60 * 1000))
    : 0;
  const annualizedReturn =
    investedPrincipal > 0 && currentPlanValue > 0 && elapsedDays > 0
      ? (Math.pow(currentPlanValue / investedPrincipal, 365 / elapsedDays) - 1) * 100
      : 0;
  const totalReturnPct =
    investedPrincipal > 0
      ? ((currentPlanValue - investedPrincipal) / investedPrincipal) * 100
      : null;

  const activity = [
    ...recentTx.map((t) => ({
      label: t.label,
      detail: t.detail,
      time: t.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    })),
    ...recentDeposits.map((d) => ({
      label: `Deposit ${d.method}`,
      detail: `$${d.amount.toLocaleString()} · ${d.status}`,
      time: d.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    })),
    ...recentWithdrawals.map((w) => ({
      label: `Withdrawal ${w.destinationType}`,
      detail: `$${w.amount.toLocaleString()} · ${w.status}`,
      time: w.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    })),
  ]
    .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    .slice(0, 6);

  const stats = [
    {
      label: 'Total portfolio value',
      value: cashAvailable + currentPlanValue,
      prefix: '$',
      change:
        totalReturnPct === null
          ? 'No investment history'
          : `${totalReturnPct >= 0 ? '+' : ''}${totalReturnPct.toFixed(1)}% total return`,
      up: totalReturnPct === null || totalReturnPct === 0 ? undefined : totalReturnPct > 0,
    },
    {
      label: 'Deposited this year',
      value: yearlyDeposits,
      prefix: '+$',
      change: 'Since January 1',
    },
    {
      label: 'Annualized return',
      value: Number.isFinite(annualizedReturn) ? annualizedReturn : 0,
      suffix: '%',
      change: investmentPlans.length > 0 ? 'Since first investment' : 'No investment history',
      up: annualizedReturn === 0 ? undefined : annualizedReturn > 0,
      decimals: 1,
    },
    {
      label: 'Cash available',
      value: Math.max(0, cashAvailable),
      prefix: '$',
      change: 'Available balance',
    },
  ];

  return NextResponse.json({ stats, activity }, { status: 200 });
}
