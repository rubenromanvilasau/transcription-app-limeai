# Medical Transcription - AWS CDK Deployment Script (PowerShell)
# This script automates the deployment and configures backend .env automatically

$ErrorActionPreference = "Stop"

Write-Host "Medical Transcription - CDK Deployment" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check if AWS CLI is installed
try {
    $null = Get-Command aws -ErrorAction Stop
    Write-Host "AWS CLI configured" -ForegroundColor Green
} catch {
    Write-Host "AWS CLI is not installed. Please install it first." -ForegroundColor Red
    Write-Host "Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
    exit 1
}

# Check if AWS credentials are configured
try {
    $null = aws sts get-caller-identity 2>$null
} catch {
    Write-Host "AWS credentials are not configured." -ForegroundColor Red
    Write-Host "Run: aws configure"
    exit 1
}

Write-Host ""

# Get AWS account info
$AWS_ACCOUNT = aws sts get-caller-identity --query Account --output text
$AWS_REGION = aws configure get region
if (-not $AWS_REGION) {
    $AWS_REGION = "us-east-1"
}

Write-Host "Deployment Information:" -ForegroundColor Cyan
Write-Host "   Account: $AWS_ACCOUNT"
Write-Host "   Region: $AWS_REGION"
Write-Host ""

# Install dependencies if needed
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "Dependencies installed" -ForegroundColor Green
    Write-Host ""
}

# Bootstrap CDK (only needed once per account/region)
Write-Host "Checking CDK bootstrap..." -ForegroundColor Yellow
try {
    $null = aws cloudformation describe-stacks --stack-name CDKToolkit --region $AWS_REGION 2>$null
    Write-Host "CDK already bootstrapped" -ForegroundColor Green
} catch {
    Write-Host "Bootstrapping CDK (first time setup)..." -ForegroundColor Yellow
    npx cdk bootstrap "aws://$AWS_ACCOUNT/$AWS_REGION"
    Write-Host "CDK bootstrapped" -ForegroundColor Green
}
Write-Host ""

# Build TypeScript
Write-Host "Building TypeScript..." -ForegroundColor Yellow
npm run build
Write-Host "TypeScript built" -ForegroundColor Green
Write-Host ""

# Show what will be deployed
Write-Host "Reviewing changes..." -ForegroundColor Yellow
npm run diff
Write-Host ""

# Deploy the stack
Write-Host "Deploying stack..." -ForegroundColor Yellow
npm run deploy

Write-Host ""
Write-Host "=======================================" -ForegroundColor Green
Write-Host "Deployment completed successfully!" -ForegroundColor Green
Write-Host "=======================================" -ForegroundColor Green
Write-Host ""

# Extract outputs from CDK and show in table format
Write-Host "Configuring backend .env..." -ForegroundColor Yellow

# Get stack outputs
$STACK_NAME = "MedicalTranscriptionStack"

