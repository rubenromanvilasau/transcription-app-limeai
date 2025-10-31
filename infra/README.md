# Medical Transcription - AWS Infrastructure

This directory contains the AWS CDK infrastructure code for the Medical Transcription application.

## 📦 What's Included

- **S3 Bucket**: Secure storage for audio files with:
  - Server-side encryption
  - Lifecycle policies (transition to IA after 90 days, delete after 1 year)
  - CORS configuration for web uploads
  - Block public access enabled
  
- **IAM User**: Dedicated user for backend application with:
  - Read/Write permissions to the S3 bucket
  - Access keys for programmatic access

## 🚀 Prerequisites

1. **AWS CLI** installed and configured
   ```bash
   aws --version
   aws configure
   ```

2. **Node.js** (v18 or higher)
   ```bash
   node --version
   ```

3. **AWS Account** with appropriate permissions to:
   - Create S3 buckets
   - Create IAM users and policies
   - Deploy CloudFormation stacks

## 📥 Installation

```bash
cd infra
npm install
```

## 🔧 Deployment

### Option 1: Using the automated script (Recommended)

**Linux/Mac:**
```bash
chmod +x deploy.sh
./deploy.sh
```

**Windows (PowerShell):**
```powershell
.\deploy.ps1
```

### Option 2: Manual deployment

```bash
# 1. Bootstrap CDK (only needed once per account/region)
npx cdk bootstrap

# 2. Synthesize CloudFormation template
npm run synth

# 3. Review changes
npm run diff

# 4. Deploy
npm run deploy
```

## 📋 Outputs

After deployment, you'll receive the following outputs:

- `BucketName`: Name of the S3 bucket
- `BucketArn`: ARN of the S3 bucket
- `Region`: AWS region where resources are deployed
- `AccessKeyId`: Access key ID for the backend user
- `SecretAccessKey`: Secret access key (⚠️ **SENSITIVE**)

## 🔐 Configuration

Update your `backend/.env` file with the deployment outputs:

```env
STORAGE_TYPE=s3
AWS_REGION=us-east-1
AWS_S3_BUCKET=medical-transcription-audio-123456789012
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
```

⚠️ **IMPORTANT**: Never commit the `.env` file to version control!

## 🗑️ Cleanup

To destroy all resources:

```bash
npm run destroy
```

**Note**: The S3 bucket has a `RETAIN` removal policy, so it won't be deleted automatically. You'll need to delete it manually from the AWS Console if needed.

## 📁 Project Structure

```
infra/
├── bin/
│   └── medical-transcription-cdk.ts      # CDK app entry point
├── lib/
│   ├── constructs/
│   │   ├── storage-bucket.ts             # S3 bucket construct
│   │   ├── backend-user.ts               # IAM user construct
│   │   ├── stack-outputs.ts              # CloudFormation outputs
│   │   └── index.ts                      # Barrel file
│   └── medical-transcription-stack.ts    # Main stack (orchestration)
├── cdk.json                              # CDK configuration
├── tsconfig.json                         # TypeScript configuration
├── package.json                          # Dependencies
├── deploy.sh                             # Deployment script (Linux/Mac)
├── deploy.ps1                            # Deployment script (Windows)
└── README.md                             # This file
```

### 🧩 Constructs

- **StorageBucket**: Manages S3 bucket with lifecycle policies and CORS
- **BackendUser**: Creates IAM user with appropriate permissions
- **StackOutputs**: Defines CloudFormation outputs for easy access

## 🔒 Security Best Practices

1. **Access Keys**: Store them securely (use AWS Secrets Manager in production)
2. **Bucket Policy**: Restrict CORS origins to your domain in production
3. **Encryption**: Server-side encryption is enabled by default
4. **Public Access**: All public access is blocked
5. **IAM**: Use least privilege principle for permissions

## 💰 Cost Estimation

Estimated monthly costs (us-east-1):
- S3 Storage: ~$0.023/GB
- S3 Requests: ~$0.0004/1000 PUT requests
- Data Transfer: First 100GB/month free

For 1000 audio files (~10GB): **~$0.25/month**

## 🆘 Troubleshooting

### CDK Bootstrap Error
```bash
npx cdk bootstrap aws://ACCOUNT-ID/REGION
```

### Permission Denied
Ensure your AWS user has the following permissions:
- `s3:*`
- `iam:*`
- `cloudformation:*`

### Stack Already Exists
```bash
npm run destroy
npm run deploy
```

## 📚 Resources

- [AWS CDK Documentation](https://docs.aws.amazon.com/cdk/)
- [AWS S3 Documentation](https://docs.aws.amazon.com/s3/)
- [AWS IAM Best Practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)

