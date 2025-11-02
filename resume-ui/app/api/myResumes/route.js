// GET /api/myResumes - Get resumes for current user
import { NextResponse } from 'next/server';
import { authenticate } from '../../../lib/auth';
import db from '../../../lib/db';


export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request) {
  const userData = authenticate(request);
  
  if (!userData) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  
  try {
    const result = await db.query(
      `SELECT id, first_name, last_name, current_title, current_description, current_company, education, file_url
       FROM resumes WHERE user_id = $1 ORDER BY created_at DESC`,
      [userData.userId]
    );
    
    const resumes = result.rows.map(r => ({
      id: r.id,
      name: `${r.first_name} ${r.last_name}`,
      currentJobTitle: r.current_title,
      currentJobDescription: r.current_description,
      currentJobCompany: r.current_company,
      education: r.education,
      fileUrl: r.file_url
    }));
    
    return NextResponse.json(resumes);
  } catch (error) {
    console.error('Error fetching resumes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
