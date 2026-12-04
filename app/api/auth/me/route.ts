import { NextResponse } from 'next/server';
import { getCloudinaryImageUrl } from '@/lib/cloudinary';
import { getRequestUser } from '@/lib/request-user';

export async function GET(request: Request) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { user: { ...user, image: getCloudinaryImageUrl(user.image) } },
      { status: 200 }
    );
  } catch (error) {
    console.error('Session error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
