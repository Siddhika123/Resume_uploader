'use client';'use client';

import { useState } from 'react';

import axios from 'axios';import { useState } from 'react';

import axios from 'axios';

export default function ResumeForm({ onSuccess }) {import Button from './Button';

  const [formData, setFormData] = useState({import Input from './Input';

    firstName: '',import Card, { CardHeader, CardTitle, CardContent } from './Card';

    lastName: '',

    currentTitle: '',export default function ResumeForm({ onSuccess }) {

    currentDescription: '',  const [formData, setFormData] = useState({

    currentCompany: '',    name: '',

    education: '',    currentJobTitle: '',

  });    currentJobDescription: '',

  const [file, setFile] = useState(null);    currentJobCompany: '',

  const [loading, setLoading] = useState(false);    education: ''

  const [error, setError] = useState('');  });

  const [file, setFile] = useState(null);

  const handleFileChange = async (e) => {  const [parsing, setParsing] = useState(false);

    const selectedFile = e.target.files[0];  const [uploading, setUploading] = useState(false);

    if (selectedFile && selectedFile.type === 'application/pdf') {  const [error, setError] = useState('');

      setFile(selectedFile);

      setError('');  const handleFileChange = async (e) => {

          const selectedFile = e.target.files[0];

      // Parse PDF    if (!selectedFile) return;

      try {

        const parsedData = await parsePDF(selectedFile);    // Only accept PDF files

        if (parsedData) {    if (selectedFile.type !== 'application/pdf') {

          setFormData(prev => ({      setError('Please upload a PDF file');

            ...prev,      return;

            ...parsedData    }

          }));

        }    setFile(selectedFile);

      } catch (err) {    setError('');

        console.error('Error parsing PDF:', err);

      }    // Parse the PDF automatically

    } else {    await parsePDF(selectedFile);

      setError('Please select a PDF file');  };

    }

  };  const parsePDF = async (pdfFile) => {

    try {

  const parsePDF = async (file) => {      setParsing(true);

    return new Promise(async (resolve, reject) => {      setError('');

      try {

        if (!window.pdfjsLib) {      // Check if pdf.js library is loaded

          console.error('PDF.js library not loaded');      if (!window.pdfjsLib) {

          resolve(null);        console.error('PDF.js library not loaded');

          return;        setError('PDF parser not ready. Please try again.');

        }        setParsing(false);

        return;

        console.log('Starting PDF parsing...');      }

        const arrayBuffer = await file.arrayBuffer();

              console.log('Starting PDF parsing...');

        const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });

        const pdf = await loadingTask.promise;      // Read file as array buffer

              const arrayBuffer = await pdfFile.arrayBuffer();

        console.log(`PDF loaded. Number of pages: ${pdf.numPages}`);      console.log('File loaded, size:', arrayBuffer.byteLength);

              

        let fullText = '';      // Load PDF document

              const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {      const pdf = await loadingTask.promise;

          const page = await pdf.getPage(pageNum);      console.log('PDF loaded, pages:', pdf.numPages);

          const textContent = await page.getTextContent();      

          const pageText = textContent.items.map(item => item.str).join(' ');      // Extract text from all pages

          fullText += pageText + '\n';      let fullText = '';

        }      for (let i = 1; i <= pdf.numPages; i++) {

                const page = await pdf.getPage(i);

        console.log('Extracted text length:', fullText.length);        const textContent = await page.getTextContent();

        console.log('First 300 chars:', fullText.substring(0, 300));        const pageText = textContent.items.map(item => item.str).join(' ');

                fullText += pageText + '\n';

        const formDataToSend = new FormData();      }

        formDataToSend.append('text', fullText);

              console.log('Extracted text length:', fullText.length);

        const response = await axios.post('/api/parseResume', formDataToSend, {      console.log('First 200 chars:', fullText.substring(0, 200));

          headers: { 'Content-Type': 'multipart/form-data' }

        });      // Send extracted text to server for parsing

              const formData = new FormData();

        console.log('Parsing result:', response.data);      formData.append('text', fullText);

        resolve(response.data);

              const response = await axios.post('/api/parseResume', formData, {

      } catch (error) {        headers: {

        console.error('Error in parsePDF:', error);          'Content-Type': 'multipart/form-data',

        reject(error);        },

      }      });

    });

  };      console.log('Server response:', response.data);



  const handleSubmit = async (e) => {      if (response.data.extracted) {

    e.preventDefault();        // Auto-fill form with extracted data

    if (!file) {        setFormData({

      setError('Please select a file');          name: response.data.extracted.name || '',

      return;          currentJobTitle: response.data.extracted.title || '',

    }          currentJobDescription: '',

          currentJobCompany: response.data.extracted.company || '',

    setLoading(true);          education: response.data.extracted.education || ''

    setError('');        });

        console.log('Form auto-filled with:', response.data.extracted);

    try {      }

      // Get presigned URL    } catch (err) {

      const presignResponse = await axios.post('/api/s3/presign', {      console.error('PDF parsing error:', err);

        fileName: file.name,      setError('Failed to parse PDF. Please fill the form manually.');

        fileType: file.type,    } finally {

      });      setParsing(false);

    }

      const { uploadUrl, fileUrl } = presignResponse.data;  };



      // Upload to S3  const handleChange = (e) => {

      await axios.put(uploadUrl, file, {    const { name, value } = e.target;

        headers: { 'Content-Type': file.type },    setFormData(prev => ({

      });      ...prev,

      [name]: value

      // Save resume details    }));

      await axios.post('/api/uploadResumeDetails', {  };

        ...formData,

        fileUrl,  const handleSubmit = async (e) => {

      });    e.preventDefault();

    setError('');

      alert('Resume uploaded successfully!');

      if (onSuccess) onSuccess();    // Validation

          if (!formData.name || !formData.currentJobTitle || !formData.currentJobDescription || !formData.currentJobCompany) {

      // Reset form      setError('Please fill in all required fields');

      setFormData({      return;

        firstName: '',    }

        lastName: '',

        currentTitle: '',    if (!file) {

        currentDescription: '',      setError('Please upload a resume file');

        currentCompany: '',      return;

        education: '',    }

      });

      setFile(null);    try {

            setUploading(true);

    } catch (error) {

      console.error('Upload error:', error);      // Step 1: Get presigned URL

      setError(error.response?.data?.error || 'Failed to upload resume');      const presignResponse = await axios.post('/api/s3/presign', {

    } finally {        filename: file.name,

      setLoading(false);        contentType: file.type,

    }      });

  };

      const { uploadUrl, key, fileUrl } = presignResponse.data;

  return (

    <form onSubmit={handleSubmit} className="space-y-4">      // Step 2: Upload file directly to S3

      {error && (      await axios.put(uploadUrl, file, {

        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">        headers: {

          {error}          'Content-Type': file.type,

        </div>        },

      )}      });



      <div>      // Step 3: Save resume details to database

        <label className="block text-sm font-medium text-gray-700">PDF Resume</label>      const response = await axios.post('/api/uploadResumeDetails', {

        <input        name: formData.name,

          type="file"        currentJobTitle: formData.currentJobTitle,

          accept=".pdf"        currentJobDescription: formData.currentJobDescription,

          onChange={handleFileChange}        currentJobCompany: formData.currentJobCompany,

          className="mt-1 block w-full"        education: formData.education,

          required        fileUrl: fileUrl,

        />      });

      </div>

      // Reset form

      <div>      setFormData({

        <label className="block text-sm font-medium text-gray-700">First Name</label>        name: '',

        <input        currentJobTitle: '',

          type="text"        currentJobDescription: '',

          value={formData.firstName}        currentJobCompany: '',

          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}        education: ''

          className="mt-1 block w-full border rounded px-3 py-2"      });

          required      setFile(null);

        />

      </div>      // Call success callback

      if (onSuccess) {

      <div>        onSuccess(response.data);

        <label className="block text-sm font-medium text-gray-700">Last Name</label>      }

        <input    } catch (err) {

          type="text"      console.error('Upload error:', err);

          value={formData.lastName}      setError(err.response?.data?.error || 'Failed to upload resume');

          onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}    } finally {

          className="mt-1 block w-full border rounded px-3 py-2"      setUploading(false);

        />    }

      </div>  };



      <div>  return (

        <label className="block text-sm font-medium text-gray-700">Current Title</label>    <Card>

        <input      <CardHeader>

          type="text"        <CardTitle>Upload Resume & Create Profile</CardTitle>

          value={formData.currentTitle}        <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">

          onChange={(e) => setFormData({ ...formData, currentTitle: e.target.value })}          Upload your PDF resume and fill in your profile information below.

          className="mt-1 block w-full border rounded px-3 py-2"        </p>

        />      </CardHeader>

      </div>      <CardContent>

        <form onSubmit={handleSubmit} className="space-y-4">

      <div>          {error && (

        <label className="block text-sm font-medium text-gray-700">Current Company</label>            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-4">

        <input              <p className="text-red-800 dark:text-red-200 text-sm">{error}</p>

          type="text"            </div>

          value={formData.currentCompany}          )}

          onChange={(e) => setFormData({ ...formData, currentCompany: e.target.value })}

          className="mt-1 block w-full border rounded px-3 py-2"          {parsing && (

        />            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4">

      </div>              <p className="text-blue-800 dark:text-blue-200 text-sm">

                ⏳ Extracting information from your resume...

      <div>              </p>

        <label className="block text-sm font-medium text-gray-700">Description</label>            </div>

        <textarea          )}

          value={formData.currentDescription}

          onChange={(e) => setFormData({ ...formData, currentDescription: e.target.value })}          <div>

          className="mt-1 block w-full border rounded px-3 py-2"            <label className="block text-sm font-medium mb-2">

          rows="3"              Upload Resume (PDF) *

        />            </label>

      </div>            <input

              type="file"

      <div>              accept=".pdf"

        <label className="block text-sm font-medium text-gray-700">Education</label>              onChange={handleFileChange}

        <input              className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-200"

          type="text"              disabled={parsing || uploading}

          value={formData.education}            />

          onChange={(e) => setFormData({ ...formData, education: e.target.value })}            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">

          className="mt-1 block w-full border rounded px-3 py-2"              Upload your PDF - we'll try to extract information automatically

        />            </p>

      </div>          </div>



      <button          <Input

        type="submit"            label="Full Name *"

        disabled={loading}            name="name"

        className="w-full bg-blue-500 text-white py-2 px-4 rounded hover:bg-blue-600 disabled:opacity-50"            value={formData.name}

      >            onChange={handleChange}

        {loading ? 'Uploading...' : 'Upload Resume'}            placeholder="John Doe"

      </button>            required

    </form>            disabled={uploading}

  );          />

}

          <Input
            label="Current Job Title *"
            name="currentJobTitle"
            value={formData.currentJobTitle}
            onChange={handleChange}
            placeholder="Senior Software Engineer"
            required
            disabled={uploading}
          />

          <Input
            label="Current Company *"
            name="currentJobCompany"
            value={formData.currentJobCompany}
            onChange={handleChange}
            placeholder="Tech Corp"
            required
            disabled={uploading}
          />

          <div>
            <label className="block text-sm font-medium mb-2">
              Job Description *
            </label>
            <textarea
              name="currentJobDescription"
              value={formData.currentJobDescription}
              onChange={handleChange}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="Describe your current role and responsibilities..."
              required
              disabled={uploading}
            />
          </div>

          <Input
            label="Education"
            name="education"
            value={formData.education}
            onChange={handleChange}
            placeholder="B.S. in Computer Science, MIT"
            disabled={uploading}
          />

          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={uploading || parsing}
              className="flex-1"
            >
              {uploading ? 'Uploading...' : 'Save Profile'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
