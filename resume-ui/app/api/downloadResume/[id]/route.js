// GET /api/downloadResume/[id] - Generate signed download URL for a resume
import { NextResponse } from 'next/server';
import { authenticate, isAdmin } from '../../../../lib/auth';
import { getPresignedDownloadUrl } from '../../../../lib/s3';
import db from '../../../../lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request, { params }) {
  const userData = authenticate(request);
  
  if (!userData) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  try {
    const id = parseInt(params.id);
    if (isNaN(id) || id <= 0) {
      return NextResponse.json(
        { error: 'Invalid ID' },
        { status: 400 }
      );
    }

    // Get the resume and check authorization
    let query = `SELECT file_url, first_name, last_name, user_id FROM resumes WHERE id = $1`;
    let queryParams = [id];

    const result = await db.query(query, queryParams);
    
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    const resume = result.rows[0];
    
    // Check authorization (user owns it or is admin)
    if (resume.user_id !== userData.userId && !isAdmin(userData)) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    if (!resume.file_url) {
      return NextResponse.json(
        { error: 'No file associated with this resume' },
        { status: 404 }
      );
    }

    // The file_url is the S3 key (not a full URL)
    const key = resume.file_url;

    // Generate a signed URL
    const filename = `${resume.first_name}_${resume.last_name}_resume.pdf`;
    const signedUrl = getPresignedDownloadUrl(key, filename);

    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error('Error generating signed URL:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
