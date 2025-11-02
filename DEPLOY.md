# Vercel Deployment Guide

This project has been converted to a full-stack Next.js application that can be deployed entirely on Vercel. The Express backend has been migrated to Next.js API Routes (serverless functions).

## Architecture

- **Frontend**: Next.js 14 App Router
- **Backend**: Next.js API Routes (serverless)
- **Database**: PostgreSQL (use managed service like Supabase, Neon, or Railway)
- **File Storage**: AWS S3 with presigned URLs (direct browser-to-S3 uploads)

## Prerequisites

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **Managed PostgreSQL Database**: Choose one:
   - [Supabase](https://supabase.com) (recommended - free tier, excellent connection pooling)
   - [Neon](https://neon.tech) (serverless Postgres)
   - [Railway](https://railway.app) (simple setup)
3. **AWS S3 Bucket**: Already configured (`nium-test` in `eu-north-1`)
4. **Git Repository**: Push your code to GitHub, GitLab, or Bitbucket

## Step-by-Step Deployment

### 1. Set Up Database

#### Option A: Supabase (Recommended)
1. Go to [supabase.com](https://supabase.com) and create a project
2. Get the connection string from Settings → Database → Connection string (URI)
3. Apply the schema:
   ```bash
   psql "your-connection-string" -f ../resume-api/schema.sql
   ```

#### Option B: Neon
1. Go to [neon.tech](https://neon.tech) and create a project
2. Get the connection string (includes connection pooling)
3. Apply schema as above

#### Option C: Railway
1. Go to [railway.app](https://railway.app) and add a PostgreSQL plugin
2. Get the DATABASE_URL from the plugin
3. Apply schema as above

### 2. Create Admin User

After applying the schema, create an admin user by running this query in your database:

```sql
INSERT INTO users (email, password, first_name, last_name, role)
VALUES (
  'admin@resume.com',
  '$2b$10$YourHashedPasswordHere',  -- Use bcrypt to hash 'admin123'
  'Admin',
  'User',
  'admin'
);
```

Or use this Node.js script locally with your DATABASE_URL:

```bash
cd resume-api
DATABASE_URL="your-connection-string" node create-admin.js
```

### 3. Deploy to Vercel

#### Via Vercel Dashboard (Easiest)

1. **Import Project**:
   - Go to [vercel.com/new](https://vercel.com/new)
   - Import your Git repository
   - Select the `resume-ui` folder as the root directory

2. **Configure Build Settings**:
   - Framework Preset: **Next.js** (auto-detected)
   - Build Command: `npm run build`
   - Output Directory: `.next` (default)
   - Install Command: `npm install`

3. **Set Environment Variables**:
   
   Click "Environment Variables" and add these (copy from your `.env.local`):

   ```
   # Database
   DATABASE_URL=postgresql://user:password@host:5432/dbname
   
   # Authentication
   JWT_SECRET=super-secret-jwt-token-key-change-this-in-production
   
   # AWS S3 (Server-side only)
   AWS_ACCESS_KEY_ID=AKIAXKOZZKIKU4C77PC3
   AWS_SECRET_ACCESS_KEY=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
   AWS_S3_BUCKET_NAME=nium-test
   AWS_REGION=eu-north-1
   
   # Node Environment
   NODE_ENV=production
   ```

   **Important**: These are **server-side** environment variables. They are NOT exposed to the browser. Do NOT use `NEXT_PUBLIC_` prefix for secrets.

4. **Deploy**:
   - Click "Deploy"
   - Wait for build to complete
   - Your app will be live at `https://your-project.vercel.app`

#### Via Vercel CLI (Alternative)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy from resume-ui directory
cd resume-ui
vercel

# Follow prompts to link project
# Set environment variables via dashboard or:
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel env add AWS_ACCESS_KEY_ID production
vercel env add AWS_SECRET_ACCESS_KEY production
vercel env add AWS_S3_BUCKET_NAME production
vercel env add AWS_REGION production
vercel env add NODE_ENV production

# Deploy to production
vercel --prod
```

### 4. Configure AWS S3 CORS

Ensure your S3 bucket allows uploads from your Vercel domain:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["PUT", "POST", "GET"],
    "AllowedOrigins": [
      "https://your-project.vercel.app",
      "https://*.vercel.app"
    ],
    "ExposeHeaders": ["ETag"]
  }
]
```

Apply this in AWS S3 Console → Your Bucket → Permissions → CORS configuration.

### 5. Test Your Deployment

1. **Visit your deployed app**: `https://your-project.vercel.app`
2. **Test signup/login**: Create a new user account
3. **Login as admin**: Use `admin@resume.com` / `admin123`
4. **Upload a resume**: Test PDF parsing and S3 upload
5. **Test admin dashboard**: View all resumes as admin

## How It Works

### Direct S3 Upload Flow

1. User selects a PDF file
2. Frontend requests a **presigned upload URL** from `/api/s3/presign`
3. API route generates a unique S3 key and returns presigned URL (valid 5 minutes)
4. Frontend **uploads file directly to S3** using the presigned URL (no server processing)
5. Frontend sends resume metadata + S3 file URL to `/api/uploadResumeDetails`
6. API saves record to database

This approach:
- ✅ Reduces serverless function execution time
- ✅ Avoids large request body limits
- ✅ Scales better (browser handles upload)
- ✅ Works within Vercel's free tier limits

### Serverless Database Connection

The `lib/db.js` utility uses a singleton pattern to reuse PostgreSQL connections across serverless function invocations, with settings optimized for serverless:

```javascript
max: 1,  // One connection per function instance
idleTimeoutMillis: 30000,
connectionTimeoutMillis: 10000
```

For production, consider:
- **Supabase Pooler** (built-in connection pooling)
- **Neon** (serverless Postgres with automatic connection management)
- **PgBouncer** (external connection pooler)

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `JWT_SECRET` | ✅ | Secret key for JWT tokens (change default!) |
| `AWS_ACCESS_KEY_ID` | ✅ | AWS access key for S3 |
| `AWS_SECRET_ACCESS_KEY` | ✅ | AWS secret key for S3 |
| `AWS_S3_BUCKET_NAME` | ✅ | S3 bucket name (`nium-test`) |
| `AWS_REGION` | ✅ | AWS region (`eu-north-1`) |
| `NODE_ENV` | ✅ | Set to `production` |

## Security Checklist

- [ ] Changed default `JWT_SECRET` to a strong random value
- [ ] Database connection uses SSL (`?sslmode=require` in connection string)
- [ ] AWS credentials are server-side only (never `NEXT_PUBLIC_`)
- [ ] S3 bucket has proper CORS configuration
- [ ] S3 files are private (presigned URLs for access)
- [ ] Admin password changed from default
- [ ] Environment variables are set in Vercel dashboard (not committed to git)

## Troubleshooting

### Build Fails

**Error**: `Cannot find module 'pg'`
- **Fix**: Make sure you ran `npm install` in `resume-ui` folder

**Error**: `Error parsing PDF`
- **Fix**: `pdf-parse` dependency issue - verify it's in `package.json`

### Runtime Errors

**Error**: `Connection terminated unexpectedly`
- **Cause**: Database connection pool exhausted
- **Fix**: Use a managed database with connection pooling (Supabase, Neon)

**Error**: `403 Forbidden` when uploading to S3
- **Cause**: S3 CORS not configured or incorrect AWS credentials
- **Fix**: Check CORS config and verify `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`

**Error**: `401 Unauthorized` on API requests
- **Cause**: Cookie not being sent or JWT expired
- **Fix**: Check that cookies are enabled, try logging in again

### Cold Starts

Serverless functions may experience "cold starts" (1-3 second delay on first request). This is normal. To reduce:
- Use a managed database with connection pooling
- Keep functions small and focused
- Consider Vercel Pro for faster edge runtime

## Cost Estimate

### Free Tier
- **Vercel**: 100GB bandwidth, 100 serverless function hours/month (generous free tier)
- **Supabase**: 500MB database, 1GB file storage (free tier)
- **AWS S3**: 5GB storage, 20,000 GET requests/month (free tier first year)

### Paid (if exceeded)
- **Vercel Pro**: $20/month (1TB bandwidth, unlimited functions)
- **Supabase Pro**: $25/month (8GB database)
- **AWS S3**: ~$0.023/GB/month storage, $0.005/1000 GET requests

For this app (small user base), free tier should be sufficient.

## Next Steps

- [ ] Add rate limiting to API routes
- [ ] Implement email verification for signup
- [ ] Add forgot password flow
- [ ] Set up monitoring (Vercel Analytics, Sentry)
- [ ] Configure custom domain
- [ ] Add more detailed admin analytics
- [ ] Implement resume versioning
- [ ] Add batch operations for admin

## Support

For issues or questions:
1. Check Vercel deployment logs
2. Check browser console for errors
3. Review database logs
4. Verify environment variables are set correctly

---

**Deployed!** Your resume management app is now live on Vercel with serverless backend, managed database, and direct S3 uploads. 🚀
