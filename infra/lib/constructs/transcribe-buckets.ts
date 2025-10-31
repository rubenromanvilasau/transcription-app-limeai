import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export interface TranscribeBucketsProps {
  accountId: string;
  retentionDays?: number;
}

/**
 * S3 Buckets construct for AWS Transcribe audio storage
 * Creates two buckets: one for input audio files and one for transcribed outputs
 */
export class TranscribeBuckets extends Construct {
  public readonly inputBucket: s3.Bucket;
  public readonly outputBucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: TranscribeBucketsProps) {
    super(scope, id);

    const { accountId, retentionDays = 365 } = props;

    // Bucket for audio files to be transcribed (input)
    this.inputBucket = new s3.Bucket(this, 'InputBucket', {
      bucketName: `medical-transcribe-input-${accountId}`,
      versioned: false,
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      lifecycleRules: [
        {
          id: 'DeleteOldInputFiles',
          enabled: true,
          expiration: cdk.Duration.days(retentionDays),
        },
        {
          id: 'TransitionInputToIA',
          enabled: true,
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: cdk.Duration.days(90),
            },
          ],
        },
      ],
      cors: [
        {
          allowedMethods: [
            s3.HttpMethods.GET,
            s3.HttpMethods.PUT,
            s3.HttpMethods.POST,
          ],
          allowedOrigins: ['*'], // In production, restrict to your domain
          allowedHeaders: ['*'],
          maxAge: 3000,
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Bucket for transcribed audio files (output from Transcribe)
    this.outputBucket = new s3.Bucket(this, 'OutputBucket', {
      bucketName: `medical-transcribe-output-${accountId}`,
      versioned: false,
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      lifecycleRules: [
        {
          id: 'DeleteOldOutputFiles',
          enabled: true,
          expiration: cdk.Duration.days(retentionDays),
        },
      ],
      cors: [
        {
          allowedMethods: [s3.HttpMethods.GET],
          allowedOrigins: ['*'], // In production, restrict to your domain
          allowedHeaders: ['*'],
          maxAge: 3000,
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Add bucket tags for organization
    cdk.Tags.of(this.inputBucket).add('Purpose', 'TranscribeInput');
    cdk.Tags.of(this.outputBucket).add('Purpose', 'TranscribeOutput');
  }
}

