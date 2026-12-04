import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';

const transactionTypes = [
  'deposit',
  'withdrawal',
  'invest',
  'dividend',
  'rebalance',
  'fee',
  'settlement',
  'admin_adjustment',
] as const;
type KnownTransactionType = (typeof transactionTypes)[number];

function isKnownTransactionType(type: string): type is KnownTransactionType {
  return transactionTypes.includes(type as KnownTransactionType);
}

function displayStatus(status: string): 'Completed' | 'Pending' | 'Failed' {
  const normalized = status.toLowerCase();
  if (normalized === 'completed' || normalized === 'approved') return 'Completed';
  if (normalized === 'pending') return 'Pending';
  return 'Failed';
}

export async function GET(request: Request) {
  const user = await getRequestUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') || 'all';
  const query = (searchParams.get('query') || '').trim().slice(0, 100);
  if (filter !== 'all' && !isKnownTransactionType(filter)) {
    return NextResponse.json({ error: 'Invalid transaction filter' }, { status: 400 });
  }

  const where: Prisma.TransactionWhereInput = { userId: user.id };
  if (filter !== 'all') {
    where.type = filter;
  }
  if (query) {
    where.OR = [
      { label: { contains: query, mode: 'insensitive' } },
      { detail: { contains: query, mode: 'insensitive' } },
      { id: { contains: query, mode: 'insensitive' } },
    ];
  }

  const [storedTransactions, pendingDeposits, pendingWithdrawals] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
    }),
    filter === 'all' || filter === 'deposit'
      ? prisma.deposit.findMany({
          where: {
            userId: user.id,
            status: { notIn: ['completed', 'Completed'] },
            ...(query && {
              OR: [
                { id: { contains: query, mode: 'insensitive' } },
                { method: { contains: query, mode: 'insensitive' } },
                { txHash: { contains: query, mode: 'insensitive' } },
              ],
            }),
          },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
    filter === 'all' || filter === 'withdrawal'
      ? prisma.withdrawal.findMany({
          where: {
            userId: user.id,
            status: { in: ['pending', 'rejected'] },
            ...(query && {
              OR: [
                { id: { contains: query, mode: 'insensitive' } },
                { destinationType: { contains: query, mode: 'insensitive' } },
                { destination: { contains: query, mode: 'insensitive' } },
              ],
            }),
          },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
  ]);

  const transactions = [
    ...storedTransactions.map((transaction) => ({
      id: transaction.id,
      type: isKnownTransactionType(transaction.type) ? transaction.type : 'other',
      label: transaction.label,
      detail: transaction.detail,
      amount:
        transaction.type === 'invest'
          ? -Math.abs(transaction.amount)
          : transaction.amount,
      date: transaction.date.toISOString(),
      status: displayStatus(transaction.status),
    })),
    ...pendingDeposits.map((deposit) => ({
      id: `deposit-${deposit.id}`,
      type: 'deposit',
      label: `Crypto deposit`,
      detail: `${deposit.amount.toLocaleString()} ${deposit.currency} · ${deposit.status}`,
      amount: deposit.amount,
      date: deposit.createdAt.toISOString(),
      status: displayStatus(deposit.status),
    })),
    ...pendingWithdrawals.map((withdrawal) => ({
      id: `withdrawal-${withdrawal.id}`,
      type: 'withdrawal',
      label: 'Withdrawal request',
      detail: `${withdrawal.destinationType} · ${withdrawal.destination}`,
      amount: -Math.abs(withdrawal.amount),
      date: withdrawal.createdAt.toISOString(),
      status: displayStatus(withdrawal.status),
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return NextResponse.json({ transactions }, { status: 200 });
}
