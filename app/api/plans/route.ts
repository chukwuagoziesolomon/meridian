import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { investmentPlans as plans } from '@/lib/plans';
import { sendNotificationEmail } from '@/lib/email';
import { z } from 'zod';

const investmentSchema = z.object({
  planId: z.string().min(1),
  amount: z.number().finite().positive(),
});
const DAY_MS = 24 * 60 * 60 * 1000;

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

  const activePlans = await prisma.plan.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
  });

  const plansWithReturns = activePlans.map((plan) => {
    const planConfig = plans.find((p) => p.id === plan.planId);
    const pct = plan.target > 0 ? Math.min(100, Math.round((plan.invested / plan.target) * 100)) : 0;
    const currentValue = plan.currentValue || plan.invested;
    const dailyReturn = plan.dailyReturn || 0;
    const elapsedDays = planConfig
      ? Math.min(
          planConfig.durationDays,
          Math.max(0, Math.floor((Date.now() - plan.createdAt.getTime()) / DAY_MS))
        )
      : null;
    return {
      ...plan,
      planConfig,
      pct,
      currentValue,
      dailyReturn,
      durationDays: planConfig?.durationDays ?? null,
      elapsedDays,
      remainingDays:
        planConfig && elapsedDays !== null
          ? planConfig.durationDays - elapsedDays
          : null,
    };
  });

  return NextResponse.json({ plans, activePlans: plansWithReturns }, { status: 200 });
}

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
    const validation = investmentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid investment details', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { planId, amount } = validation.data;

    const plan = plans.find((p) => p.id === planId);
    if (!plan) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    if (!amount || amount < plan.min) {
      return NextResponse.json(
        { error: `Minimum investment for ${plan.name} is $${plan.min.toLocaleString()}` },
        { status: 400 }
      );
    }

    if (plan.max !== null && amount > plan.max) {
      return NextResponse.json(
        { error: `Maximum investment for ${plan.name} is $${plan.max.toLocaleString()}` },
        { status: 400 }
      );
    }

    const newPlan = await prisma.$transaction(async (tx) => {
      const createdPlan = await tx.plan.create({
        data: {
          userId: user.id,
          planId,
          name: plan.displayName,
          invested: amount,
          target: plan.max ?? amount,
          currentValue: amount,
        },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: 'invest',
          label: 'Investment',
          detail: plan.displayName,
          amount,
          status: 'Completed',
        },
      });

      return createdPlan;
    });

    let emailSent = true;
    try {
      await sendNotificationEmail({
        to: user.email,
        recipientName: user.name,
        subject: 'Your investment has started',
        heading: 'Investment confirmed',
        message: 'Your investment plan record was created and its term starts from the time shown below. This confirms an in-app record, not that assets were purchased or returns were paid.',
        details: [
          { label: 'Plan', value: plan.displayName },
          { label: 'Amount', value: `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` },
          { label: 'Configured daily rate', value: `${(plan.dailyRate * 100).toFixed(2)}%` },
          { label: 'Term', value: plan.duration },
          { label: 'Started', value: newPlan.createdAt.toLocaleString('en-US', { timeZone: 'UTC', timeZoneName: 'short' }) },
        ],
      });
    } catch (emailError) {
      emailSent = false;
      console.error('Investment confirmation email failed:', emailError);
    }

    return NextResponse.json(
      { message: 'Plan created', plan: newPlan, emailSent },
      { status: 201 }
    );
  } catch (error) {
    console.error('Plan error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
