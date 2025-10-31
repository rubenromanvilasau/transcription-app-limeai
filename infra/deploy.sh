#!/bin/bash

# Medical Transcription - AWS CDK Deployment Script
# This script automates the deployment and configures backend .env automatically

set -e  # Exit on error

echo "🚀 Medical Transcription - CDK Deployment"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if AWS CLI is installed
if ! command -v aws &> /dev/null; then
    echo -e "${RED}❌ AWS CLI is not installed. Please install it first.${NC}"
    echo "Visit: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
    exit 1
fi

# Check if AWS credentials are configured
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}❌ AWS credentials are not configured.${NC}"
    echo "Run: aws configure"
    exit 1
fi

echo -e "${GREEN}✅ AWS CLI configured${NC}"
echo ""

# Get AWS account info
AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
AWS_REGION=$(aws configure get region || echo "us-east-1")

echo "📋 Deployment Information:"
echo "   Account: $AWS_ACCOUNT"
echo "   Region: $AWS_REGION"
echo ""

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
    echo -e "${GREEN}✅ Dependencies installed${NC}"
    echo ""
fi

# Bootstrap CDK (only needed once per account/region)
echo -e "${YELLOW}🔧 Checking CDK bootstrap...${NC}"
if ! aws cloudformation describe-stacks --stack-name CDKToolkit --region $AWS_REGION &> /dev/null; then
    echo -e "${YELLOW}⚙️  Bootstrapping CDK (first time setup)...${NC}"
    npx cdk bootstrap aws://$AWS_ACCOUNT/$AWS_REGION
    echo -e "${GREEN}✅ CDK bootstrapped${NC}"
else
    echo -e "${GREEN}✅ CDK already bootstrapped${NC}"
fi
echo ""

# Build TypeScript
echo -e "${YELLOW}🔨 Building TypeScript...${NC}"
npm run build
echo -e "${GREEN}✅ TypeScript built${NC}"
echo ""

# Show what will be deployed
echo -e "${YELLOW}📊 Reviewing changes...${NC}"
npm run diff || true
echo ""

# Deploy the stack
echo -e "${YELLOW}🚀 Deploying stack...${NC}"
npm run deploy

echo ""
echo -e "${GREEN}=========================================="
echo "✅ Deployment completed successfully!"
echo "==========================================${NC}"
echo ""

# Extract outputs from CDK and show in table format
echo -e "${YELLOW}📝 Configuring backend .env...${NC}"

# Get stack outputs
STACK_NAME="MedicalTranscriptionStack"

echo -e "${YELLOW}Fetching CloudFormation stack outputs...${NC}"
OUTPUTS=$(aws cloudformation describe-stacks --stack-name $STACK_NAME --region $AWS_REGION --query 'Stacks[0].Outputs' --output json 2>&1)
EXIT_CODE=$?

if [ $EXIT_CODE -ne 0 ]; then
    echo -e "${RED}⚠️  Warning: Could not fetch stack outputs. Stack may not exist yet or there was an error.${NC}"
    echo "Error output: $OUTPUTS"
