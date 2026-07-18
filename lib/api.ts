import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function getAuthUserId(request: Request): Promise<string | null> {
  const token = request.headers.get('cookie')?.split('auth-token=')[1]?.split(';')[0];
  if (!token) return null;

  const user = await prisma.user.findUnique({
    where: { id: token },
    select: { id: true },
  });

  return user?.id ?? null;
}

export async function requireAuth(request: Request): Promise<{ userId: string; response: NextResponse } | { response: NextResponse }> {
  const userId = await getAuthUserId(request);
  if (!userId) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { userId, response: NextResponse.next() };
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
