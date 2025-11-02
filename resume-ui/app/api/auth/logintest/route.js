// Simple test login route without database
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function OPTIONS(request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}

export async function POST(request) {
  console.log('Simple POST /api/auth/logintest called');
  try {
    const body = await request.json();
    console.log('Received body:', body);
    
    return NextResponse.json({
      message: 'Test route works!',
      receivedData: body
    });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Error: ' + error.message },
      { status: 500 }
    );
  }
}
