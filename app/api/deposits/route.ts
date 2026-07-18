import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const depositSchema = z.object({
  method: z.enum(['bank', 'card', 'crypto']),
  amount: z.number().positive('Amount must be greater than 0'),
  txHash: z.string().optional(),
  walletAddress: z.string().optional(),
});

export async function POST(request: Request) {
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

  try {
    const body = await request.json();
    const validationResult = depositSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { method, amount, txHash, walletAddress } = validationResult.data;

    if (method === 'crypto' && !txHash) {
      return NextResponse.json(
        { error: 'Transaction hash is required for crypto deposits' },
        { status: 400 }
      );
    }

    const deposit = await prisma.deposit.create({
      data: {
        userId: user.id,
        method,
        amount,
        txHash: method === 'crypto' ? txHash : undefined,
        walletAddress: method === 'crypto' ? walletAddress : undefined,
        status: method === 'crypto' ? 'pending' : 'completed',
      },
    });

    if (method !== 'crypto') {
      await prisma.transaction.create({
        data: {
          userId: user.id,
          type: 'deposit',
          label: 'Deposit',
          detail: method === 'bank' ? 'Bank transfer' : method === 'card' ? 'Debit card' : method,
          amount,
          status: 'Completed',
        },
      });

      await prisma.deposit.update({
        where: { id: deposit.id },
        data: { status: 'completed', confirmedAt: new Date() },
      });
    }

    return NextResponse.json(
      {
        message: method === 'crypto' ? 'Deposit pending confirmation' : 'Deposit completed',
        deposit,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Deposit error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

  const deposits = await prisma.deposit.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ deposits }, { status: 200 });
}
