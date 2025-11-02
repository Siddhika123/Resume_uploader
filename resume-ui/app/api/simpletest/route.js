import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request) {
  return NextResponse.json({ message: 'GET works' });
}

export async function POST(request) {
  try {
    const body = await request.json();
    return NextResponse.json({ 
      message: 'POST works!',
      received: body 
    });
  } catch (error) {
    return NextResponse.json({ 
      message: 'POST works but JSON parsing failed',
      error: error.message 
    });
  }
}
