# Resume Manager UI

A modern resume management application built with React and Vite, featuring AWS S3 integration for file uploads.

## Features

- User authentication
- Resume upload to AWS S3
- Resume management
- Dark mode support
- Responsive design

## AWS S3 Setup

This application uses AWS S3 for file storage. To configure it:

1. Create an AWS S3 bucket (you've already done this: `nium-test`)
2. Configure CORS on your S3 bucket to allow uploads from your application domain
3. Create an IAM user with permissions to access this bucket
4. Copy `.env.example` to `.env.local` and add your AWS credentials:

```
VITE_AWS_ACCESS_KEY_ID=your-access-key-id
VITE_AWS_SECRET_ACCESS_KEY=your-secret-access-key
VITE_S3_BUCKET_NAME=nium-test
VITE_S3_REGION=eu-north-1
```

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
