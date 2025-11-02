// POST /api/auth/logout - Clear authentication cookie
import { NextResponse } from 'next/server';
import { clearAuthCookie } from '../../../../lib/auth';


export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out successfully' });
  response.headers.set('Set-Cookie', clearAuthCookie());
  return response;
}
