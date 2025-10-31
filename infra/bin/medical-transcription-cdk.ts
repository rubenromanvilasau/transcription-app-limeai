#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { MedicalTranscriptionStack } from '../lib/medical-transcription-stack';

const app = new cdk.App();

new MedicalTranscriptionStack(app, 'MedicalTranscriptionStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1',
  },
  description: 'Medical Transcription Application - S3 Storage Infrastructure',
  tags: {
    Project: 'MedicalTranscription',
    Environment: process.env.ENVIRONMENT || 'development',
    ManagedBy: 'CDK',
  },
});

app.synth();

