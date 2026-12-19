import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';

export async function GET(request) {
  try {
    const portalParam = new URL(request.url).searchParams.get('portal') || undefined;
    const user = await getCurrentUser(portalParam);
    if (!user) {
      return NextResponse.json({ user: null });
    }
    return NextResponse.json({ user });
  } catch (err) {
    return NextResponse.json({ user: null });
  }
}
