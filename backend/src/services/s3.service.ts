import { S3Client, GetObjectCommand, PutObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Upload } from '@aws-sdk/lib-storage';
import { env } from '../config/env.js';

class S3Service {
  private client: S3Client;

  constructor() {
    // Initialize S3 client
    this.client = new S3Client({
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }

  /**
   * Check if S3 is configured
   */
  isConfigured(): boolean {
    return this.client !== null;
  }

  /**
   * Upload a file to S3
   * @param bucket - S3 bucket name
   * @param key - S3 object key (path)
   * @param body - File content (Buffer or string)
   * @param contentType - Content type of the file
   * @returns S3 URL in format s3://bucket/key
   */
  async uploadFile(
    bucket: string,
    key: string,
    body: Buffer | string,
    contentType?: string
  ): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ...(contentType && { ContentType: contentType }),
      });

      await this.client.send(command);
      
      const s3Url = `s3://${bucket}/${key}`;
      console.log(`[S3Service] File uploaded to S3: ${s3Url}`);
      
      return s3Url;
    } catch (error) {
      console.error('[S3Service] Error uploading file to S3:', error);
      throw new Error('Failed to upload file to S3', { cause: error });
    }
  }

  /**
   * Upload a file to S3 using multipart upload (for large files)
   * @param bucket - S3 bucket name
   * @param key - S3 object key (path)
   * @param body - File content (Buffer)
   * @param contentType - Content type of the file
   * @returns S3 URL in format s3://bucket/key
   */
  async uploadFileMultipart(
    bucket: string,
    key: string,
    body: Buffer,
    contentType?: string
  ): Promise<string> {
    try {
      const upload = new Upload({
        client: this.client,
        params: {
          Bucket: bucket,
          Key: key,
          Body: body,
          ...(contentType && { ContentType: contentType }),
        },
      });

      await upload.done();
      
      const s3Url = `s3://${bucket}/${key}`;
      console.log(`[S3Service] File uploaded to S3 (multipart): ${s3Url}`);
      
      return s3Url;
    } catch (error) {
      console.error('[S3Service] Error uploading file to S3 (multipart):', error);
      throw new Error('Failed to upload file to S3', { cause: error });
    }
  }

  /**
   * Get an object from S3
   * @param bucket - S3 bucket name
   * @param key - S3 object key (path)
   * @returns The object content as a string
   */
  async getObject(bucket: string, key: string): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      });

      const response = await this.client.send(command);
      
      if (!response.Body) {
        throw new Error(`No body in response for file: ${key}`);
      }

      const content = await response.Body.transformToString();
      return content;
    } catch (error) {
      console.error('[S3Service] Error getting object from S3:', error);
      throw new Error('Failed to get object from S3', { cause: error });
    }
  }

  /**
   * List objects in S3 bucket with a prefix
   * @param bucket - S3 bucket name
   * @param prefix - Prefix to filter objects
   * @returns List of object keys
   */
  async listObjects(bucket: string, prefix: string): Promise<string[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
      });

      const response = await this.client.send(command);
      
      if (!response.Contents || response.Contents.length === 0) {
        return [];
      }

      return response.Contents.map(obj => obj.Key || '').filter(key => key !== '');
    } catch (error) {
      console.error('[S3Service] Error listing objects from S3:', error);
      throw new Error('Failed to list objects from S3', { cause: error });
    }
  }

  /**
   * List objects in S3 bucket with a prefix and return full objects
   * @param bucket - S3 bucket name
   * @param prefix - Prefix to filter objects
   * @returns List of object metadata
   */
  async listObjectsWithMetadata(bucket: string, prefix: string) {
    try {
      const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
      });

      const response = await this.client.send(command);
      
      if (!response.Contents) {
        return [];
      }

      return response.Contents;
    } catch (error) {
      console.error('[S3Service] Error listing objects from S3:', error);
      throw new Error('Failed to list objects from S3', { cause: error });
    }
  }

  /**
   * Generate a presigned URL for accessing an S3 object
   * @param s3Url - S3 URL in format s3://bucket/key
   * @param expiresIn - Expiration time in seconds (default: 3600 = 1 hour)
   * @returns Presigned HTTPS URL
   */
  async generatePresignedUrl(s3Url: string, expiresIn: number = 3600): Promise<string> {
    try {
      // Parse S3 URL: s3://bucket/key
      const match = s3Url.match(/^s3:\/\/([^/]+)\/(.+)$/);
      if (!match) {
        throw new Error('Invalid S3 URL format');
      }

      const [, bucket, key] = match;

      const command = new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      });

      const presignedUrl = await getSignedUrl(this.client, command, { expiresIn });
      
      console.log('[S3Service] Presigned URL generated for:', { bucket, key, expiresIn });
      
      return presignedUrl;
    } catch (error) {
      console.error('[S3Service] Error generating presigned URL:', error);
      throw new Error('Failed to generate presigned URL', { cause: error });
    }
  }
}

export default new S3Service();

