// AWS S3 helpers for serverless functions
const AWS = require('aws-sdk');

// Configure AWS
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID?.trim(),
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY?.trim(),
  region: (process.env.AWS_REGION || 'eu-north-1').trim()
});

const s3 = new AWS.S3();

/**
 * Generate presigned URL for uploading a file to S3
 */
export function getPresignedUploadUrl(key, contentType) {
  const params = {
    Bucket: (process.env.AWS_S3_BUCKET_NAME || 'nium-test').trim(),
    Key: key,
    ContentType: contentType,
    Expires: 300, // 5 minutes
  };

  return s3.getSignedUrl('putObject', params);
}

/**
 * Generate presigned URL for downloading a file from S3
 */
export function getPresignedDownloadUrl(key, filename) {
  const params = {
    Bucket: (process.env.AWS_S3_BUCKET_NAME || 'nium-test').trim(),
    Key: key,
    Expires: 300, // 5 minutes
    ResponseContentDisposition: `attachment; filename="${filename}"`,
  };

  return s3.getSignedUrl('getObject', params);
}

/**
 * Delete a file from S3
 */
export async function deleteFromS3(key) {
  const params = {
    Bucket: (process.env.AWS_S3_BUCKET_NAME || 'nium-test').trim(),
    Key: key,
  };

  return s3.deleteObject(params).promise();
}

/**
 * Generate a unique S3 key for a resume file
 */
export function generateS3Key(userId, originalFilename) {
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
  const extension = originalFilename.split('.').pop();
  return `${userId}-${uniqueSuffix}.${extension}`;
}
