import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [
    totalDeposits,
    totalWithdrawals,
    totalInvested,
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
  const cashAvailable = depositsSum - withdrawalsSum - (totalInvested._sum.amount ?? 0);
  const yearlyDeposits = depositsSum;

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
      value: cashAvailable + (totalInvested._sum.amount ?? 0),
      prefix: '$',
      change: '+8.4%',
      up: true,
    },
    {
      label: 'This year',
      value: yearlyDeposits,
      prefix: '+$',
      change: '+9.2%',
      up: true,
    },
    {
      label: 'Annualized return',
      value: 11.4,
      suffix: '%',
      change: '10yr avg',
      up: true,
      decimals: 1,
    },
    {
      label: 'Cash available',
      value: Math.max(0, cashAvailable),
      prefix: '$',
      change: '-1.2%',
      up: false,
    },
  ];

  return NextResponse.json({ stats, activity }, { status: 200 });
}
