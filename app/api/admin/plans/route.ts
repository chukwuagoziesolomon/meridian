import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';
import { investmentPlans } from '@/lib/plans';
import { sendNotificationEmail } from '@/lib/email';
import { z } from 'zod';

const planActionSchema = z.object({
  action: z.enum(['create', 'update', 'increase', 'settle']),
  planId: z.string().optional(),
  userId: z.string().optional(),
  amount: z.number().finite().nonnegative().optional(),
  target: z.number().finite().positive().optional(),
  status: z.enum(['active', 'completed']).optional(),
});

export async function GET(request: Request) {
  const admin = await getRequestUser(request);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const plans = await prisma.plan.findMany({
    where: userId ? { userId } : {},
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ plans }, { status: 200 });
}

export async function POST(request: Request) {
  const admin = await getRequestUser(request);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const validation = planActionSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid plan action', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { action, planId, userId, amount, target, status } = validation.data;

    if (action === 'create') {
      if (!userId || !planId || amount === undefined || target === undefined) {
        return NextResponse.json(
          { error: 'userId, planId, amount, and target are required' },
          { status: 400 }
        );
      }
      const owner = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, isBlocked: true },
      });
      const config = investmentPlans.find((item) => item.id === planId);
      if (!owner || owner.isBlocked || !config) {
        return NextResponse.json({ error: 'User or plan was not found' }, { status: 404 });
      }
      const plan = await prisma.plan.create({
        data: {
          userId,
          planId,
          name: config.displayName,
          invested: amount,
          target,
          currentValue: amount,
        },
        include: { user: { select: { id: true, email: true, name: true } } },
      });
      return NextResponse.json({ message: 'Plan created', plan }, { status: 201 });
    }

    if (!planId) {
      return NextResponse.json({ error: 'planId is required' }, { status: 400 });
    }

    if (action === 'update') {
      if (amount === undefined && target === undefined && status === undefined) {
        return NextResponse.json({ error: 'No plan changes provided' }, { status: 400 });
      }

      const plan = await prisma.plan.update({
        where: { id: planId },
        data: {
          ...(amount !== undefined && { invested: amount, currentValue: amount }),
          ...(target !== undefined && { target }),
          ...(status !== undefined && { status }),
        },
        include: { user: { select: { id: true, email: true, name: true } } },
      });
      return NextResponse.json({ message: 'Plan updated', plan }, { status: 200 });
    }

    if (action === 'increase') {
      if (amount === undefined || amount <= 0) {
        return NextResponse.json({ error: 'Increase amount must be greater than zero' }, { status: 400 });
      }

      const result = await prisma.$transaction(async (tx) => {
        const plan = await tx.plan.findUnique({
          where: { id: planId },
          include: { user: { select: { id: true, email: true, name: true } } },
        });
        if (!plan || plan.status === 'settled') return null;

        const updated = await tx.plan.update({
          where: { id: plan.id },
          data: { currentValue: { increment: amount } },
          include: { user: { select: { id: true, email: true, name: true } } },
        });
        await tx.transaction.create({
          data: {
            userId: plan.userId,
            type: 'admin_adjustment',
            label: 'Investment adjustment',
            detail: `Admin added $${amount.toFixed(2)} to ${plan.name}`,
            amount,
            status: 'Completed',
          },
        });
        return updated;
      });

      if (!result) {
        return NextResponse.json({ error: 'Investment not found or already settled' }, { status: 404 });
      }

      let emailSent = true;
      try {
        await sendNotificationEmail({
          to: result.user.email,
          recipientName: result.user.name,
          subject: 'Investment value updated',
          heading: 'Investment value updated',
          message: 'An administrator recorded an increase to your investment value. This confirms an in-app adjustment, not an external asset purchase or payment.',
          details: [
            { label: 'Plan', value: result.name },
            { label: 'Adjustment', value: `+$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
            { label: 'Current value', value: `$${result.currentValue.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
            { label: 'Reference', value: result.id },
          ],
        });
      } catch (emailError) {
        emailSent = false;
        console.error('Investment adjustment email failed:', emailError);
      }

      return NextResponse.json(
        { message: 'Investment value increased', plan: result, emailSent },
        { status: 200 }
      );
    }

    const settlement = await prisma.$transaction(async (tx) => {
      const plan = await tx.plan.findUnique({
        where: { id: planId },
        include: { user: { select: { id: true, email: true, name: true } } },
      });
      if (!plan || plan.status === 'settled') return null;

      const settlementAmount = plan.currentValue > 0 ? plan.currentValue : plan.invested;
      const claimed = await tx.plan.updateMany({
        where: { id: plan.id, status: plan.status, currentValue: plan.currentValue },
        data: { status: 'settled', currentValue: 0 },
      });
      if (claimed.count === 0) return null;

      await tx.transaction.create({
        data: {
          userId: plan.userId,
          type: 'settlement',
          label: 'Investment settlement',
          detail: `${plan.name} settled by administrator`,
          amount: settlementAmount,
          status: 'Completed',
        },
      });

      const updatedPlan = await tx.plan.findUniqueOrThrow({
        where: { id: plan.id },
        include: { user: { select: { id: true, email: true, name: true } } },
      });
      return { plan: updatedPlan, user: plan.user, amount: settlementAmount };
    });

    if (!settlement) {
      return NextResponse.json(
        { error: 'Investment not found, changed during settlement, or already settled' },
        { status: 409 }
      );
    }

    let emailSent = true;
    try {
      await sendNotificationEmail({
        to: settlement.user.email,
        recipientName: settlement.user.name,
        subject: 'Investment settled',
        heading: 'Investment settled',
        message: 'Your investment was marked as settled and its final value was credited to your available cash balance.',
        details: [
          { label: 'Plan', value: settlement.plan.name },
          { label: 'Amount credited', value: `$${settlement.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD` },
          { label: 'Reference', value: settlement.plan.id },
        ],
      });
    } catch (emailError) {
      emailSent = false;
      console.error('Investment settlement email failed:', emailError);
    }

    return NextResponse.json(
      { message: 'Investment settled and credited to cash', plan: settlement.plan, emailSent },
      { status: 200 }
    );
  } catch (error) {
    console.error('Admin plan action error:', error);
    return NextResponse.json({ error: 'Unable to process investment action' }, { status: 500 });
  }
}
