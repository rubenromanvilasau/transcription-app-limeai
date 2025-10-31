import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export interface TranscribeRoleProps {
  inputBucket: s3.IBucket;
  outputBucket: s3.IBucket;
}

/**
 * IAM Roles and policies construct for AWS Transcribe integration
 * Creates roles for Transcribe service and backend application access
 * Backend uses polling to check transcription status (no SNS needed)
 */
export class TranscribeRole extends Construct {
  public readonly transcribeRole: iam.Role;
  public readonly backendRole: iam.Role;

  constructor(scope: Construct, id: string, props: TranscribeRoleProps) {
    super(scope, id);

    const { inputBucket, outputBucket } = props;

    // Role for AWS Transcribe service to access S3
    this.transcribeRole = new iam.Role(this, 'TranscribeServiceRole', {
      roleName: 'MedicalTranscribeServiceRole',
      assumedBy: new iam.ServicePrincipal('transcribe.amazonaws.com'),
      description: 'Role for AWS Transcribe to access S3 buckets',
    });

    // Grant Transcribe read access to input bucket
    inputBucket.grantRead(this.transcribeRole);

    // Grant Transcribe write access to output bucket
    outputBucket.grantWrite(this.transcribeRole);

    // Role for backend application to manage transcription jobs
    this.backendRole = new iam.Role(this, 'BackendTranscribeRole', {
      roleName: 'MedicalTranscribeBackendRole',
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'), // Can be attached to EC2, ECS, Lambda, etc.
      description: 'Role for backend to interact with Transcribe and S3',
    });

    // Grant backend full access to both S3 buckets
    inputBucket.grantReadWrite(this.backendRole);
    outputBucket.grantReadWrite(this.backendRole);

    // Grant backend permission to start and manage Transcribe jobs
    this.backendRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: [
          'transcribe:StartTranscriptionJob',
          'transcribe:StartMedicalTranscriptionJob',
          'transcribe:GetTranscriptionJob',
          'transcribe:GetMedicalTranscriptionJob',
          'transcribe:ListTranscriptionJobs',
          'transcribe:ListMedicalTranscriptionJobs',
          'transcribe:DeleteTranscriptionJob',
          'transcribe:DeleteMedicalTranscriptionJob',
        ],
        resources: ['*'],
      })
    );

    // Grant backend permission to pass the Transcribe role
    this.backendRole.addToPolicy(
      new iam.PolicyStatement({
        effect: iam.Effect.ALLOW,
        actions: ['iam:PassRole'],
        resources: [this.transcribeRole.roleArn],
      })
    );
  }
}
