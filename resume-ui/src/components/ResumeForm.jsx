'use client';

import { useState } from 'react';
import axios from 'axios';
import Button from './Button';
import Input from './Input';

export default function ResumeForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    currentTitle: '',
    currentDescription: '',
    currentCompany: '',
    education: ''
  });
  
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // Validate file type
    if (selectedFile.type !== 'application/pdf') {
      setError('Please select a PDF file');
      return;
    }

    setFile(selectedFile);
    setError('');

    // Parse PDF
    await parsePDF(selectedFile);
  };

  const parsePDF = async (pdfFile) => {
    setParsing(true);
    try {
      // Use pdf.js to extract text from PDF
      if (typeof window !== 'undefined' && window.pdfjsLib) {
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items.map(item => item.str).join(' ');
          fullText += pageText + ' ';
        }

        console.log('Extracted PDF text (first 500 chars):', fullText.substring(0, 500));

        // Send text to backend for parsing
        const formDataToSend = new FormData();
        formDataToSend.append('text', fullText);

        const response = await axios.post('/api/parseResume', formDataToSend);
        console.log('Parsed resume data:', response.data);

        // The API returns { text, extracted } - use extracted field
        const extracted = response.data.extracted || response.data;

        // Split name into first and last
        let firstName = '';
        let lastName = '';
        if (extracted.name) {
          const nameParts = extracted.name.trim().split(/\s+/);
          firstName = nameParts[0] || '';
          lastName = nameParts.slice(1).join(' ') || '';
        }

        // Auto-fill form with parsed data
        setFormData({
          firstName: firstName || extracted.firstName || '',
          lastName: lastName || extracted.lastName || '',
          currentTitle: extracted.title || extracted.currentTitle || '',
          currentDescription: extracted.description || extracted.currentDescription || '',
          currentCompany: extracted.company || extracted.currentCompany || '',
          education: extracted.education || ''
        });
        
        console.log('Form data set to:', {
          firstName,
          lastName,
          currentTitle: extracted.title,
          currentCompany: extracted.company,
          education: extracted.education
        });
      }
    } catch (err) {
      console.error('PDF parsing error:', err);
      setError('Could not parse PDF. Please fill in the details manually.');
    } finally {
      setParsing(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUploading(true);

    try {
      if (!file) {
        setError('Please select a PDF file');
        setUploading(false);
        return;
      }

      // Step 1: Get presigned URL
      const presignResponse = await axios.post('/api/s3/presign', {
        filename: file.name,
        contentType: file.type
      });

      const { uploadUrl, key } = presignResponse.data;

      // Step 2: Upload file to S3
      await axios.put(uploadUrl, file, {
        headers: {
          'Content-Type': file.type
        }
      });

      // Step 3: Save resume details to database
      const resumeData = {
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        currentJobTitle: formData.currentTitle,
        currentJobDescription: formData.currentDescription,
        currentJobCompany: formData.currentCompany,
        education: formData.education,
        fileUrl: key
      };

      await axios.post('/api/uploadResumeDetails', resumeData);

      // Reset form
      setFormData({
        firstName: '',
        lastName: '',
        currentTitle: '',
        currentDescription: '',
        currentCompany: '',
        education: ''
      });
      setFile(null);
      
      // Reset file input
      const fileInput = document.getElementById('resume-file');
      if (fileInput) fileInput.value = '';

      if (onSuccess) {
        onSuccess();
      }

      alert('Resume uploaded successfully!');
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.error || 'Failed to upload resume. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-8">
      <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Upload Resume</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-md p-4">
            {error}
          </div>
        )}

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Upload PDF Resume *
          </label>
          <input
            id="resume-file"
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          {parsing && (
            <p className="mt-2 text-sm text-blue-600">Parsing PDF...</p>
          )}
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="First Name"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required
            fullWidth
          />
          <Input
            label="Last Name"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            fullWidth
          />
        </div>

        <Input
          label="Current Job Title"
          name="currentTitle"
          value={formData.currentTitle}
          onChange={handleChange}
          required
          fullWidth
        />

        <Input
          label="Current Company"
          name="currentCompany"
          value={formData.currentCompany}
          onChange={handleChange}
          fullWidth
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Job Description
          </label>
          <textarea
            name="currentDescription"
            value={formData.currentDescription}
            onChange={handleChange}
            rows="4"
            style={{ color: '#111827' }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Education
          </label>
          <textarea
            name="education"
            value={formData.education}
            onChange={handleChange}
            rows="3"
            style={{ color: '#111827' }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800"
          />
        </div>

        <Button
          type="submit"
          disabled={uploading || parsing}
          className="w-full"
        >
          {uploading ? 'Uploading...' : parsing ? 'Parsing PDF...' : 'Upload Resume'}
        </Button>
      </form>
    </div>
  );
}
