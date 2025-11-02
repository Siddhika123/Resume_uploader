'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../src/utils/authHooks';
import Input from '../../src/components/Input';
import Button from '../../src/components/Button';
import Card from '../../src/components/Card';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  
  const { login, loading } = useAuth();
  const router = useRouter();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    
    // Basic validation
    if (!email || !password) {
      setFormError('Please fill in all fields');
      return;
    }
    
    try {
      await login(email, password);
      // Navigate to home after successful login
      router.push('/');
    } catch (err) {
      setFormError(err.response?.data?.error || err.response?.data?.message || 'Login failed. Please check your credentials.');
    }
  };
  
  return (
    <div className="auth-container">
      <div className="auth-header">
        <h2 className="auth-title">
          Sign in to your account
        </h2>
        <p className="auth-subtitle">
          Or{' '}
          <Link href="/signup" className="link-primary">
            create a new account
          </Link>
        </p>
      </div>

      <div className="auth-form-container">
        <Card className="auth-form-card">
          <form className="auth-form" onSubmit={handleSubmit}>
            {formError && (
              <div className="form-error-message">
                <div className="error-content">
                  <div className="error-icon">
                    <svg className="icon-error" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="error-message">
                    <p>{formError}</p>
                  </div>
                </div>
              </div>
            )}
            
            <Input
              label="Email address"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
            />

            <Input
              label="Password"
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              fullWidth
            />

            <div>
              <Button
                type="submit"
                fullWidth
                className="w-full justify-center"
                isLoading={loading}
                disabled={loading}
              >
                Sign in
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
