import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';
import { sendNotificationEmail } from '@/lib/email';
import { z } from 'zod';

const approveSchema = z.object({
  action: z.enum(['approve', 'reject']),
  reason: z.string().optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getRequestUser(request);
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
      include: { user: { select: { email: true, name: true } } },
    });

    if (!withdrawal) {
      return NextResponse.json({ error: 'Withdrawal not found' }, { status: 404 });
    }

    if (withdrawal.status !== 'pending') {
      return NextResponse.json({ error: 'Withdrawal already processed' }, { status: 400 });
    }

    if (action === 'approve') {
      const updated = await prisma.$transaction(async (tx) => {
        const claim = await tx.withdrawal.updateMany({
          where: { id: withdrawalId, status: 'pending' },
          data: {
            status: 'approved',
            reviewedBy: admin.id,
            reviewedAt: new Date(),
            processedAt: new Date(),
          },
        });
        if (claim.count === 0) return null;

        await tx.transaction.create({
          data: {
            userId: withdrawal.userId,
            type: 'withdrawal',
            label: 'Withdrawal',
            detail: `${withdrawal.destinationType} · ${withdrawal.destination}`,
            amount: -withdrawal.amount,
            status: 'Completed',
          },
        });
        return tx.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } });
      });
      if (!updated) {
        return NextResponse.json({ error: 'Withdrawal was already processed' }, { status: 409 });
      }

      let emailSent = true;
      try {
        await sendNotificationEmail({
          to: withdrawal.user.email,
          recipientName: withdrawal.user.name,
          subject: 'Withdrawal approved',
          heading: 'Withdrawal approved',
          message: 'Your withdrawal request has been approved. This confirms approval; check your account for the transfer status.',
          details: [
            { label: 'Amount', value: `$${withdrawal.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
            { label: 'Status', value: 'Approved' },
            { label: 'Reference', value: withdrawal.id },
          ],
        });
      } catch (emailError) {
        emailSent = false;
        console.error('Withdrawal approval email failed:', emailError);
      }

      return NextResponse.json(
        { message: 'Withdrawal approved', withdrawal: updated, emailSent },
        { status: 200 }
      );
    } else {
      const updated = await prisma.withdrawal.updateMany({
        where: { id: withdrawalId, status: 'pending' },
        data: {
          status: 'rejected',
          reviewedBy: admin.id,
          reviewedAt: new Date(),
          rejectionReason: reason ?? 'No reason provided',
        },
      });
      if (updated.count === 0) {
        return NextResponse.json({ error: 'Withdrawal was already processed' }, { status: 409 });
      }

      let emailSent = true;
      try {
        await sendNotificationEmail({
          to: withdrawal.user.email,
          recipientName: withdrawal.user.name,
          subject: 'Withdrawal update',
          heading: 'Withdrawal request update',
          message: 'Your withdrawal request was not approved. Contact support if you need more information.',
          details: [
            { label: 'Amount', value: `$${withdrawal.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
            { label: 'Status', value: 'Rejected' },
            { label: 'Reason', value: reason ?? 'No reason provided' },
            { label: 'Reference', value: withdrawal.id },
          ],
        });
      } catch (emailError) {
        emailSent = false;
        console.error('Withdrawal rejection email failed:', emailError);
      }

      return NextResponse.json(
        {
          message: 'Withdrawal rejected',
          withdrawal: await prisma.withdrawal.findUniqueOrThrow({ where: { id: withdrawalId } }),
          emailSent,
        },
        { status: 200 }
      );
    }
  } catch (error) {
    console.error('Admin withdrawal action error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
