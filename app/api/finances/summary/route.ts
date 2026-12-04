import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';
import type { FinanceSummary } from '@/types/finances';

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
    depositsCount,
    withdrawalsCount,
    pendingWithdrawalsCount,
    thisYearDeposits,
    thisYearWithdrawals,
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
    prisma.transaction.count({
      where: { userId: user.id, type: 'deposit', status: 'Completed' },
    }),
    prisma.transaction.count({
      where: { userId: user.id, type: 'withdrawal', status: 'Completed' },
    }),
    prisma.withdrawal.count({
      where: { userId: user.id, status: 'pending' },
    }),
    prisma.transaction.aggregate({
      where: {
        userId: user.id,
        type: 'deposit',
        status: 'Completed',
        date: {
          gte: new Date(new Date().getFullYear(), 0, 1),
        },
      },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId: user.id,
        type: 'withdrawal',
        status: 'Completed',
        date: {
          gte: new Date(new Date().getFullYear(), 0, 1),
        },
      },
      _sum: { amount: true },
    }),
  ]);

  const depositsSum = totalDeposits._sum.amount ?? 0;
  const withdrawalsSum = totalWithdrawals._sum.amount ?? 0;
  const investedSum = totalInvested._sum.amount ?? 0;
  const availableCash = Math.max(
    0,
    depositsSum -
      withdrawalsSum -
      investedSum +
      (totalSettlements._sum.amount ?? 0)
  );

  const summary: FinanceSummary = {
    availableCash,
    totalDeposited: depositsSum,
    totalWithdrawn: withdrawalsSum,
    totalInvested: investedSum,
    depositsCount,
    withdrawalsCount,
    pendingWithdrawalsCount,
    thisYearDeposits: thisYearDeposits._sum.amount ?? 0,
    thisYearWithdrawals: thisYearWithdrawals._sum.amount ?? 0,
  };

  return NextResponse.json(summary, { status: 200 });
}
