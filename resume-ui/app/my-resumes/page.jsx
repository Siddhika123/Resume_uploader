'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuth } from '../../src/utils/authHooks';
import Button from '../../src/components/Button';
import Card, { CardHeader, CardTitle, CardContent, CardFooter } from '../../src/components/Card';
import ResumeForm from '../../src/components/ResumeForm';

export default function MyResumesPage() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  
  // Redirect if not authenticated (but wait for auth to load first)
  useEffect(() => {
    if (!authLoading && !isAuthenticated()) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);
  
  // Fetch user's resumes on component mount
  useEffect(() => {
    if (isAuthenticated()) {
      fetchResumes();
    }
  }, [isAuthenticated]);
  
  const fetchResumes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.get('/api/myResumes');
      setResumes(response.data);
    } catch (err) {
      setError('Failed to load resumes. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this resume?')) {
      return;
    }
    
    try {
      await axios.delete(`/api/resumes/${id}`);
      // Update the resumes list
      setResumes(resumes.filter(resume => resume.id !== id));
    } catch (err) {
      console.error('Failed to delete resume:', err);
      alert('Failed to delete resume. Please try again later.');
    }
  };

  const handleDownload = async (id, name) => {
    try {
      // Get signed URL from backend
      const response = await axios.get(`/api/downloadResume/${id}`);
      const signedUrl = response.data.url;
      
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = signedUrl;
      link.download = `${name.replace(/\s+/g, '_')}_resume.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Failed to download resume:', err);
      alert('Failed to download resume. Please try again later.');
    }
  };
  
  const handleUploadSuccess = (data) => {
    // Refresh the resumes list after successful upload
    fetchResumes();
  };
  
  if (!isAuthenticated()) {
    return null; // Will redirect
  }
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Resume Profiles</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-400">Upload your resume and create your profile - we'll extract the information automatically!</p>
        
        {/* Upload Section */}
        <div className="mt-6">
          <ResumeForm onSuccess={handleUploadSuccess} />
        </div>
        
        {/* Resumes List */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Your Saved Profiles</h2>
          
          {loading && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              <p className="mt-2 text-gray-600">Loading resumes...</p>
            </div>
          )}
          
          {error && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2h-1V9a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              </div>
            </div>
          )}
          
          {!loading && !error && resumes.length === 0 && (
            <Card>
              <CardContent>
                <div className="text-center py-8">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No resumes</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by uploading a new resume.</p>
                </div>
              </CardContent>
            </Card>
          )}
          
          {!loading && !error && resumes.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {resumes.map((resume) => (
                <Card key={resume.id}>
                  <CardHeader>
                    <CardTitle>{resume.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Title:</span> {resume.currentJobTitle}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        <span className="font-medium">Company:</span> {resume.currentJobCompany}
                      </p>
                      {resume.education && (
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          <span className="font-medium">Education:</span> {resume.education}
                        </p>
                      )}
                      <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                        <span className="font-medium">Description:</span> {resume.currentJobDescription}
                      </p>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <div className="flex gap-2 w-full">
                      {resume.fileUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(resume.id, resume.name)}
                          className="flex-1"
                        >
                          Download PDF
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(resume.id)}
                        className="flex-1 text-red-600 hover:text-red-700 dark:text-red-400"
                      >
                        Delete
                      </Button>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
