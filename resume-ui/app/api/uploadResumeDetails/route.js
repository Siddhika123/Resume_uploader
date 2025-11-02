// POST /api/uploadResumeDetails - Save resume details to database (after S3 upload)
import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';
import db from '../../../lib/db';

function splitName(full) {
  if (!full || typeof full !== 'string') return null;
  const cleaned = full.trim().replace(/\s+/g, ' ');
  const parts = cleaned.split(' ');
  if (parts.length < 2) return null;
  const last = parts.pop();
  const first = parts.join(' ');
  if (!first || !last) return null;
  return { first, last };
}


export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request) {
  const userData = authenticate(request);
  
  if (!userData) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  try {
    const { name, currentJobTitle, currentJobDescription, currentJobCompany, education, fileUrl } = await request.json();
    const parsed = splitName(name);
    
    if (!parsed || !currentJobTitle || !currentJobDescription || !currentJobCompany) {
      return NextResponse.json(
        { error: 'Bad request: missing or invalid fields' },
        { status: 400 }
      );
    }

    // Insert resume with user association
    const result = await db.query(
      `INSERT INTO resumes (user_id, first_name, last_name, current_title, current_description, current_company, education, file_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [userData.userId, parsed.first, parsed.last, currentJobTitle, currentJobDescription, currentJobCompany, education || '', fileUrl]
    );
    
    return NextResponse.json({ 
      id: result.rows[0].id,
      fileUrl: fileUrl,
      message: 'Profile saved successfully'
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
