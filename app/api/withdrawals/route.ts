import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { sendNotificationEmail } from '@/lib/email';
import { z } from 'zod';

const withdrawalSchema = z.object({
  amount: z.number().positive('Amount must be greater than 0'),
  destinationType: z.enum(['bank', 'crypto_wallet']),
  destination: z.string().min(1, 'Destination is required'),
});

export async function POST(request: Request) {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true, email: true, name: true },
  });

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validationResult = withdrawalSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { amount, destinationType, destination } = validationResult.data;

    const totalDeposits = await prisma.transaction.aggregate({
      where: { userId: user.id, type: 'deposit', status: 'Completed' },
      _sum: { amount: true },
    });

    const totalWithdrawals = await prisma.transaction.aggregate({
      where: { userId: user.id, type: 'withdrawal', status: 'Completed' },
      _sum: { amount: true },
    });

    const totalInvested = await prisma.transaction.aggregate({
      where: { userId: user.id, type: 'invest', status: 'Completed' },
      _sum: { amount: true },
    });

    const cashAvailable = (totalDeposits._sum.amount ?? 0) - (totalWithdrawals._sum.amount ?? 0) - (totalInvested._sum.amount ?? 0);

    if (amount > cashAvailable) {
      return NextResponse.json(
        { error: `Insufficient funds. Available: $${cashAvailable.toLocaleString()}` },
        { status: 400 }
      );
    }

    const withdrawal = await prisma.withdrawal.create({
      data: {
        userId: user.id,
        amount,
        currency: 'USD',
        destinationType,
        destination,
        status: 'pending',
      },
    });

    let emailSent = true;
    try {
      await sendNotificationEmail({
        to: user.email,
        recipientName: user.name,
        subject: 'Withdrawal request received',
        heading: 'Withdrawal request received',
        message: 'Your withdrawal request has been submitted and is waiting for review. This email confirms the request, not that funds have been sent.',
        details: [
          { label: 'Amount', value: `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
          { label: 'Destination type', value: destinationType },
          { label: 'Destination', value: destination },
          { label: 'Status', value: 'Pending review' },
          { label: 'Reference', value: withdrawal.id },
        ],
      });
    } catch (emailError) {
      emailSent = false;
      console.error('Withdrawal request email failed:', emailError);
    }

    return NextResponse.json(
      { message: 'Withdrawal request submitted for approval', withdrawal, emailSent },
      { status: 201 }
    );
  } catch (error) {
    console.error('Withdrawal error:', error);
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

  const withdrawals = await prisma.withdrawal.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ withdrawals }, { status: 200 });
}
