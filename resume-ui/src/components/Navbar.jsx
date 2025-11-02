'use client';
import { useAuth } from '../utils/authHooks';
import Link from 'next/link';
import Button from './Button';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-gray-900 dark:text-white">
              Resume Manager
            </Link>
          </div>
          
          <div className="flex items-center gap-4">
            {isAuthenticated() ? (
              <>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {user?.email}
                </span>
                <Link href="/my-resumes">
                  <Button variant="secondary" size="sm">My Resumes</Button>
                </Link>
                {user?.isAdmin && (
                  <Link href="/admin">
                    <Button variant="secondary" size="sm">Admin</Button>
                  </Link>
                )}
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="secondary" size="sm">Login</Button>
                </Link>
                <Link href="/signup">
                  <Button size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
