require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const AWS = require('aws-sdk');
const multer = require('multer');
const multerS3 = require('multer-s3');
const pdf = require('pdf-parse');
const db = require('./db');

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const s3 = new AWS.S3();

// Configure multer for S3 uploads
const upload = multer({
  storage: multerS3({
    s3: s3,
    bucket: process.env.AWS_S3_BUCKET_NAME || 'resume-uploads',
    acl: 'private', // Make files private by default
    metadata: (req, file, cb) => {
      cb(null, { fieldName: file.fieldname });
    },
    key: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const extension = file.originalname.split('.').pop();
      const userId = req.userData ? req.userData.userId : 'anonymous';
      cb(null, `${userId}-${uniqueSuffix}.${extension}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB file size limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only pdf, doc, docx files
    if (file.mimetype === 'application/pdf' || 
        file.mimetype === 'application/msword' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      cb(null, true);
    } else {
      cb(new Error('Only .pdf, .doc, or .docx files are allowed'));
    }
  }
});

const app = express();
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(cookieParser());

const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-token-key';
const SALT_ROUNDS = 10;

/**
 * Helpers
 */
function splitName(full) {
  if (!full || typeof full !== 'string') return null;
  const cleaned = full.trim().replace(/\s+/g, ' ');
  const parts = cleaned.split(' ');
  if (parts.length !== 2) return null; // require exactly "First Last"
  const [first, last] = parts;
  if (!first || !last) return null;
  return { first, last };
}

/**
 * Authentication middleware
 */
const authenticate = (req, res, next) => {
  try {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userData = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (error) {
    console.error('Signup error details:', error.message);
    if (error.code) console.error('SQL error code:', error.code);
    console.error('Signup error details:', error);
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

/**
 * Admin authorization middleware
 */
const authorizeAdmin = (req, res, next) => {
  if (req.userData.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  next();
};

/**
 * Routes
 */

// Signup
app.post('/api/auth/signup', async (req, res) => {
  console.log('Signup request received with body:', JSON.stringify(req.body, null, 2));
  console.log('Signup request received:', req.body);
  try {
    const { email, password, firstName, lastName } = req.body;
    
    // Validate input
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Check if user already exists
    const existingUser = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    
    // Create user (default role is 'user')
    const result = await db.query(
      'INSERT INTO users (email, password, first_name, last_name) VALUES ($1, $2, $3, $4) RETURNING id, email, first_name, last_name, role',
      [email, hashedPassword, firstName, lastName]
    );
    
    const user = result.rows[0];
    
    // Generate token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });
    
    return res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    // Log rich error info on server
    console.error('Signup error details:', error);
    if (error.code) console.error('SQL error code:', error.code);

    // Handle common Postgres errors explicitly
    if (error.code === '23505') {
      // unique_violation (likely duplicate email)
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Fallback: include detail when not in production to help local debugging
    const payload = process.env.NODE_ENV === 'production'
      ? { error: 'Internal server error' }
      : { error: 'Internal server error', detail: error.message };
    return res.status(500).json(payload);
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Find user
    const result = await db.query(
      'SELECT id, email, password, first_name, last_name, role FROM users WHERE email = $1',
      [email]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
    
    const user = result.rows[0];
    
    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
    
    // Generate token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });
    
    return res.status(200).json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Signup error details:', error.message);
    if (error.code) console.error('SQL error code:', error.code);
    console.error('Signup error details:', error);
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  return res.status(200).json({ message: 'Logged out successfully' });
});

// Get current user
app.get('/api/auth/me', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, email, first_name, last_name, role FROM users WHERE id = $1',
      [req.userData.userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const user = result.rows[0];
    
    return res.status(200).json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role
    });
  } catch (error) {
    console.error('Signup error details:', error.message);
    if (error.code) console.error('SQL error code:', error.code);
    console.error('Signup error details:', error);
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Resume Routes
 */

// Helper function to extract information from resume text
function parseResumeText(text) {
  const extracted = {
    name: '',
    currentTitle: '',
    currentCompany: '',
    currentDescription: '',
    education: ''
  };

  // Extract name (usually first line or after common headers)
  const nameMatch = text.match(/^([A-Z][a-z]+\s+[A-Z][a-z]+)/m);
  if (nameMatch) {
    extracted.name = nameMatch[1].trim();
  }

  // Extract current job title (common patterns)
  const titlePatterns = [
    /(?:Current\s*Position|Position|Title)[\s:]*([^\n]+)/i,
    /(?:Senior|Junior|Lead|Principal)?\s*(?:Software|Data|Product|Project|Marketing|Sales|Business)\s*(?:Engineer|Developer|Analyst|Manager|Scientist|Designer)/i,
  ];
  
  for (const pattern of titlePatterns) {
    const match = text.match(pattern);
    if (match) {
      extracted.currentTitle = match[0].trim();
      break;
    }
  }

  // Extract company name
  const companyPatterns = [
    /(?:at|@)\s+([A-Z][A-Za-z\s&,\.]+?)(?:\s*\||$|\n)/,
    /(?:Company|Organization)[\s:]*([^\n]+)/i,
  ];
  
  for (const pattern of companyPatterns) {
    const match = text.match(pattern);
    if (match) {
      extracted.currentCompany = match[1].trim();
      break;
    }
  }

  // Extract job description (look for bullet points or paragraphs after title)
  const descMatch = text.match(/(?:Responsibilities|Description|Duties)[\s:]*([^\n]+(?:\n[•\-\*].*)*)/i);
  if (descMatch) {
    extracted.currentDescription = descMatch[1].trim().substring(0, 500); // Limit length
  }

  // Extract education
  const eduPatterns = [
    /(?:Bachelor|Master|PhD|B\.S\.|M\.S\.|MBA).*?(?:in|of)\s+([^\n]+)/i,
    /(?:Education|Degree)[\s:]*([^\n]+)/i,
  ];
  
  for (const pattern of eduPatterns) {
    const match = text.match(pattern);
    if (match) {
      extracted.education = match[0].trim();
      break;
    }
  }

  return extracted;
}

// Parse PDF resume and extract information
app.post('/api/parseResume', authenticate, multer({ storage: multer.memoryStorage() }).single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse PDF
    let text = '';
    try {
      const pdfParse = require('pdf-parse');
      const data = await pdfParse(req.file.buffer);
      text = data.text;
    } catch (parseError) {
      console.error('PDF parse error:', parseError);
      return res.status(200).json({
        success: true,
        data: {
          name: '',
          currentTitle: '',
          currentCompany: '',
          currentDescription: '',
          education: ''
        },
        message: 'Could not parse PDF. Please fill manually.'
      });
    }

    // Extract information
    const extracted = parseResumeText(text);

    return res.status(200).json({
      success: true,
      data: extracted,
      rawText: text.substring(0, 500) // Return first 500 chars for debugging
    });
  } catch (error) {
    console.error('Resume parsing error:', error);
    return res.status(500).json({ error: 'Failed to parse resume' });
  }
});

// Upload resume details with file
app.post('/api/uploadResumeDetails', authenticate, upload.single('resumeFile'), async (req, res) => {
  try {
    const { name, currentJobTitle, currentJobDescription, currentJobCompany, education } = req.body || {};
    const parsed = splitName(name);
    
    if (!parsed || !currentJobTitle || !currentJobDescription || !currentJobCompany) {
      return res.status(400).json({ error: 'Bad request: missing or invalid fields' });
    }

    // Get file URL from S3 upload
    const fileUrl = req.file ? req.file.location : null;

    // Insert resume with user association
    const result = await db.query(
      `INSERT INTO resumes (user_id, first_name, last_name, current_title, current_description, current_company, education, file_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [req.userData.userId, parsed.first, parsed.last, currentJobTitle, currentJobDescription, currentJobCompany, education || '', fileUrl]
    );
    
    return res.status(200).json({ 
      id: result.rows[0].id,
      fileUrl: fileUrl,
      message: 'Profile saved successfully'
    });
  } catch (e) {
    console.error('Upload error:', e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get resume by ID - with authorization
app.get('/api/getResumeById/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Bad request: invalid ID' });
    }

    let query = `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, education, file_url 
                FROM resumes WHERE id = $1`;
    let params = [id];

    // If not admin, restrict to user's own resumes
    if (req.userData.role !== 'admin') {
      query += ` AND user_id = $2`;
      params.push(req.userData.userId);
    }

    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Resume not found or access denied' });
    }
    
    const r = result.rows[0];
    return res.status(200).json({
      id: r.id,
      userId: r.user_id,
      name: `${r.first_name} ${r.last_name}`,
      currentJobTitle: r.current_title,
      currentJobDescription: r.current_description,
      currentJobCompany: r.current_company,
      education: r.education,
      fileUrl: r.file_url
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get resumes by name - with authorization
app.get('/api/getResumeByName/:name', authenticate, async (req, res) => {
  try {
    const raw = (req.params.name || '').replace(/\+/g, ' ').trim();
    const parsed = splitName(raw);
    
    if (!parsed) {
      return res.status(400).json({ error: 'Bad request: provide both first and last name' });
    }

    const { first, last } = parsed;
    let query, params;

    // Admin can see all matching resumes
    if (req.userData.role === 'admin') {
      // Prefer exact first+last (case-insensitive)
      query = `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, file_url
               FROM resumes WHERE LOWER(first_name) = LOWER($1) AND LOWER(last_name) = LOWER($2)`;
      params = [first, last];
      
      const exact = await db.query(query, params);
      
      let rows = exact.rows;
      if (rows.length === 0) {
        // Fallback: independent matches for admin
        query = `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, file_url
                 FROM resumes WHERE LOWER(first_name) = LOWER($1) OR LOWER(last_name) = LOWER($2) ORDER BY id`;
        const either = await db.query(query, params);
        rows = either.rows;
      }
      
      const data = rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        name: `${r.first_name} ${r.last_name}`,
        currentJobTitle: r.current_title,
        currentJobDescription: r.current_description,
        currentJobCompany: r.current_company,
        fileUrl: r.file_url
      }));
      
      return res.status(200).json(data);
    } else {
      // Regular users can only see their own resumes
      query = `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, file_url
               FROM resumes 
               WHERE user_id = $1 AND (LOWER(first_name) = LOWER($2) AND LOWER(last_name) = LOWER($3))`;
      params = [req.userData.userId, first, last];
      
      const exact = await db.query(query, params);
      
      let rows = exact.rows;
      if (rows.length === 0) {
        // Fallback: independent matches for regular user
        query = `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, file_url
                 FROM resumes 
                 WHERE user_id = $1 AND (LOWER(first_name) = LOWER($2) OR LOWER(last_name) = LOWER($3)) 
                 ORDER BY id`;
        const either = await db.query(query, params);
        rows = either.rows;
      }
      
      const data = rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        name: `${r.first_name} ${r.last_name}`,
        currentJobTitle: r.current_title,
        currentJobDescription: r.current_description,
        currentJobCompany: r.current_company,
        fileUrl: r.file_url
      }));
      
      return res.status(200).json(data);
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's resumes
app.get('/api/myResumes', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, user_id, first_name, last_name, current_title, current_description, current_company, education, file_url 
       FROM resumes WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.userData.userId]
    );
    
    const resumes = result.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      name: `${r.first_name} ${r.last_name}`,
      currentJobTitle: r.current_title,
      currentJobDescription: r.current_description,
      currentJobCompany: r.current_company,
      education: r.education,
      fileUrl: r.file_url
    }));
    
    return res.status(200).json(resumes);
  } catch (error) {
    console.error('Error fetching resumes:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get signed URL for downloading a resume file
app.get('/api/downloadResume/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Bad request: invalid ID' });
    }

    // Get the resume and check authorization
    let query = `SELECT file_url, first_name, last_name FROM resumes WHERE id = $1`;
    let params = [id];

    // If not admin, restrict to user's own resumes
    if (req.userData.role !== 'admin') {
      query += ` AND user_id = $2`;
      params.push(req.userData.userId);
    }

    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Resume not found or access denied' });
    }

    const resume = result.rows[0];
    if (!resume.file_url) {
      return res.status(404).json({ error: 'No file associated with this resume' });
    }

    // Extract the S3 key from the URL
    const url = new URL(resume.file_url);
    const key = url.pathname.substring(1); // Remove leading /

    // Generate a signed URL valid for 5 minutes
    const signedUrl = s3.getSignedUrl('getObject', {
      Bucket: process.env.AWS_S3_BUCKET_NAME || 'resume-uploads',
      Key: key,
      Expires: 300, // 5 minutes
      ResponseContentDisposition: `attachment; filename="${resume.first_name}_${resume.last_name}_resume.pdf"`
    });

    return res.status(200).json({ url: signedUrl });
  } catch (error) {
    console.error('Error generating signed URL:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a resume
app.delete('/api/resumes/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Bad request: invalid ID' });
    }

    // Get the resume to check authorization and get file URL
    let query = `SELECT id, user_id, file_url FROM resumes WHERE id = $1`;
    let params = [id];

    // If not admin, restrict to user's own resumes
    if (req.userData.role !== 'admin') {
      query += ` AND user_id = $2`;
      params.push(req.userData.userId);
    }

    const result = await db.query(query, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Resume not found or access denied' });
    }

    const resume = result.rows[0];

    // Delete from database
    await db.query('DELETE FROM resumes WHERE id = $1', [id]);

    // Optionally delete from S3 (if file exists)
    if (resume.file_url) {
      try {
        const url = new URL(resume.file_url);
        const key = url.pathname.substring(1); // Remove leading /
        await s3.deleteObject({
          Bucket: process.env.AWS_S3_BUCKET_NAME || 'resume-uploads',
          Key: key
        }).promise();
      } catch (s3Error) {
        console.error('Error deleting file from S3:', s3Error);
        // Continue even if S3 deletion fails
      }
    }

    return res.status(200).json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Error deleting resume:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all resumes (admin only)
app.get('/api/allResumes', authenticate, authorizeAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT r.id, r.user_id, r.first_name, r.last_name, r.current_title, r.current_description, 
              r.current_company, r.education, r.file_url, u.email 
       FROM resumes r 
       JOIN users u ON r.user_id = u.id
       ORDER BY r.created_at DESC`
    );
    
    const resumes = result.rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      userEmail: r.email,
      name: `${r.first_name} ${r.last_name}`,
      currentJobTitle: r.current_title,
      currentJobDescription: r.current_description,
      currentJobCompany: r.current_company,
      education: r.education,
      fileUrl: r.file_url
    }));
    
    return res.status(200).json(resumes);
  } catch (error) {
    console.error('Signup error details:', error.message);
    if (error.code) console.error('SQL error code:', error.code);
    console.error('Signup error details:', error);
    console.error(error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
// Add test endpoint
app.get('/', (req, res) => {
  res.status(200).json({ message: 'Server is running' });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API listening on http://0.0.0.0:${PORT}`);
});
