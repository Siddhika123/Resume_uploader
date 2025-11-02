'use client';

import Link from 'next/link';
import { useAuth } from '../src/utils/authHooks';
import Button from '../src/components/Button';
import Card, { CardHeader, CardTitle, CardDescription, CardContent } from '../src/components/Card';

export default function HomePage() {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="page-container">
      {/* Hero section */}
      <div className="hero-section">
        <div className="container">
          <div className="text-center">
            <h1 className="hero-title">
              Resume Manager
            </h1>
            <p className="hero-subtitle">
              A simple way to store and manage your resume files securely.
            </p>
            
            <div className="hero-actions">
              {isAuthenticated ? (
                <Link href="/my-resumes">
                  <Button size="lg">
                    Manage My Resumes
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/signup">
                    <Button size="lg">
                      Get Started
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button size="lg" variant="outline">
                      Sign In
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Features section */}
      <div className="features-section">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Secure Storage</CardTitle>
                <CardDescription>
                  Your resumes are stored securely in the cloud
                </CardDescription>
              </CardHeader>
              <CardContent>
                All files are encrypted and stored securely using industry-standard practices.
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Easy Access</CardTitle>
                <CardDescription>
                  Access your resumes from anywhere
                </CardDescription>
              </CardHeader>
              <CardContent>
                Upload, download, and manage your resume files from any device.
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Version Control</CardTitle>
                <CardDescription>
                  Keep track of different versions
                </CardDescription>
              </CardHeader>
              <CardContent>
                Maintain multiple versions of your resume for different job applications.
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
