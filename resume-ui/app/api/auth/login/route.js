// POST /api/auth/login - User authentication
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
  console.log('POST /api/auth/login called');
  try {
    const { email, password } = await request.json();
    console.log('Login attempt for email:', email);
    
    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }
    
    // Dynamic imports to avoid top-level import issues
    console.log('Loading bcryptjs...');
    const bcrypt = (await import('bcryptjs')).default;
    console.log('bcryptjs loaded successfully');
    
    console.log('Loading auth helpers...');
    const { generateToken, createAuthCookie } = await import('../../../../lib/auth');
    console.log('auth helpers loaded successfully');
    
    console.log('Loading database module...');
    const { default: db } = await import('../../../../lib/db');
    console.log('database module loaded successfully');
    
    // Query database for user
    console.log('Querying database...');
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    console.log('Database query completed, found rows:', result.rows.length);
    
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }
    
    const user = result.rows[0];
    
    // Verify password
    console.log('Verifying password...');
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }
    
    // Generate token
    console.log('Generating token...');
    const token = generateToken(user.id, user.role);
    
    // Create response with cookie
    const response = NextResponse.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });
    
    response.headers.set('Set-Cookie', createAuthCookie(token));
    console.log('Login successful for:', email);
    
    return response;
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error details:', error.message, error.stack);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
