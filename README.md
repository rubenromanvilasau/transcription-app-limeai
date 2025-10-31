# Medical Transcription App

Full-stack  transcription application with AWS Transcribe-powered audio transcription

## Quick Start (5 minutes)

### Prerequisites
- Docker Desktop installed and running
- AWS Account with IAM credentials
- AWS CLI configured (`aws configure`)
- Node.js 20+ (optional, for local development)

### 3 Simple Steps

#### Step 1: Deploy AWS Infrastructure
```powershell
cd infra
.\deploy.ps1
```

#### Step 2: Set AWS Credentials in .env (Project Root)

Copy the template and add your credentials:
```bash
cp .env.example .env
```

Edit `.env` and add:

**From the deploy script output:**
```env
AWS_REGION=us-east-1
AWS_TRANSCRIBE_INPUT_BUCKET=medical-transcribe-input-686831566101
AWS_TRANSCRIBE_OUTPUT_BUCKET=medical-transcribe-output-686831566101
AWS_TRANSCRIBE_ROLE_ARN=arn:aws:iam::686831566101:role/MedicalTranscribeServiceRole
```

**Your AWS IAM credentials (you create these):**
```env
AWS_ACCESS_KEY_ID=your-access-key-here
AWS_SECRET_ACCESS_KEY=your-secret-key-here
```

**Database URL (automatically configured in Docker): AND SERVER PORT**
```env
DATABASE_URL=postgresql://postgres:postgres@db:5432/medical_transcription?schema=public
PORT=3000
```

**Important:** The `.env` file MUST be in the PROJECT ROOT, not in the `backend/` folder.

---

#### Step 3: Start Application

**Option 1: Development (Full Hot Reload - Frontend + Backend)**
```bash
docker-compose -f docker-compose.dev.yml up --build
```
- Frontend hot reload (Vite dev server on port 5173)
- Backend hot reload (Nodemon on port 3000)
- Perfect for active development
- **Access:** http://localhost:5173

**Option 2: Production (Optimized)**
```bash
docker-compose -f docker-compose.prod.yml up --build
```
- Everything compiled and optimized
- Minimal resource usage
- Ready for deployment
- **Access:** http://localhost

---


## Complete Setup Guide

### 1. Prerequisites Setup

