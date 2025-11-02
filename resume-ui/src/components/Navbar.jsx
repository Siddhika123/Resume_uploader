'use client';'use client';

import Link from 'next/link';

import { useAuth } from '../contexts/AuthContext';import { useState } from 'react';

import Link from 'next/link';

export default function Navbar() {import Button from './Button';

  const { user, isAuthenticated, logout } = useAuth();import ThemeToggle from './ThemeToggle';



  return (const Navbar = ({ user, onLogout }) => {

    <nav className="bg-white shadow-lg">  const [isMenuOpen, setIsMenuOpen] = useState(false);

      <div className="max-w-7xl mx-auto px-4">

        <div className="flex justify-between h-16">  return (

          <div className="flex items-center">    <nav className="navbar">

            <Link href="/" className="text-xl font-bold text-blue-600">      <div className="container">

              Resume Manager        <div className="navbar-content">

            </Link>          <div className="navbar-brand">

          </div>            <Link href="/" className="navbar-logo">

                        Resume Manager

          <div className="flex items-center space-x-4">            </Link>

            {isAuthenticated() ? (            <div className="navbar-menu desktop">

              <>              <Link href="/" className="navbar-link">

                <Link href="/my-resumes" className="text-gray-700 hover:text-blue-600">                Home

                  My Resumes              </Link>

                </Link>              {user && (

                {user?.isAdmin && (                <Link href="/my-resumes" className="navbar-link">

                  <Link href="/admin" className="text-gray-700 hover:text-blue-600">                  My Resumes

                    Admin                </Link>

                  </Link>              )}

                )}              {user?.isAdmin && (

                <span className="text-gray-600">                <Link href="/admin" className="navbar-link">

                  {user?.firstName} {user?.lastName}                  Admin Dashboard

                </span>                </Link>

                <button              )}

                  onClick={logout}            </div>

                  className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"          </div>

                >          <div className="navbar-actions desktop">

                  Logout            <div className="theme-toggle-wrapper">

                </button>              <ThemeToggle />

              </>            </div>

            ) : (            {user ? (

              <>              <div className="navbar-user">

                <Link href="/login" className="text-gray-700 hover:text-blue-600">                <span className="user-greeting">

                  Login                  Welcome, {user.name || user.email}!

                </Link>                </span>

                <Link                <button 

                  href="/signup"                  className="btn btn-secondary btn-sm"

                  className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"                  onClick={onLogout}

                >                >

                  Sign Up                  Logout

                </Link>                </button>

              </>              </div>

            )}            ) : (

          </div>              <div className="navbar-auth">

        </div>                <Link href="/login" className="btn btn-secondary btn-sm auth-button">

      </div>                  Login

    </nav>                </Link>

  );                <Link href="/signup" className="btn btn-primary btn-sm auth-button">

}                  Sign Up

                </Link>
              </div>
            )}
          </div>
          <div className="menu-toggle">
            <button
              type="button"
              className="menu-button"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              <span className="sr-only">Open main menu</span>
              {/* Icon when menu is closed */}
              <svg
                className={`menu-icon ${isMenuOpen ? 'hidden' : 'visible'}`}
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
              {/* Icon when menu is open */}
              <svg
                className={`menu-icon ${isMenuOpen ? 'visible' : 'hidden'}`}
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className={`mobile-menu ${isMenuOpen ? 'show' : ''}`}>
        <div className="mobile-nav-links">
          <Link
            href="/"
            className="mobile-nav-link"
            onClick={() => setIsMenuOpen(false)}
          >
            Home
          </Link>
          {user && (
            <Link
              href="/my-resumes"
              className="mobile-nav-link"
              onClick={() => setIsMenuOpen(false)}
            >
              My Resumes
            </Link>
          )}
          {user?.isAdmin && (
            <Link
              href="/admin"
              className="mobile-nav-link"
              onClick={() => setIsMenuOpen(false)}
            >
              Admin Dashboard
            </Link>
          )}
        </div>
        <div className="mobile-user-section">
          {user ? (
            <div className="mobile-user-info">
              <div className="user-avatar">
                <div className="avatar-circle">
                  <span className="avatar-initial">
                    {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="user-details">
                <div className="user-name">
                  {user.name || user.email}
                </div>
                <div className="user-email">
                  {user.email}
                </div>
              </div>
              <button
                className="logout-button"
                onClick={onLogout}
              >
                <span className="sr-only">Logout</span>
                <svg 
                  className="icon" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth="2" 
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
                  />
                </svg>
              </button>
            </div>
          ) : (
            <div className="mobile-auth-buttons">
              <Link 
                href="/login" 
                className="btn btn-secondary"
                onClick={() => setIsMenuOpen(false)}
              >
                Login
              </Link>
              <Link 
                href="/signup" 
                className="btn btn-primary"
                onClick={() => setIsMenuOpen(false)}
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;