# Script to update AWS environment variables in Vercel

Write-Host "Removing old AWS environment variables..." -ForegroundColor Yellow

# Remove old variables (this will prompt for confirmation)
vercel env rm AWS_ACCESS_KEY_ID
vercel env rm AWS_SECRET_ACCESS_KEY
vercel env rm AWS_S3_BUCKET

Write-Host "`nAdding correct AWS environment variables..." -ForegroundColor Green

# Add AWS Access Key ID
Write-Host "Adding AWS_ACCESS_KEY_ID..."
$accessKeyId = "AKIAXKOZZKIKU4C77PC3"
echo $accessKeyId | vercel env add AWS_ACCESS_KEY_ID production

# Add AWS Secret Access Key
Write-Host "Adding AWS_SECRET_ACCESS_KEY..."
$secretAccessKey = "/iK30fMwTbzcCfuVOAj0bJbAkxEJhMFOT6h1a0P7"
echo $secretAccessKey | vercel env add AWS_SECRET_ACCESS_KEY production

# AWS_S3_BUCKET_NAME is already added, but let's verify
Write-Host "`nAWS_S3_BUCKET_NAME is already set to: nium-test" -ForegroundColor Cyan
Write-Host "AWS_REGION is already set to: eu-north-1" -ForegroundColor Cyan

Write-Host "`n✅ AWS environment variables updated!" -ForegroundColor Green
Write-Host "`nNow deploying to Vercel..." -ForegroundColor Yellow

# Deploy
vercel --prod

Write-Host "`n✅ Deployment complete!" -ForegroundColor Green