**Install Docker Desktop:**
- Download from [docker.com](https://www.docker.com/products/docker-desktop)
- Install and start Docker

**Configure AWS CLI:**
```bash
aws configure
# Enter your AWS Access Key ID
# Enter your AWS Secret Access Key
# Default region: us-east-1
# Output format: json
```

**Verify IAM Permissions:**
Your AWS IAM user needs these policies:
- `AmazonS3FullAccess`
- `AmazonTranscribeFullAccess`
- `CloudFormationFullAccess`
- `IAMFullAccess`

### 2. Deploy AWS Infrastructure

**Windows:**
```powershell
cd infra
.\deploy.ps1
```

**Linux/macOS:**
```bash
cd infra
./deploy.sh
```

The script will:
- Create S3 buckets
- Set up IAM roles
- Display values to copy to .env

### 3. Configure Environment Variables

**IMPORTANT: Create `.env` file in the PROJECT ROOT** (same level as `docker-compose.dev.yml`):

```
project-root/
├── docker-compose.dev.yml
├── docker-compose.prod.yml
├── .env                    ← CREATE HERE
├── .env.example
├── README.md
├── backend/
├── frontend/
└── infra/
```

**Step 1: Copy template**
```bash
cp .env.example .env
```

**Step 2: Edit `.env` with values from CDK deployment output:**

```env
# From deploy script output
AWS_REGION=us-east-1

# Your AWS IAM user credentials
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...

# From deploy script output
AWS_TRANSCRIBE_INPUT_BUCKET=medical-transcribe-input-686831566101
AWS_TRANSCRIBE_OUTPUT_BUCKET=medical-transcribe-output-686831566101
AWS_TRANSCRIBE_ROLE_ARN=arn:aws:iam::686831566101:role/MedicalTranscribeServiceRole
```

### Where to Find Each Variable

| Variable | Where to Get It |
|----------|-----------------|
| `AWS_REGION` | From deploy script output (usually `us-east-1`) |
| `AWS_ACCESS_KEY_ID` | Your AWS IAM user credentials |
| `AWS_SECRET_ACCESS_KEY` | Your AWS IAM user secret key |
| `AWS_TRANSCRIBE_INPUT_BUCKET` | From deploy script output table |
| `AWS_TRANSCRIBE_OUTPUT_BUCKET` | From deploy script output table |
| `AWS_TRANSCRIBE_ROLE_ARN` | From deploy script output table |

**The `.env` file MUST be in the PROJECT ROOT** - Docker reads from there.

### 4. Run Application

**Development (hot reload everything):**
```bash
docker-compose -f docker-compose.dev.yml up --build
```

Access:
- Frontend: http://localhost:5173
- Backend: http://localhost:3000

**Production:**
```bash
export DB_PASSWORD=your-strong-password
docker-compose -f docker-compose.prod.yml up --build
```

Access:
- Frontend: http://localhost
- Backend API: http://localhost/api

### 5. Project Structure

```
project-root/
├── docker-compose.dev.yml       # Development (hot reload)
├── docker-compose.prod.yml      # Production
├── .env                         # Environment variables
├── .env.example                 # Template
├── README.md
├── backend/
│   ├── src/
│   ├── prisma/
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile               # Production (Nginx)
│   ├── Dockerfile.dev           # Development (Vite)
│   ├── nginx.conf
│   ├── vite.config.ts
│   └── package.json
└── infra/
    ├── deploy.ps1
    └── deploy.sh
```
---

## How It Works

### Upload Flow
1. User uploads audio from frontend
2. Backend receives and uploads to S3 input bucket
3. Backend initiates AWS Transcribe job
4. Backend stores job ID in database

### Transcription Flow
1. Every minute: Backend polls AWS Transcribe status
2. When COMPLETED: Backend fetches result from S3 output
3. Backend saves transcription to database
4. Frontend displays with speaker labels

### Speaker Separation
- AWS Transcribe identifies multiple speakers
- Output shows: `Person 1: text` and `Person 2: text`

---

## Troubleshooting

### "TranscribeInputBucket: [Not found]"
- Deploy script failed - verify AWS CLI is configured
- Check IAM user has CloudFormation permissions
- Review AWS logs: `aws cloudformation list-stacks`

### "Failed to upload file to S3"
- Verify `AWS_TRANSCRIBE_INPUT_BUCKET` in `.env`
- Check IAM credentials
- Ensure S3 bucket exists: `aws s3 ls`

### Database connection error
```bash
# Restart database
docker-compose restart db

# Check logs
docker logs medical-transcription-db
```

### Transcription not starting
```bash
# Check backend logs
docker logs medical-transcription-backend

# Look for "Transcription job started"
```

---

## API Endpoints

### Patients
- `GET /api/patients` - List all patients
- `GET /api/patients/:id` - Get patient details

### Notes (Transcriptions)
- `GET /api/notes` - List all notes
- `POST /api/notes` - Upload audio and create note
- `GET /api/notes/:id` - Get note details
- `GET /api/notes/:id/audio` - Get audio file

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Node.js, Express, TypeScript |
| Frontend | React 19, TypeScript, Tailwind CSS |
| Database | PostgreSQL 16, Prisma ORM |
| Transcription | AWS Transcribe |
| Storage | AWS S3 |
| Infrastructure | AWS CDK, Docker, Nginx |
| Reverse Proxy | Nginx (Alpine) |

---

## Running Tests

### Unit Tests

To run the unit tests for the backend:

```bash
cd backend
npm test
```

**Important Configuration Note:**

For unit tests to work correctly, you **must remove** the `"type": "module"` field from `backend/package.json` (if present). The tests use Jest with `ts-jest` which requires CommonJS mode.

**Available test commands:**
- `npm test` - Run all tests once
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate coverage report

**Current test status:**
- ✅ 85 tests passing (100% pass rate)
- ✅ All test suites functional

### Frontend Unit Tests

To run the unit tests for the frontend:

```bash
cd frontend
npm test
```

**Available test commands:**
- `npm test` - Run all tests once
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Generate coverage report

**Test framework:**
- Vitest - Fast unit test framework
- React Testing Library - Component testing utilities
- jsdom - DOM environment for tests

**Current test status:**
- ✅ 134 tests passing
- ✅ 14 test files passing
- ✅ React 18.2.0 compatible

---