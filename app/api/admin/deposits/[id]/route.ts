import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';
import { sendNotificationEmail } from '@/lib/email';
import { z } from 'zod';

const depositActionSchema = z.object({
  action: z.enum(['approve', 'reject']),
  reason: z.string().trim().max(500).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getRequestUser(request);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const validation = depositActionSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid deposit action', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { id } = await params;
    const existing = await prisma.deposit.findUnique({
      where: { id },
      include: { user: { select: { email: true, name: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Deposit not found' }, { status: 404 });
    }
    if (existing.status !== 'pending') {
      return NextResponse.json({ error: 'Deposit has already been processed' }, { status: 409 });
    }

    const { action, reason } = validation.data;
    const updated = await prisma.$transaction(async (tx) => {
      const claim = await tx.deposit.updateMany({
        where: { id, status: 'pending' },
        data: {
          status: action === 'approve' ? 'completed' : 'rejected',
          ...(action === 'approve' && { confirmedAt: new Date() }),
        },
      });
      if (claim.count === 0) return null;

      if (action === 'approve') {
        await tx.transaction.create({
          data: {
            userId: existing.userId,
            type: 'deposit',
            label: 'Deposit',
            detail: `${existing.method} deposit · ${existing.txHash ?? existing.id}`,
            amount: existing.amount,
            status: 'Completed',
          },
        });
      }

      return tx.deposit.findUniqueOrThrow({ where: { id } });
    });
    if (!updated) {
      return NextResponse.json({ error: 'Deposit has already been processed' }, { status: 409 });
    }

    let emailSent = true;
    try {
      await sendNotificationEmail({
        to: existing.user.email,
        recipientName: existing.user.name,
        subject: action === 'approve' ? 'Deposit approved' : 'Deposit update',
        heading: action === 'approve' ? 'Deposit approved' : 'Deposit declined',
        message:
          action === 'approve'
            ? 'Your deposit was reviewed and recorded in your account.'
            : `Your deposit was not approved.${reason ? ` Reason: ${reason}` : ''}`,
        details: [
          { label: 'Amount', value: `$${existing.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ${existing.currency}` },
          { label: 'Status', value: action === 'approve' ? 'Completed' : 'Rejected' },
          { label: 'Reference', value: existing.id },
        ],
      });
    } catch (emailError) {
      emailSent = false;
      console.error('Deposit decision email failed:', emailError);
    }

    return NextResponse.json(
      {
        message: action === 'approve' ? 'Deposit approved' : 'Deposit rejected',
        deposit: updated,
        emailSent,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin deposit action error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unable to process deposit' },
      { status: 500 }
    );
  }
}