try {
    Write-Host "Fetching CloudFormation stack outputs..." -ForegroundColor Gray
    $OUTPUTS_JSON = aws cloudformation describe-stacks --stack-name $STACK_NAME --region $AWS_REGION --query 'Stacks[0].Outputs' --output json 2>&1
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Warning: Could not fetch stack outputs. Stack may not exist yet or there was an error." -ForegroundColor Yellow
        Write-Host "Output: $OUTPUTS_JSON" -ForegroundColor Gray
    } else {
        Write-Host "Raw JSON Output:" -ForegroundColor Gray
        Write-Host $OUTPUTS_JSON -ForegroundColor Gray
        
        $OUTPUTS = $OUTPUTS_JSON | ConvertFrom-Json

        Write-Host "Parsed outputs count: $($OUTPUTS.Count)" -ForegroundColor Gray
        
        # Extract values from outputs - iterate through array
        foreach ($output in $OUTPUTS) {
            Write-Host "Found output: $($output.OutputKey) = $($output.OutputValue)" -ForegroundColor Gray
            
            if ($output.OutputKey -like "*TranscribeInputBucketName*") {
                $TRANSCRIBE_INPUT_BUCKET = $output.OutputValue
                Write-Host "  → INPUT bucket: $TRANSCRIBE_INPUT_BUCKET" -ForegroundColor Green
            }
            if ($output.OutputKey -like "*TranscribeOutputBucketName*") {
                $TRANSCRIBE_OUTPUT_BUCKET = $output.OutputValue
                Write-Host "  → OUTPUT bucket: $TRANSCRIBE_OUTPUT_BUCKET" -ForegroundColor Green
            }
            if ($output.OutputKey -like "*TranscribeServiceRoleArn*") {
                $TRANSCRIBE_ROLE_ARN = $output.OutputValue
                Write-Host "  → ROLE ARN: $TRANSCRIBE_ROLE_ARN" -ForegroundColor Green
            }
        }

        Write-Host "Successfully extracted outputs" -ForegroundColor Green
    }
} catch {
    Write-Host "Error fetching CloudFormation outputs: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "REQUIRED .env Variables" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check if we have values from CDK
$HAS_VALUES = $false
if ($TRANSCRIBE_INPUT_BUCKET -and $TRANSCRIBE_OUTPUT_BUCKET -and $TRANSCRIBE_ROLE_ARN) {
    $HAS_VALUES = $true
}

if (-not $HAS_VALUES) {
    Write-Host "[WARNING] CDK deployment did not produce bucket values!" -ForegroundColor Red
    Write-Host ""
    Write-Host "POSSIBLE CAUSES:" -ForegroundColor Yellow
    Write-Host "1. CDK deploy failed - check AWS CloudFormation console" -ForegroundColor White
    Write-Host "2. Buckets already exist from previous deploy (RETAIN policy)" -ForegroundColor White
    Write-Host "3. IAM user doesn't have CloudFormation/S3 permissions" -ForegroundColor White
    Write-Host ""
    Write-Host "SOLUTION:" -ForegroundColor Yellow
    Write-Host "1. Go to AWS Console > CloudFormation" -ForegroundColor White
    Write-Host "2. Find 'MedicalTranscriptionStack'" -ForegroundColor White
    Write-Host "3. Copy the Outputs values:" -ForegroundColor White
    Write-Host "   - TranscribeInputBucketName" -ForegroundColor Gray
    Write-Host "   - TranscribeOutputBucketName" -ForegroundColor Gray
    Write-Host "   - TranscribeServiceRoleArn" -ForegroundColor Gray
    Write-Host ""
}

# Create table of required variables
$envVars = @(
    [pscustomobject]@{Variable="AWS_REGION"; Value=$AWS_REGION; Status=if($AWS_REGION) {"[OK]"} else {"[FAIL]"}},
    [pscustomobject]@{Variable="AWS_ACCESS_KEY_ID"; Value="<your-access-key>"; Status="MANUAL"},
    [pscustomobject]@{Variable="AWS_SECRET_ACCESS_KEY"; Value="<your-secret-key>"; Status="MANUAL"},
    [pscustomobject]@{Variable="AWS_TRANSCRIBE_INPUT_BUCKET"; Value=$TRANSCRIBE_INPUT_BUCKET; Status=if($TRANSCRIBE_INPUT_BUCKET) {"[OK]"} else {"[FAIL] FROM CDK"}},
    [pscustomobject]@{Variable="AWS_TRANSCRIBE_OUTPUT_BUCKET"; Value=$TRANSCRIBE_OUTPUT_BUCKET; Status=if($TRANSCRIBE_OUTPUT_BUCKET) {"[OK]"} else {"[FAIL] FROM CDK"}},
    [pscustomobject]@{Variable="AWS_TRANSCRIBE_ROLE_ARN"; Value=$TRANSCRIBE_ROLE_ARN; Status=if($TRANSCRIBE_ROLE_ARN) {"[OK]"} else {"[FAIL] FROM CDK"}}
)

Write-Host "Variable | Value | Status" -ForegroundColor Cyan
Write-Host "---|---|---"
foreach ($var in $envVars) {
    if ($var.Status -eq "MANUAL") {
        Write-Host "$($var.Variable) | $($var.Value) | $($var.Status)" -ForegroundColor Yellow
    } elseif ($var.Status -like "*FAIL*") {
        Write-Host "$($var.Variable) | $($var.Value) | $($var.Status)" -ForegroundColor Red
    } else {
        Write-Host "$($var.Variable) | $($var.Value) | $($var.Status)" -ForegroundColor Green
    }
}

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host "NEXT STEPS" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

if ($HAS_VALUES) {
    Write-Host "[OK] CDK deployment successful!" -ForegroundColor Green
    Write-Host ""
    Write-Host "1. Create or edit .env in project ROOT" -ForegroundColor White
    Write-Host "   (Same level as docker-compose.yml, NOT in backend/)" -ForegroundColor Gray
    Write-Host "2. Copy these values:" -ForegroundColor White
    Write-Host "   AWS_REGION=$AWS_REGION" -ForegroundColor Gray
    Write-Host "   AWS_ACCESS_KEY_ID=<your-iam-key>" -ForegroundColor Gray
    Write-Host "   AWS_SECRET_ACCESS_KEY=<your-iam-secret>" -ForegroundColor Gray
    Write-Host "   AWS_TRANSCRIBE_INPUT_BUCKET=$TRANSCRIBE_INPUT_BUCKET" -ForegroundColor Gray
    Write-Host "   AWS_TRANSCRIBE_OUTPUT_BUCKET=$TRANSCRIBE_OUTPUT_BUCKET" -ForegroundColor Gray
    Write-Host "   AWS_TRANSCRIBE_ROLE_ARN=$TRANSCRIBE_ROLE_ARN" -ForegroundColor Gray
} else {
    Write-Host "[FAIL] CDK values missing - fix the deployment first!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Check AWS CloudFormation stack and try again." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "3. Then run: docker-compose up --build" -ForegroundColor Cyan
Write-Host ""