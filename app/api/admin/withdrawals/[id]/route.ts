import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const approveSchema = z.object({
  action: z.enum(['approve', 'reject']),
  reason: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true, role: true },
  });

  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validationResult = approveSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { action, reason } = validationResult.data;
    const { id: withdrawalId } = await params;

    const withdrawal = await prisma.withdrawal.findUnique({
      where: { id: withdrawalId },
    });

    if (!withdrawal) {
      return NextResponse.json({ error: 'Withdrawal not found' }, { status: 404 });
    }

    if (withdrawal.status !== 'pending') {
      return NextResponse.json({ error: 'Withdrawal already processed' }, { status: 400 });
    }

    if (action === 'approve') {
      const updated = await prisma.withdrawal.update({
        where: { id: withdrawalId },
        data: {
          status: 'approved',
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          processedAt: new Date(),
        },
      });

      await prisma.transaction.create({
        data: {
          userId: withdrawal.userId,
          type: 'withdrawal',
          label: 'Withdrawal',
          detail: `${withdrawal.destinationType} · ${withdrawal.destination}`,
          amount: -withdrawal.amount,
          status: 'Completed',
        },
      });

      return NextResponse.json({ message: 'Withdrawal approved', withdrawal: updated }, { status: 200 });
    } else {
      const updated = await prisma.withdrawal.update({
        where: { id: withdrawalId },
        data: {
          status: 'rejected',
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          rejectionReason: reason ?? 'No reason provided',
        },
      });

      return NextResponse.json({ message: 'Withdrawal rejected', withdrawal: updated }, { status: 200 });
    }
  } catch (error) {
    console.error('Admin withdrawal action error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
