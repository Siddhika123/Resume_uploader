# Resume Management Application - Complete Documentation

## 🚀 Live Deployment
**Production URL**: https://resume-1a626z1c3-siddhikseth27-9052s-projects.vercel.app

## 📋 Table of Contents
- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [File Structure](#file-structure)
- [Key Features](#key-features)
- [Deployment Process](#deployment-process)
- [Issues Encountered & Solutions](#issues-encountered--solutions)
- [Environment Variables](#environment-variables)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)

---

## 🎯 Project Overview

A full-stack resume management application that allows users to:
- Upload and parse PDF resumes
- Store resume data in PostgreSQL database
- Store PDF files in AWS S3
- View, download, and delete resumes
- Admin panel for managing all resumes
- User authentication with JWT

## 🏗️ Architecture

**Deployment Strategy**: Vercel Serverless (Single Platform)
- **Frontend**: Next.js 14 App Router
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: Supabase PostgreSQL (connection pooling enabled)
- **File Storage**: AWS S3
- **Authentication**: JWT with HTTP-only cookies

**Why Vercel-only?**
- Simplified deployment (single command: `vercel --prod`)
- No CORS issues (colocated frontend and backend)
- Automatic HTTPS and CDN
- Built-in serverless functions
- Environment variable management

---

## 🛠️ Technology Stack

### Frontend
- **Next.js 14.2.33** - React framework with App Router
- **React 18.3** - UI library
- **Axios** - HTTP client for API calls
- **Tailwind CSS** - Styling
- **PDF.js** - Client-side PDF rendering

### Backend
- **Next.js API Routes** - Serverless functions
- **Node.js 22** - Runtime environment
- **bcryptjs** - Password hashing (pure JS, serverless-compatible)
- **jsonwebtoken** - JWT authentication
- **cookie** - Cookie parsing and serialization

### Database & Storage
- **PostgreSQL** (Supabase) - User and resume metadata
- **pg** - PostgreSQL client with connection pooling
- **AWS S3** - PDF file storage
- **aws-sdk** - S3 operations

---

## 📁 File Structure & Functions

```
resume-ui/
├── app/
│   ├── api/                          # API Routes (serverless functions)
│   │   ├── auth/
│   │   │   ├── login/route.js        # POST - User login with bcryptjs & JWT
│   │   │   ├── signup/route.js       # POST - User registration
│   │   │   ├── logout/route.js       # POST - Clear auth cookie
│   │   │   └── me/route.js           # GET - Get current user from JWT
│   │   ├── myResumes/route.js        # GET - Fetch user's resumes
│   │   ├── allResumes/route.js       # GET - Fetch all resumes (admin only)
│   │   ├── parseResume/route.js      # POST - Extract text from PDF
│   │   ├── uploadResumeDetails/route.js  # POST - Save resume metadata to DB
│   │   ├── downloadResume/[id]/route.js  # GET - Generate S3 presigned URL
│   │   ├── resumes/[id]/route.js     # DELETE - Delete from DB & S3
│   │   └── s3/presign/route.js       # POST - Get presigned upload URL
│   ├── page.jsx                      # Home - Resume upload form
│   ├── login/page.jsx                # Login page
│   ├── signup/page.jsx               # Signup page
│   ├── my-resumes/page.jsx           # User's resume list
│   ├── admin/page.jsx                # Admin panel (all resumes)
│   ├── layout.jsx                    # Root layout with providers
│   ├── ClientLayout.jsx              # Client-side navigation wrapper
│   └── globals.css                   # Global styles
├── lib/
│   ├── db.js                         # PostgreSQL singleton pool (serverless)
│   ├── auth.js                       # JWT generation, cookie utilities
│   └── s3.js                         # S3 presigned URLs, upload/download
├── src/
│   ├── components/
│   │   ├── Button.jsx                # Reusable styled button
│   │   ├── Card.jsx                  # Card container component
│   │   ├── Input.jsx                 # Form input with label
│   │   ├── Navbar.jsx                # Navigation with auth state
│   │   └── ResumeForm.jsx            # Resume upload + PDF parsing
│   └── contexts/
│       ├── AuthContext.jsx           # Global auth state (login/logout/user)
│       └── ThemeContext.jsx          # Theme state management
├── package.json                      # Dependencies (bcryptjs, pg, aws-sdk)
├── next.config.js                    # Next.js configuration
└── tailwind.config.js                # Tailwind CSS configuration
```

---

## ✨ Key Features & Implementation

### 1. **Authentication System**
**Files**: `app/api/auth/*/route.js`, `lib/auth.js`, `src/contexts/AuthContext.jsx`

**Flow**:
1. User submits login/signup form
2. API route validates credentials
3. bcryptjs hashes/compares password
4. JWT generated with user ID and role
5. JWT stored in HTTP-only cookie
6. Client-side context checks `/api/auth/me` on load

**Key Functions**:
- `generateToken(userId, role)` - Creates JWT with 24h expiry
- `createAuthCookie(token)` - HTTP-only cookie with secure flag
- `authenticate(request)` - Extracts & verifies JWT from cookie
- `isAdmin(userData)` - Role-based access control

### 2. **Resume Upload Flow**
**Files**: `app/page.jsx`, `src/components/ResumeForm.jsx`, `app/api/s3/presign/route.js`

**Flow**:
1. User selects PDF file
2. Client requests presigned S3 URL from `/api/s3/presign`
3. Client uploads PDF directly to S3 using presigned URL (bypasses serverless)
4. PDF.js extracts text from PDF on client-side
5. Client sends resume data + S3 key to `/api/uploadResumeDetails`
6. Backend saves metadata to PostgreSQL

**Why Presigned URLs?**
- Reduces serverless function execution time
- Avoids 4.5MB payload limit on Vercel functions
- Better performance for large files

### 3. **Database Connection Pooling**
**File**: `lib/db.js`

**Implementation**:
```javascript
let pool; // Singleton instance
function getPool() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 1, // 1 connection per serverless instance
      idleTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false }
    });
  }
  return pool;
}
```

**Why?**
- Serverless functions are ephemeral but can be reused
- Singleton pattern reuses connection across invocations
- Prevents "too many connections" error

### 4. **Dynamic Imports (Critical for Serverless)**
**All API routes**

**Problem**: Top-level ES6 imports fail in Vercel serverless with certain packages

**Solution**: Dynamic imports inside function handlers
```javascript
export async function POST(request) {
  // Load modules at runtime
  const bcrypt = (await import('bcryptjs')).default;
  const { generateToken } = await import('../../../../lib/auth');
  const { default: db } = await import('../../../../lib/db');
  
  // ... use imported modules
}
```

### 5. **S3 Operations**
**File**: `lib/s3.js`

**Key Functions**:
- `getPresignedUploadUrl(key, contentType)` - 5-min upload URL
- `getPresignedDownloadUrl(key, filename)` - 5-min download URL
- `deleteFromS3(key)` - Remove file from bucket
- `generateS3Key(userId, originalFilename)` - Unique filename

**Configuration**:
```javascript
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim(),
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim(),
  region: (process.env.AWS_REGION || 'eu-north-1').trim()
});
```
*Note: `.trim()` removes whitespace from environment variables*

---

## 🚢 Deployment Process

### Step 1: Install Vercel CLI
```bash
npm install -g vercel
cd resume-ui
npm install
```

### Step 2: Link Project (First Time Only)
```bash
vercel link
```

### Step 3: Set Environment Variables
```bash
# Database
vercel env add DATABASE_URL production
# Paste: postgresql://user:pass@host:5432/db

# JWT Secret
vercel env add JWT_SECRET production
# Paste: your-secret-key

# AWS Credentials
vercel env add AWS_ACCESS_KEY_ID production
vercel env add AWS_SECRET_ACCESS_KEY production
vercel env add AWS_S3_BUCKET_NAME production
vercel env add AWS_REGION production
```

### Step 4: Deploy
```bash
vercel --prod
```

### Step 5: Database Setup
1. Go to Supabase dashboard
2. Run SQL from `resume-api/schema.sql`:
```sql
CREATE TABLE users (...);
CREATE TABLE resumes (...);
```

### Step 6: Create Admin User
```bash
cd ../resume-api
node create-admin.js
# Creates: admin@resume.com / admin123
```

### Step 7: Configure S3 CORS
AWS Console → S3 → nium-test → Permissions → CORS:
```json
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
  "AllowedOrigins": ["*"],
  "ExposeHeaders": ["ETag"]
}]
```

---

## 🐛 Issues Encountered & Solutions

### Issue 1: 405 Method Not Allowed on All POST Requests ❌ → ✅

**Symptom**: 
- All POST requests to `/api/auth/login`, `/api/auth/signup` returned 405
- Browser console: `POST https://...vercel.app/api/auth/login 405`
- Response was empty (no JSON)

**Investigation**:
1. PowerShell test worked: `Invoke-WebRequest` returned 401 (correct)
2. Browser failed: 405
3. Response headers showed `x-matched-path: /500` (route crashing before POST handler)

**Root Cause**: Top-level ES6 imports failing in Vercel serverless, causing entire route module to fail loading

**Solution**: Converted all imports to dynamic imports
```javascript
// ❌ BEFORE (caused 405)
import bcrypt from 'bcrypt';
import db from '../../../../lib/db';

export async function POST(request) {
  const result = await db.query(...);
}

// ✅ AFTER (works)
export async function POST(request) {
  const { default: db } = await import('../../../../lib/db');
  const result = await db.query(...);
}
```

**Files Changed**: ALL route files in `app/api/`

**Deployments**: 7+ attempts with different fixes before this worked

---

### Issue 2: bcrypt Native Binary Error ❌ → ✅

**Symptom**:
```
Error: No native build was found for platform=linux arch=x64 runtime=node abi=127 uv=1 libc=glibc node=22.18.0
loaded from: /var/task/node_modules/bcrypt
```

**Root Cause**: `bcrypt` requires native C++ bindings compiled for specific platform. Vercel uses Node.js 22 on Linux, but our local build was for Windows.

**Solution**: Switched to `bcryptjs` (pure JavaScript, no native dependencies)
```bash
npm uninstall bcrypt
npm install bcryptjs
```

**Files Changed**:
- `package.json`
- `app/api/auth/login/route.js`
- `app/api/auth/signup/route.js`

**Performance Impact**: bcryptjs is ~30% slower but acceptable for auth operations

---

### Issue 3: Cookie Module Serialize Error ❌ → ✅

**Symptom**:
```
TypeError: Cannot read properties of undefined (reading 'serialize')
at createAuthCookie (/var/task/.next/server/app/api/auth/login/route.js)
```

**Root Cause**: `cookie` module's default export not compatible with dynamic imports

**Solution**: Use namespace import
```javascript
// ❌ BEFORE
import cookie from 'cookie';

// ✅ AFTER
import * as cookie from 'cookie';
```

**Files Changed**: `lib/auth.js`

---

### Issue 4: AWS S3 Invalid Bucket Name (Trailing Space) ❌ → ✅

**Symptom**:
```xml
<Code>InvalidBucketName</Code>
<BucketName>nium-test </BucketName>  <!-- note the space -->
```

**Root Cause**: PowerShell's `echo` command adds trailing whitespace
```powershell
echo "nium-test" | vercel env add AWS_S3_BUCKET_NAME production
# Actually sets: "nium-test " (with space)
```

**Solution**: Add `.trim()` to all environment variable usage
```javascript
const params = {
  Bucket: (process.env.AWS_S3_BUCKET_NAME || 'nium-test').trim(),
  accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim(),
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim(),
};
```

**Files Changed**: `lib/s3.js`

---

### Issue 5: AWS Signature Mismatch ❌ → ✅

**Symptom**: URL contained `%0D%0A` (CRLF characters) in credentials
```
X-Amz-Credential=AKIAXKOZZKIKU4C77PC3%0D%0A%2F20251102...
```

**Root Cause**: Environment variable stored with line breaks from clipboard paste

**Solution**: 
1. Remove variable: `vercel env rm AWS_SECRET_ACCESS_KEY production`
2. Add interactively: `vercel env add AWS_SECRET_ACCESS_KEY production`
3. Paste value when prompted (no echo/pipe)
4. Add `.trim()` as safety measure

---

### Issue 6: CORS Error on S3 Upload/Download ❌ → ✅

**Symptom**:
```
Access to XMLHttpRequest at 'https://nium-test.s3.eu-north-1.amazonaws.com/...' 
from origin 'https://resume-xxx.vercel.app' has been blocked by CORS policy: 
No 'Access-Control-Allow-Origin' header is present
```

**Root Cause**: S3 bucket not configured for cross-origin requests from browser

**Solution**: Add CORS configuration in AWS S3 Console
```json
[{
  "AllowedHeaders": ["*"],
  "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
  "AllowedOrigins": ["*"],
  "ExposeHeaders": ["ETag"]
}]
```

**Why needed**: Presigned URLs are accessed directly from browser, not through backend

---

### Issue 7: Mixed CommonJS and ES6 Modules ❌ → ✅

**Symptom**: Build errors, inconsistent module behavior

**Root Cause**: Some files using `require()` with `export`, mixing module systems

**Solution**: Standardized all to ES6 modules
```javascript
// ❌ BEFORE (lib/auth.js)
const jwt = require('jsonwebtoken');
const cookie = require('cookie');
export function generateToken(...) {}

// ✅ AFTER
import jwt from 'jsonwebtoken';
import * as cookie from 'cookie';
export function generateToken(...) {}
```

**Files Changed**: `lib/auth.js`, `lib/db.js`, `lib/s3.js`

---

### Issue 8: PostgreSQL Module Import ❌ → ✅

**Symptom**: Database queries failing with `Pool is not defined`

**Root Cause**: Named import `import { Pool } from 'pg'` not working in serverless

**Solution**: Default import with destructuring
```javascript
// ❌ BEFORE
import { Pool } from 'pg';

// ✅ AFTER
import pg from 'pg';
const { Pool } = pg;
```

**Files Changed**: `lib/db.js`

---

## 🔐 Environment Variables

| Variable | Purpose | Example Value | Where Used |
|----------|---------|---------------|------------|
| `DATABASE_URL` | PostgreSQL connection | `postgresql://user:pass@host:5432/db` | `lib/db.js` |
| `JWT_SECRET` | JWT signing key | `super-secret-change-in-prod` | `lib/auth.js` |
| `AWS_ACCESS_KEY_ID` | AWS credentials | `AKIAIOSFODNN7EXAMPLE` | `lib/s3.js` |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials | `wJalrXUtnFEMI/K7MDENG/...` | `lib/s3.js` |
| `AWS_S3_BUCKET_NAME` | S3 bucket | `nium-test` | `lib/s3.js` |
| `AWS_REGION` | AWS region | `eu-north-1` | `lib/s3.js` |

**Setting Variables** (Interactive - Recommended):
```bash
vercel env add VARIABLE_NAME production
# Paste value when prompted
```

**Viewing Variables**:
```bash
vercel env ls
```

---

## 📡 API Endpoints Documentation

### Authentication Endpoints

#### POST `/api/auth/signup`
Register new user
```javascript
// Request
{ 
  email: "user@example.com",
  password: "secure123",
  firstName: "John",
  lastName: "Doe" // optional
}

// Response (201)
{
  message: "User created successfully",
  user: {
    id: 1,
    email: "user@example.com",
    firstName: "John",
    lastName: "Doe",
    role: "user"
  }
}
// Sets cookie: token=<JWT>; HttpOnly; Secure; SameSite=Lax
```

#### POST `/api/auth/login`
Login user
```javascript
// Request
{ 
  email: "admin@resume.com",
  password: "admin123"
}

// Response (200)
{
  message: "Login successful",
  user: {
    id: 1,
    email: "admin@resume.com",
    firstName: "Admin",
    lastName: "User",
    role: "admin"
  }
}
```

#### GET `/api/auth/me`
Get current user (requires JWT cookie)
```javascript
// Response (200)
{
  id: 1,
  email: "user@example.com",
  firstName: "John",
  role: "user"
}

// Response (401) - No token
{ error: "Not authenticated" }
```

#### POST `/api/auth/logout`
Logout user
```javascript
// Response (200)
{ message: "Logged out successfully" }
// Clears cookie: token=; MaxAge=0
```

---

### Resume Management Endpoints

#### GET `/api/myResumes`
Get current user's resumes (requires JWT)
```javascript
// Response (200)
[
  {
    id: 5,
    user_id: 1,
    name: "John Doe",
    email: "john@example.com",
    skills: "JavaScript, React, Node.js",
    experience: "5 years at ABC Corp",
    education: "BS Computer Science",
    s3_key: "1-1762044888522-437019916.pdf",
    original_filename: "John_Doe_Resume.pdf",
    created_at: "2025-11-02T06:28:08.522Z"
  }
]
```

#### GET `/api/allResumes`
Get all resumes (admin only)
```javascript
// Response (200)
[
  {
    id: 5,
    user_id: 1,
    name: "John Doe",
    email: "john@example.com",
    // ... resume fields ...
    user: {
      email: "user@example.com",
      first_name: "John",
      last_name: "Doe"
    }
  }
]

// Response (403) - Not admin
{ error: "Admin access required" }
```

#### POST `/api/uploadResumeDetails`
Save resume metadata (requires JWT)
```javascript
// Request
{
  name: "John Doe",
  email: "john@example.com",
  skills: "JavaScript, React, Node.js",
  experience: "5 years...",
  education: "BS CS",
  s3Key: "1-1762044888522-437019916.pdf",
  originalFilename: "resume.pdf"
}

// Response (201)
{
  message: "Resume saved successfully",
  resume: { id: 5, ...fields }
}
```

#### GET `/api/downloadResume/[id]`
Get presigned S3 download URL
```javascript
// Response (200)
{
  downloadUrl: "https://nium-test.s3.eu-north-1.amazonaws.com/...?X-Amz-..."
}
// URL expires in 5 minutes
```

#### DELETE `/api/resumes/[id]`
Delete resume (owner or admin only)
```javascript
// Response (200)
{ message: "Resume deleted successfully" }

// Response (403)
{ error: "Unauthorized to delete this resume" }
```

#### POST `/api/parseResume`
Extract text from PDF resume
```javascript
// Request
{ s3Key: "1-1762044888522-437019916.pdf" }

// Response (200)
{
  message: "Resume parsed successfully",
  text: "John Doe\nSoftware Engineer\n..."
}
```

---

### S3 Endpoints

#### POST `/api/s3/presign`
Get presigned S3 upload URL (requires JWT)
```javascript
// Request
{
  filename: "resume.pdf",
  contentType: "application/pdf"
}

// Response (200)
{
  uploadUrl: "https://nium-test.s3...?X-Amz-...",
  key: "1-1762044888522-437019916.pdf"
}
// URL expires in 5 minutes
```

---

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,  -- bcryptjs hash
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user',  -- 'user' or 'admin'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

### Resumes Table
```sql
CREATE TABLE resumes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    skills TEXT,
    experience TEXT,
    education TEXT,
    s3_key VARCHAR(500) NOT NULL,  -- S3 file location
    original_filename VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_resumes_user_id ON resumes(user_id);
CREATE INDEX idx_resumes_email ON resumes(email);
CREATE INDEX idx_resumes_s3_key ON resumes(s3_key);
```

---

## 📊 Performance Metrics

| Operation | Time | Notes |
|-----------|------|-------|
| Cold start (auth) | ~2-3s | First request after idle |
| Warm start (auth) | ~200-500ms | Subsequent requests |
| S3 presigned URL | ~100-200ms | Fast, no file transfer |
| S3 upload (direct) | Depends on file size | Client → S3, not through serverless |
| Database query | ~50-150ms | With connection pooling |
| PDF parsing (client) | ~1-3s | Depends on PDF size |

---

## 🔒 Security Implementation

### 1. Password Security
- **Hashing**: bcryptjs with 10 salt rounds
- **Storage**: Never stored in plain text
- **Comparison**: Constant-time comparison to prevent timing attacks

### 2. JWT Authentication
- **Storage**: HTTP-only cookie (prevents XSS)
- **Expiry**: 24 hours
- **Secure flag**: Enabled in production
- **SameSite**: Lax (CSRF protection)

### 3. API Protection
- **Authentication**: JWT verification on protected routes
- **Authorization**: Role-based access control (admin vs user)
- **SQL Injection**: Parameterized queries (`$1`, `$2`)
- **Rate Limiting**: Should be implemented (future enhancement)

### 4. S3 Security
- **Presigned URLs**: Temporary (5-minute expiry)
- **CORS**: Configured to allow only necessary origins
- **Bucket Policy**: Private by default, access via presigned URLs only

---

## 🎓 Lessons Learned

### Technical Lessons

1. **Serverless != Traditional Server**
   - Native binaries don't work (bcrypt → bcryptjs)
   - Connection pooling needs singleton pattern
   - Module imports can fail (use dynamic imports)
   - Cold starts are real (~2-3s first request)

2. **Environment Variables are Tricky**
   - PowerShell adds whitespace (always `.trim()`)
   - Special characters need careful handling
   - Interactive CLI is safer than piping

3. **CORS is Complex**
   - Backend CORS ≠ S3 CORS
   - Presigned URLs bypass backend CORS
   - S3 bucket needs explicit CORS config

4. **Debugging Serverless is Hard**
   - Console.logs are essential
   - Vercel logs have delay (~30s)
   - Local development doesn't catch all issues

### Architectural Lessons

1. **Presigned URLs are MVP**
   - Avoid file uploads through serverless functions
   - 4.5MB payload limit on Vercel
   - Better performance and cost

2. **Dynamic Imports for Large Dependencies**
   - Reduces cold start time
   - Works around import issues
   - Slight performance cost worth it

3. **Client-side Processing**
   - PDF parsing on client = less serverless time
   - Trade CPU for function execution cost

---

## 📝 Future Improvements

### Priority 1 (Security & Reliability)
- [ ] Add rate limiting on auth endpoints
- [ ] Implement CSRF tokens
- [ ] Add email verification
- [ ] Password reset flow
- [ ] Audit logging

### Priority 2 (Features)
- [ ] Resume search by skills/experience
- [ ] Support DOCX format
- [ ] Bulk resume upload
- [ ] Resume templates
- [ ] Export resumes to different formats

### Priority 3 (Performance)
- [ ] Implement caching (Vercel KV/Redis)
- [ ] Optimize database queries (indexes)
- [ ] CDN for static assets
- [ ] Image optimization for profile photos

### Priority 4 (UX)
- [ ] Mobile-responsive improvements
- [ ] Dark mode
- [ ] Drag-and-drop file upload
- [ ] Progress indicators
- [ ] Toast notifications

---

## 👥 Default Credentials

### Admin Account
- **Email**: admin@resume.com
- **Password**: admin123
- **Role**: admin
- **Access**: All resumes, all users

### Test Regular User
Create via signup form at `/signup`

---

## 🔧 Troubleshooting Guide

### Deployment Issues

**Build fails**:
```bash
# Check Next.js version compatibility
npm list next

# Clear cache and reinstall
rm -rf .next node_modules package-lock.json
npm install
vercel --prod
```

**Environment variables not loading**:
```bash
# List all variables
vercel env ls

# Pull to local for testing
vercel env pull .env.local

# Re-add if corrupted
vercel env rm VARIABLE_NAME production
vercel env add VARIABLE_NAME production
```

### Runtime Issues

**405 Method Not Allowed**:
- Check: Are imports dynamic?
- Check: Does route export `export async function POST`?
- Check: Vercel logs for actual error

**Database connection errors**:
- Check: DATABASE_URL in Vercel env
- Check: Supabase connection pooler URL (not direct)
- Check: SSL enabled in db.js

**S3 upload fails**:
- Check: AWS credentials in Vercel env
- Check: Bucket CORS configuration
- Check: Presigned URL expiry (5 min)

**JWT authentication fails**:
- Check: JWT_SECRET set in Vercel
- Check: Cookie secure flag matches env (http/https)
- Check: Token not expired (24h)

### Debugging Commands

```bash
# View deployment logs
vercel logs [deployment-url]

# View function logs (specific route)
vercel logs --since 10m | grep "api/auth/login"

# Test API endpoint
curl -X POST https://your-app.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@resume.com","password":"admin123"}'

# Check environment
vercel env ls

# Redeploy without cache
vercel --prod --force
```

---

## 📞 Contact & Support

**For Deployment Issues**:
1. Check Vercel dashboard: https://vercel.com/dashboard
2. View logs: `vercel logs [deployment-url]`
3. Check browser console for client errors
4. Verify environment variables: `vercel env ls`

**For Database Issues**:
1. Supabase dashboard: https://supabase.com/dashboard
2. Check connection string format
3. Verify SSL configuration

**For S3 Issues**:
1. AWS S3 Console: https://s3.console.aws.amazon.com
2. Check bucket permissions
3. Verify CORS configuration

---

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel Serverless Functions](https://vercel.com/docs/functions/serverless-functions)
- [Supabase PostgreSQL](https://supabase.com/docs/guides/database)
- [AWS S3 Presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/PresignedUrlUploadObject.html)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)

---

**Documentation Version**: 1.0  
**Last Updated**: November 2, 2025  
**Node Version**: 22.18.0  
**Next.js Version**: 14.2.33  
**Deployment Platform**: Vercel  
**Total Deployments**: 15+  
**Final Working Deployment**: https://resume-1a626z1c3-siddhikseth27-9052s-projects.vercel.app
