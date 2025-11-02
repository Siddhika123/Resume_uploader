// GET /api/allResumes - Get all resumes (admin only)
import { NextResponse } from 'next/server';
import { authenticate, isAdmin } from '../../../lib/auth';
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
  
  if (!isAdmin(userData)) {
    return NextResponse.json(
      { error: 'Admin privileges required' },
      { status: 403 }
    );
  }
  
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
    
    return NextResponse.json(resumes);
  } catch (error) {
    console.error('Error fetching all resumes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
