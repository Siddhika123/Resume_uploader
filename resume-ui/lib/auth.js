// Authentication helpers for Next.js API routes
const jwt = require('jsonwebtoken');
const cookie = require('cookie');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-token-key';

/**
 * Parse cookies from request headers
 */
function parseCookies(req) {
  const cookieHeader = req.headers.get('cookie');
  return cookieHeader ? cookie.parse(cookieHeader) : {};
}

/**
 * Authenticate request and return user data
 * @param {Request} request - Next.js request object
 * @returns {Object|null} - { userId, role } or null if not authenticated
 */
export function authenticate(request) {
  try {
    const cookies = parseCookies(request);
    const token = cookies.token || request.headers.get('authorization')?.split(' ')[1];
    
    if (!token) {
      return null;
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    return { userId: decoded.userId, role: decoded.role };
  } catch (error) {
    console.error('Authentication error:', error.message);
    return null;
  }
}

/**
 * Check if user is admin
 */
export function isAdmin(userData) {
  return userData && userData.role === 'admin';
}

/**
 * Generate JWT token
 */
export function generateToken(userId, role) {
  return jwt.sign(
    { userId, role },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

/**
 * Create cookie header for response
 */
export function createAuthCookie(token) {
  return cookie.serialize('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60, // 24 hours
    sameSite: 'lax',
    path: '/',
  });
}

/**
 * Create cookie header to clear auth
 */
export function clearAuthCookie() {
  return cookie.serialize('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
    path: '/',
  });
}
