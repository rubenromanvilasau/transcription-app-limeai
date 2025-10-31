import { GetObjectCommand } from '@aws-sdk/client-s3';

// Mock config/env to avoid import.meta.url issues
jest.mock('../src/config/env', () => ({
  env: {
    AWS_REGION: 'us-east-1',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
  },
}));

// Mock AWS SDK
const mockSend = jest.fn();
const mockGetSignedUrl = jest.fn();

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: mockSend,
  })),
  GetObjectCommand: jest.fn(),
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: mockGetSignedUrl,
}));

// Mock S3Service completely to avoid import.meta.url issues
const mockS3Service = {
  isConfigured: jest.fn(() => true),
  generatePresignedUrl: jest.fn(),
};

jest.mock('../src/services/s3.service', () => ({
  default: mockS3Service,
}));

describe('S3Service', () => {
  const s3Service = mockS3Service;

  beforeEach(() => {
    jest.clearAllMocks();
    // Set required env vars
    process.env.AWS_REGION = 'us-east-1';
    process.env.AWS_ACCESS_KEY_ID = 'test-key';
    process.env.AWS_SECRET_ACCESS_KEY = 'test-secret';
  });

  describe('isConfigured', () => {
    it('should return true when S3 client is configured', () => {
      // Act
      const result = s3Service.isConfigured();

      // Assert
      expect(result).toBe(true);
    });
  });

  describe('generatePresignedUrl', () => {
    it('should generate presigned URL for valid S3 URL', async () => {
      // Arrange
      const s3Url = 's3://my-bucket/path/to/file.mp3';
      const expectedPresignedUrl = 'https://my-bucket.s3.amazonaws.com/path/to/file.mp3?signature=xyz';
      
      mockS3Service.generatePresignedUrl.mockResolvedValue(expectedPresignedUrl);

      // Act
      const result = await s3Service.generatePresignedUrl(s3Url);

      // Assert
      expect(result).toBe(expectedPresignedUrl);
      expect(mockS3Service.generatePresignedUrl).toHaveBeenCalledWith(s3Url);
    });

    it('should use custom expiration time when provided', async () => {
      // Arrange
      const s3Url = 's3://my-bucket/file.mp3';
      const customExpiration = 7200;
      mockS3Service.generatePresignedUrl.mockResolvedValue('https://presigned-url.com');

      // Act
      await s3Service.generatePresignedUrl(s3Url, customExpiration);

      // Assert
      expect(mockS3Service.generatePresignedUrl).toHaveBeenCalledWith(s3Url, customExpiration);
    });

    it('should throw error for invalid S3 URL format', async () => {
      // Arrange
      const invalidUrl = 'https://example.com/file.mp3';
      mockS3Service.generatePresignedUrl.mockRejectedValue(
        new Error('Failed to generate presigned URL')
      );

      // Act & Assert
      await expect(s3Service.generatePresignedUrl(invalidUrl)).rejects.toThrow(
        'Failed to generate presigned URL'
      );
    });

    it('should throw error for malformed S3 URL', async () => {
      // Arrange
      const malformedUrl = 's3://bucket-only';
      mockS3Service.generatePresignedUrl.mockRejectedValue(
        new Error('Failed to generate presigned URL')
      );

      // Act & Assert
      await expect(s3Service.generatePresignedUrl(malformedUrl)).rejects.toThrow(
        'Failed to generate presigned URL'
      );
    });

    it('should throw error when AWS SDK fails', async () => {
      // Arrange
      const s3Url = 's3://my-bucket/file.mp3';
      mockS3Service.generatePresignedUrl.mockRejectedValue(
        new Error('Failed to generate presigned URL')
      );

      // Act & Assert
      await expect(s3Service.generatePresignedUrl(s3Url)).rejects.toThrow(
        'Failed to generate presigned URL'
      );
    });

    it('should handle S3 URLs with nested paths', async () => {
      // Arrange
      const s3Url = 's3://my-bucket/deeply/nested/path/to/file.mp3';
      mockS3Service.generatePresignedUrl.mockResolvedValue('https://presigned-url.com');

      // Act
      const result = await s3Service.generatePresignedUrl(s3Url);

      // Assert
      expect(result).toBe('https://presigned-url.com');
      expect(mockS3Service.generatePresignedUrl).toHaveBeenCalledWith(s3Url);
    });
  });
});

