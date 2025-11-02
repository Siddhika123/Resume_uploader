'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useAuth } from '../../src/utils/authHooks';
import Button from '../../src/components/Button';
import Card, { CardHeader, CardTitle, CardContent, CardFooter } from '../../src/components/Card';
import Input from '../../src/components/Input';

export default function AdminDashboard() {
  const [resumes, setResumes] = useState([]);
  const [filteredResumes, setFilteredResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all'); // 'all', 'name', 'email', 'title', 'company'
  
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  
  // Redirect if not admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated() || !user?.isAdmin)) {
      router.push('/');
    }
  }, [isAuthenticated, authLoading, user, router]);
  
  // Fetch all resumes on component mount
  useEffect(() => {
    if (isAuthenticated() && user?.isAdmin) {
      fetchAllResumes();
    }
  }, [isAuthenticated, user]);
  
  // Filter resumes when search term or filter changes
  useEffect(() => {
    filterResumes();
  }, [searchTerm, filterBy, resumes]);
  
  const fetchAllResumes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.get('/api/allResumes');
      setResumes(response.data);
      setFilteredResumes(response.data);
    } catch (err) {
      setError('Failed to load resumes. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const filterResumes = () => {
    if (!searchTerm.trim()) {
      setFilteredResumes(resumes);
      return;
    }
    
    const term = searchTerm.toLowerCase();
    const filtered = resumes.filter(resume => {
      switch (filterBy) {
        case 'name':
          return resume.name.toLowerCase().includes(term);
        case 'email':
          return resume.userEmail.toLowerCase().includes(term);
        case 'title':
          return resume.currentJobTitle.toLowerCase().includes(term);
        case 'company':
          return resume.currentJobCompany.toLowerCase().includes(term);
        case 'all':
        default:
          return (
            resume.name.toLowerCase().includes(term) ||
            resume.userEmail.toLowerCase().includes(term) ||
            resume.currentJobTitle.toLowerCase().includes(term) ||
            resume.currentJobCompany.toLowerCase().includes(term)
          );
      }
    });
    
    setFilteredResumes(filtered);
  };
  
  const handleDownload = async (id, name) => {
    try {
      const response = await axios.get(`/api/downloadResume/${id}`);
      const signedUrl = response.data.url;
      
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
  
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this resume?')) {
      return;
    }
    
    try {
      await axios.delete(`/api/resumes/${id}`);
      setResumes(resumes.filter(resume => resume.id !== id));
      alert('Resume deleted successfully');
    } catch (err) {
      console.error('Failed to delete resume:', err);
      alert('Failed to delete resume. Please try again later.');
    }
  };
  
  if (authLoading || !user) {
    return null;
  }
  
  if (!user.isAdmin) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            View and manage all resume profiles
          </p>
        </div>
        
        {/* Search and Filter Section */}
        <Card className="mb-6">
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Search
                </label>
                <Input
                  type="text"
                  placeholder="Search resumes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Filter By
                </label>
                <select
                  value={filterBy}
                  onChange={(e) => setFilterBy(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                >
                  <option value="all">All Fields</option>
                  <option value="name">Name</option>
                  <option value="email">Email</option>
                  <option value="title">Job Title</option>
                  <option value="company">Company</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {filteredResumes.length} of {resumes.length} resumes
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setFilterBy('all');
                }}
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Resumes List */}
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
        
        {!loading && !error && filteredResumes.length === 0 && (
          <Card>
            <CardContent>
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No resumes found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {searchTerm ? 'Try adjusting your search filters.' : 'No resumes have been uploaded yet.'}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
        
        {!loading && !error && filteredResumes.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredResumes.map((resume) => (
              <Card key={resume.id}>
                <CardHeader>
                  <CardTitle>{resume.name}</CardTitle>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{resume.userEmail}</p>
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
                        Download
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
  );
}
