import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { TranscribeBuckets } from './transcribe-buckets';
import { TranscribeRole } from './transcribe-role';

export interface StackOutputsProps {
  region: string;
  transcribeBuckets: TranscribeBuckets;
  transcribeRole: TranscribeRole;
}

/**
 * CloudFormation outputs for the stack
 * Exports all necessary configuration values for backend integration
 * Uses polling to check transcription status
 */
export class StackOutputs extends Construct {
  constructor(scope: Construct, id: string, props: StackOutputsProps) {
    super(scope, id);

    const {
      region,
      transcribeBuckets,
      transcribeRole,
    } = props;

    // Transcribe input bucket outputs
    new cdk.CfnOutput(this, 'TranscribeInputBucketName', {
      value: transcribeBuckets.inputBucket.bucketName,
      description: 'S3 Bucket name for Transcribe input audio files',
      exportName: 'TranscribeInputBucketName',
    });

    new cdk.CfnOutput(this, 'TranscribeInputBucketArn', {
      value: transcribeBuckets.inputBucket.bucketArn,
      description: 'S3 Bucket ARN for Transcribe input',
      exportName: 'TranscribeInputBucketArn',
    });

    // Transcribe output bucket outputs
    new cdk.CfnOutput(this, 'TranscribeOutputBucketName', {
      value: transcribeBuckets.outputBucket.bucketName,
      description: 'S3 Bucket name for Transcribe output files',
      exportName: 'TranscribeOutputBucketName',
    });

    new cdk.CfnOutput(this, 'TranscribeOutputBucketArn', {
      value: transcribeBuckets.outputBucket.bucketArn,
      description: 'S3 Bucket ARN for Transcribe output',
      exportName: 'TranscribeOutputBucketArn',
    });

    // IAM role outputs
    new cdk.CfnOutput(this, 'TranscribeServiceRoleArn', {
      value: transcribeRole.transcribeRole.roleArn,
      description: 'IAM Role ARN for AWS Transcribe service',
      exportName: 'TranscribeServiceRoleArn',
    });

    new cdk.CfnOutput(this, 'BackendTranscribeRoleArn', {
      value: transcribeRole.backendRole.roleArn,
      description: 'IAM Role ARN for backend Transcribe operations',
      exportName: 'BackendTranscribeRoleArn',
    });

    // Region output
    new cdk.CfnOutput(this, 'Region', {
      value: region,
      description: 'AWS Region',
      exportName: 'MedicalTranscriptionRegion',
    });
  }
}
