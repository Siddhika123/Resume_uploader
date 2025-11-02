// POST /api/s3/presign - Generate presigned URL for direct browser upload to S3
import { NextResponse } from 'next/server';
import { authenticate } from '../../../../lib/auth';
import { generateS3Key, getPresignedUploadUrl } from '../../../../lib/s3';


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
    const { filename, contentType } = await request.json();
    
    if (!filename || !contentType) {
      return NextResponse.json(
        { error: 'Filename and contentType are required' },
        { status: 400 }
      );
    }
    
    // Validate content type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    if (!allowedTypes.includes(contentType)) {
      return NextResponse.json(
        { error: 'Only PDF, DOC, or DOCX files are allowed' },
        { status: 400 }
      );
    }
    
    // Generate unique S3 key
    const key = generateS3Key(userData.userId, filename);
    
    // Generate presigned URL
    const uploadUrl = getPresignedUploadUrl(key, contentType);
    
    return NextResponse.json({
      uploadUrl,
      key,
      fileUrl: `https://${process.env.AWS_S3_BUCKET_NAME || 'nium-test'}.s3.${process.env.AWS_REGION || 'eu-north-1'}.amazonaws.com/${key}`
    });
  } catch (error) {
    console.error('Presign error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
