// POST /api/auth/signup - User registration
import { NextResponse } from 'next/server';

const SALT_ROUNDS = 10;

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const { email, password, firstName, lastName } = await request.json();
    
    // Validate input (lastName is optional)
    if (!email || !password || !firstName) {
      return NextResponse.json(
        { error: 'Email, password, and first name are required' },
        { status: 400 }
      );
    }
    
    // Dynamic imports to avoid module loading issues
    const bcrypt = (await import('bcryptjs')).default;
    const { generateToken, createAuthCookie } = await import('../../../../lib/auth');
    const { default: db } = await import('../../../../lib/db');
    
    // Check if user already exists
    const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      );
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    // Create user (default role is 'user', lastName is optional)
    const result = await db.query(
      'INSERT INTO users (email, password, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING id, email, first_name, last_name, role',
      [email, hashedPassword, firstName, lastName || '']
    );
    
    const user = result.rows[0];
    
    // Generate token
    const token = generateToken(user.id, user.role);
    
    // Create response with cookie
    const response = NextResponse.json({
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    }, { status: 201 });
    
    response.headers.set('Set-Cookie', createAuthCookie(token));
    
    return response;
  } catch (error) {
    console.error('Signup error:', error);
    
    // Handle unique constraint violation
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
