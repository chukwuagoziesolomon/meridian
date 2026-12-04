import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getRequestUser } from '@/lib/request-user';
import { z } from 'zod';

const userStatusSchema = z.object({
  userId: z.string().min(1),
  isBlocked: z.boolean(),
});

export async function GET(request: Request) {
  const admin = await getRequestUser(request);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { role: 'user' },
    select: {
      id: true,
      name: true,
      email: true,
      isBlocked: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ users }, { status: 200 });
}

export async function POST(request: Request) {
  const admin = await getRequestUser(request);
  if (!admin || admin.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const validation = userStatusSchema.safeParse(await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid user status request', details: validation.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { userId, isBlocked } = validation.data;
    if (userId === admin.id) {
      return NextResponse.json({ error: 'You cannot block your own admin account' }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!target || target.role !== 'user') {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { isBlocked },
      select: { id: true, name: true, email: true, isBlocked: true },
    });

    return NextResponse.json({ message: 'User status updated', user }, { status: 200 });
  } catch (error) {
    console.error('Admin user status error:', error);
    return NextResponse.json({ error: 'Unable to update user status' }, { status: 500 });
  }
}
