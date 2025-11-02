// DELETE /api/resumes/[id] - Delete a resume
import { NextResponse } from 'next/server';
import { authenticate, isAdmin } from '../../../../lib/auth';
import { deleteFromS3 } from '../../../../lib/s3';
import db from '../../../../lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function DELETE(request, { params }) {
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

    // Get the resume to check authorization and get file URL
    let query = `SELECT id, user_id, file_url FROM resumes WHERE id = $1`;
    let queryParams = [id];

    const result = await db.query(query, queryParams);
    
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Resume not found' },
        { status: 404 }
      );
    }

    const resume = result.rows[0];
    
    // Check authorization
    if (resume.user_id !== userData.userId && !isAdmin(userData)) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    // Delete from database
    await db.query('DELETE FROM resumes WHERE id = $1', [id]);

    // Delete from S3
    if (resume.file_url) {
      try {
        // file_url is the S3 key, not a full URL
        await deleteFromS3(resume.file_url);
      } catch (s3Error) {
        console.error('Error deleting file from S3:', s3Error);
        // Continue even if S3 deletion fails
      }
    }

    return NextResponse.json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Error deleting resume:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
