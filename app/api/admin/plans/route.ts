import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true, role: true },
  });

  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  const where = userId ? { userId } : {};

  const plans = await prisma.plan.findMany({
    where,
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ plans }, { status: 200 });
}

export async function POST(request: Request) {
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
    const { planId, userId, action, amount, target, status } = body;

    if (action === 'create') {
      const plan = await prisma.plan.create({
        data: {
          userId,
          planId,
          name: planId.charAt(0).toUpperCase() + planId.slice(1),
          invested: amount || 0,
          target: target || 100000,
          currentValue: amount || 0,
          status: status || 'active',
        },
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
        },
      });
      return NextResponse.json({ message: 'Plan created', plan }, { status: 201 });
    }

    if (action === 'update') {
      const plan = await prisma.plan.update({
        where: { id: planId },
        data: {
          ...(amount !== undefined && { invested: amount }),
          ...(target !== undefined && { target }),
          ...(status !== undefined && { status }),
          ...(amount !== undefined && { currentValue: amount }),
        },
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
        },
      });
      return NextResponse.json({ message: 'Plan updated', plan }, { status: 200 });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Admin plan error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