else
    # Show raw output for debugging
    echo -e "${YELLOW}Raw JSON Output:${NC}"
    echo "$OUTPUTS" | head -20
    
    # Extract values using ExportName (more reliable than OutputKey which has hash suffixes)
    # Method 1: Using jq (preferred if available)
    if command -v jq &> /dev/null; then
        echo -e "${YELLOW}Using jq to extract values by ExportName...${NC}"
        
        TRANSCRIBE_INPUT_BUCKET=$(echo "$OUTPUTS" | jq -r '.[] | select(.ExportName == "TranscribeInputBucketName") | .OutputValue' 2>/dev/null)
        TRANSCRIBE_OUTPUT_BUCKET=$(echo "$OUTPUTS" | jq -r '.[] | select(.ExportName == "TranscribeOutputBucketName") | .OutputValue' 2>/dev/null)
        TRANSCRIBE_ROLE_ARN=$(echo "$OUTPUTS" | jq -r '.[] | select(.ExportName == "TranscribeServiceRoleArn") | .OutputValue' 2>/dev/null)
        
        # If ExportName doesn't work, try matching OutputKey pattern
        if [ -z "$TRANSCRIBE_INPUT_BUCKET" ]; then
            TRANSCRIBE_INPUT_BUCKET=$(echo "$OUTPUTS" | jq -r '.[] | select(.OutputKey | contains("TranscribeInputBucketName")) | .OutputValue' 2>/dev/null)
        fi
        if [ -z "$TRANSCRIBE_OUTPUT_BUCKET" ]; then
            TRANSCRIBE_OUTPUT_BUCKET=$(echo "$OUTPUTS" | jq -r '.[] | select(.OutputKey | contains("TranscribeOutputBucketName")) | .OutputValue' 2>/dev/null)
        fi
        if [ -z "$TRANSCRIBE_ROLE_ARN" ]; then
            TRANSCRIBE_ROLE_ARN=$(echo "$OUTPUTS" | jq -r '.[] | select(.OutputKey | contains("TranscribeServiceRoleArn")) | .OutputValue' 2>/dev/null)
        fi
        
        if [ -n "$TRANSCRIBE_INPUT_BUCKET" ]; then
            echo -e "${GREEN}  → INPUT bucket: $TRANSCRIBE_INPUT_BUCKET${NC}"
        else
            echo -e "${RED}  → INPUT bucket: NOT FOUND${NC}"
        fi
        if [ -n "$TRANSCRIBE_OUTPUT_BUCKET" ]; then
            echo -e "${GREEN}  → OUTPUT bucket: $TRANSCRIBE_OUTPUT_BUCKET${NC}"
        else
            echo -e "${RED}  → OUTPUT bucket: NOT FOUND${NC}"
        fi
        if [ -n "$TRANSCRIBE_ROLE_ARN" ]; then
            echo -e "${GREEN}  → ROLE ARN: $TRANSCRIBE_ROLE_ARN${NC}"
        else
            echo -e "${RED}  → ROLE ARN: NOT FOUND${NC}"
        fi
    else
        # Method 2: Using AWS CLI JMESPath queries by ExportName
        echo -e "${YELLOW}jq not available, using AWS CLI queries...${NC}"
        TRANSCRIBE_INPUT_BUCKET=$(aws cloudformation describe-stacks \
            --stack-name $STACK_NAME \
            --region $AWS_REGION \
            --query 'Stacks[0].Outputs[?ExportName==`TranscribeInputBucketName`].OutputValue' \
            --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        
        TRANSCRIBE_OUTPUT_BUCKET=$(aws cloudformation describe-stacks \
            --stack-name $STACK_NAME \
            --region $AWS_REGION \
            --query 'Stacks[0].Outputs[?ExportName==`TranscribeOutputBucketName`].OutputValue' \
            --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        
        TRANSCRIBE_ROLE_ARN=$(aws cloudformation describe-stacks \
            --stack-name $STACK_NAME \
            --region $AWS_REGION \
            --query 'Stacks[0].Outputs[?ExportName==`TranscribeServiceRoleArn`].OutputValue' \
            --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        
        # If ExportName query didn't work, try matching OutputKey pattern
        if [ -z "$TRANSCRIBE_INPUT_BUCKET" ] || [ "$TRANSCRIBE_INPUT_BUCKET" = "None" ]; then
            TRANSCRIBE_INPUT_BUCKET=$(aws cloudformation describe-stacks \
                --stack-name $STACK_NAME \
                --region $AWS_REGION \
                --query 'Stacks[0].Outputs[?contains(OutputKey, `TranscribeInputBucketName`)].OutputValue' \
                --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        fi
        
        if [ -z "$TRANSCRIBE_OUTPUT_BUCKET" ] || [ "$TRANSCRIBE_OUTPUT_BUCKET" = "None" ]; then
            TRANSCRIBE_OUTPUT_BUCKET=$(aws cloudformation describe-stacks \
                --stack-name $STACK_NAME \
                --region $AWS_REGION \
                --query 'Stacks[0].Outputs[?contains(OutputKey, `TranscribeOutputBucketName`)].OutputValue' \
                --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        fi
        
        if [ -z "$TRANSCRIBE_ROLE_ARN" ] || [ "$TRANSCRIBE_ROLE_ARN" = "None" ]; then
            TRANSCRIBE_ROLE_ARN=$(aws cloudformation describe-stacks \
                --stack-name $STACK_NAME \
                --region $AWS_REGION \
                --query 'Stacks[0].Outputs[?contains(OutputKey, `TranscribeServiceRoleArn`)].OutputValue' \
                --output text 2>/dev/null | head -1 | tr -d '\n\r' | xargs)
        fi
        
        if [ -n "$TRANSCRIBE_INPUT_BUCKET" ] && [ "$TRANSCRIBE_INPUT_BUCKET" != "None" ]; then
            echo -e "${GREEN}  → INPUT bucket: $TRANSCRIBE_INPUT_BUCKET${NC}"
        else
            echo -e "${RED}  → INPUT bucket: NOT FOUND${NC}"
        fi
        if [ -n "$TRANSCRIBE_OUTPUT_BUCKET" ] && [ "$TRANSCRIBE_OUTPUT_BUCKET" != "None" ]; then
            echo -e "${GREEN}  → OUTPUT bucket: $TRANSCRIBE_OUTPUT_BUCKET${NC}"
        else
            echo -e "${RED}  → OUTPUT bucket: NOT FOUND${NC}"
        fi
        if [ -n "$TRANSCRIBE_ROLE_ARN" ] && [ "$TRANSCRIBE_ROLE_ARN" != "None" ]; then
            echo -e "${GREEN}  → ROLE ARN: $TRANSCRIBE_ROLE_ARN${NC}"
        else
            echo -e "${RED}  → ROLE ARN: NOT FOUND${NC}"
        fi
    fi
    
    # Clean up any newlines or extra spaces
    TRANSCRIBE_INPUT_BUCKET=$(echo "$TRANSCRIBE_INPUT_BUCKET" | tr -d '\n\r' | xargs)
    TRANSCRIBE_OUTPUT_BUCKET=$(echo "$TRANSCRIBE_OUTPUT_BUCKET" | tr -d '\n\r' | xargs)
    TRANSCRIBE_ROLE_ARN=$(echo "$TRANSCRIBE_ROLE_ARN" | tr -d '\n\r' | xargs)
    
    echo -e "${GREEN}Successfully extracted outputs${NC}"
fi

echo ""
echo -e "${YELLOW}=======================================${NC}"
echo -e "${YELLOW}REQUIRED .env Variables${NC}"
echo -e "${YELLOW}=======================================${NC}"
echo ""

# Check if we have values from CDK
if [ -z "$TRANSCRIBE_INPUT_BUCKET" ] || [ -z "$TRANSCRIBE_OUTPUT_BUCKET" ] || [ -z "$TRANSCRIBE_ROLE_ARN" ]; then
    echo -e "${RED}⚠️  WARNING: CDK deployment did not produce bucket values!${NC}"
    echo ""
    echo -e "${YELLOW}POSSIBLE CAUSES:${NC}"
    echo "1. CDK deploy failed - check AWS CloudFormation console"
    echo "2. Buckets already exist from previous deploy (RETAIN policy)"
    echo "3. IAM user doesn't have CloudFormation/S3 permissions"
    echo ""
    echo -e "${YELLOW}SOLUTION:${NC}"
    echo "1. Go to AWS Console > CloudFormation"
    echo "2. Find 'MedicalTranscriptionStack'"
    echo "3. Copy the Outputs values:"
    echo "   - TranscribeInputBucketName"
    echo "   - TranscribeOutputBucketName"
    echo "   - TranscribeServiceRoleArn"
    echo ""
fi

# Display as formatted table
echo -e "${GREEN}Variable${NC} | ${GREEN}Value${NC} | ${GREEN}Status${NC}"
echo "---|---|---"

# AWS_REGION
if [ -n "$AWS_REGION" ]; then
    echo -e "AWS_REGION | $AWS_REGION | ${GREEN}✓${NC}"
else
    echo -e "AWS_REGION | <not set> | ${RED}✗${NC}"
fi

echo -e "AWS_ACCESS_KEY_ID | <your-access-key> | ${YELLOW}MANUAL${NC}"
echo -e "AWS_SECRET_ACCESS_KEY | <your-secret-key> | ${YELLOW}MANUAL${NC}"

# Buckets and Role
if [ -n "$TRANSCRIBE_INPUT_BUCKET" ]; then
    echo -e "AWS_TRANSCRIBE_INPUT_BUCKET | $TRANSCRIBE_INPUT_BUCKET | ${GREEN}✓${NC}"
else
    echo -e "AWS_TRANSCRIBE_INPUT_BUCKET | <empty> | ${RED}✗ FROM CDK${NC}"
fi

if [ -n "$TRANSCRIBE_OUTPUT_BUCKET" ]; then
    echo -e "AWS_TRANSCRIBE_OUTPUT_BUCKET | $TRANSCRIBE_OUTPUT_BUCKET | ${GREEN}✓${NC}"
else
    echo -e "AWS_TRANSCRIBE_OUTPUT_BUCKET | <empty> | ${RED}✗ FROM CDK${NC}"
fi

if [ -n "$TRANSCRIBE_ROLE_ARN" ]; then
    echo -e "AWS_TRANSCRIBE_ROLE_ARN | $TRANSCRIBE_ROLE_ARN | ${GREEN}✓${NC}"
else
    echo -e "AWS_TRANSCRIBE_ROLE_ARN | <empty> | ${RED}✗ FROM CDK${NC}"
fi

echo ""
echo -e "${YELLOW}=======================================${NC}"
echo -e "${YELLOW}NEXT STEPS${NC}"
echo -e "${YELLOW}=======================================${NC}"
echo ""

if [ -n "$TRANSCRIBE_INPUT_BUCKET" ] && [ -n "$TRANSCRIBE_OUTPUT_BUCKET" ] && [ -n "$TRANSCRIBE_ROLE_ARN" ]; then
    echo -e "${GREEN}[OK] CDK deployment successful!${NC}"
    echo ""
    echo "1. Create or edit .env in project ROOT"
    echo "   (Same level as docker-compose.yml, NOT in backend/)"
    echo "2. Copy these values:"
    echo "   AWS_REGION=$AWS_REGION"
    echo "   AWS_ACCESS_KEY_ID=<your-iam-key>"
    echo "   AWS_SECRET_ACCESS_KEY=<your-iam-secret>"
    echo "   AWS_TRANSCRIBE_INPUT_BUCKET=$TRANSCRIBE_INPUT_BUCKET"
    echo "   AWS_TRANSCRIBE_OUTPUT_BUCKET=$TRANSCRIBE_OUTPUT_BUCKET"
    echo "   AWS_TRANSCRIBE_ROLE_ARN=$TRANSCRIBE_ROLE_ARN"
else
    echo -e "${RED}[FAIL] CDK values missing - fix the deployment first!${NC}"
    echo ""
    echo -e "${YELLOW}Check AWS CloudFormation stack and try again.${NC}"
fi

echo ""
echo -e "${YELLOW}3. Then run: docker-compose up --build${NC}"
echo ""

