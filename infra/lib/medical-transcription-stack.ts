import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import {
  TranscribeBuckets,
  TranscribeRole,
  StackOutputs,
} from './constructs';

export interface MedicalTranscriptionStackProps extends cdk.StackProps {
  retentionDays?: number;
}

/**
 * Main stack for Medical Transcription application infrastructure
 * Includes AWS Transcribe integration with S3 storage
 * Transcription status is polled from AWS Transcribe and stored in PostgreSQL
 */
export class MedicalTranscriptionStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: MedicalTranscriptionStackProps) {
    super(scope, id, props);

    // Create S3 buckets for AWS Transcribe (input and output)
    const transcribeBuckets = new TranscribeBuckets(this, 'TranscribeBuckets', {
      accountId: this.account,
      retentionDays: props?.retentionDays,
    });

    // Create IAM roles for Transcribe and backend access
    const transcribeRole = new TranscribeRole(this, 'TranscribeRole', {
      inputBucket: transcribeBuckets.inputBucket,
      outputBucket: transcribeBuckets.outputBucket,
    });

    // Create stack outputs
    new StackOutputs(this, 'Outputs', {
      region: this.region,
      transcribeBuckets,
      transcribeRole,
    });
  }
}
