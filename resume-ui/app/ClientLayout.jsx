'use client';

import { useTheme } from '../src/utils/themeHooks';
import { useAuth } from '../src/utils/authHooks';
import Navbar from '../src/components/Navbar';

export default function ClientLayout({ children }) {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  
  const handleLogout = () => {
    logout();
  };

  return (
    <div className={`app-layout ${theme === 'dark' ? 'dark-theme' : ''}`}>
      <Navbar user={user} onLogout={handleLogout} />
      <main className="main-content">
        {children}
      </main>
      <footer className="app-footer">
        <div className="container">
          <p className="text-center small-text">
            &copy; {new Date().getFullYear()} Resume Manager. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
