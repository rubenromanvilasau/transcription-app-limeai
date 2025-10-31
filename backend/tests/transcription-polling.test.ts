import type { Note } from '@prisma/client';
import { mockPrismaClient } from './__mocks__/prisma-client.ts';
import { checkTranscriptionStatus, startTranscriptionPolling } from '../src/jobs/transcription-polling';
import AwsTranscribeService from '../src/services/aws-transcribe.service';
import * as cron from 'node-cron';

// Mock config/env to avoid import.meta.url issues
jest.mock('../src/config/env', () => ({
  env: {
    AWS_REGION: 'us-east-1',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    AWS_TRANSCRIBE_INPUT_BUCKET: 'test-input-bucket',
    AWS_TRANSCRIBE_OUTPUT_BUCKET: 'test-output-bucket',
    AWS_TRANSCRIBE_ROLE_ARN: 'arn:aws:iam::123456789:role/test-role',
  },
}));

// Mock dependencies
jest.mock('../src/lib/prisma.ts', () => ({
  prisma: mockPrismaClient,
}));

jest.mock('../src/services/aws-transcribe.service.ts');
jest.mock('node-cron');

const mockAwsTranscribeService = AwsTranscribeService as jest.Mocked<typeof AwsTranscribeService>;
const mockCronSchedule = cron.schedule as jest.MockedFunction<typeof cron.schedule>;

// Mock AWS SDK
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
  GetObjectCommand: jest.fn(),
  PutObjectCommand: jest.fn(),
  ListObjectsV2Command: jest.fn(),
}));

jest.mock('@aws-sdk/client-transcribe', () => ({
  TranscribeClient: jest.fn().mockImplementation(() => ({})),
  StartTranscriptionJobCommand: jest.fn(),
  GetTranscriptionJobCommand: jest.fn(),
  LanguageCode: {},
  MediaFormat: {},
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(),
}));

describe('Transcription Polling Job', () => {

  const mockNote: Note = {
    id: 'note-123',
    title: 'Test Note',
    transcription: '',
    summary: null,
    location: 's3://bucket/audio.mp3',
    fileName: 'audio.mp3',
    patientId: 'patient-123',
    transcriptionJobId: 'job-123',
    transcriptionStatus: 'IN_PROGRESS',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock console methods
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('checkTranscriptionStatus', () => {
    it('should do nothing when no pending notes exist', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([]);

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockPrismaClient.note.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { transcriptionStatus: 'PENDING' },
            { transcriptionStatus: 'IN_PROGRESS' }
          ],
          transcriptionJobId: { not: null }
        }
      });
      expect(mockAwsTranscribeService.getTranscriptionJobStatus).not.toHaveBeenCalled();
    });

    it('should process pending notes and update completed transcription', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([mockNote]);
      mockAwsTranscribeService.getTranscriptionJobStatus.mockResolvedValue({
        TranscriptionJob: {
          TranscriptionJobStatus: 'COMPLETED',
        },
      });
      mockAwsTranscribeService.getTranscriptionFromS3.mockResolvedValue(
        'This is the transcribed text'
      );

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockAwsTranscribeService.getTranscriptionJobStatus).toHaveBeenCalledWith('job-123');
      expect(mockAwsTranscribeService.getTranscriptionFromS3).toHaveBeenCalledWith('job-123');
      expect(mockPrismaClient.note.update).toHaveBeenCalledWith({
        where: { id: 'note-123' },
        data: {
          transcriptionStatus: 'COMPLETED',
          transcription: 'This is the transcribed text',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should update status to COMPLETED even when S3 fetch fails', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([mockNote]);
      mockAwsTranscribeService.getTranscriptionJobStatus.mockResolvedValue({
        TranscriptionJob: {
          TranscriptionJobStatus: 'COMPLETED',
        },
      });
      mockAwsTranscribeService.getTranscriptionFromS3.mockRejectedValue(
        new Error('S3 fetch failed')
      );

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockPrismaClient.note.update).toHaveBeenCalledWith({
        where: { id: 'note-123' },
        data: {
          transcriptionStatus: 'COMPLETED',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should update status to FAILED when transcription fails', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([mockNote]);
      mockAwsTranscribeService.getTranscriptionJobStatus.mockResolvedValue({
        TranscriptionJob: {
          TranscriptionJobStatus: 'FAILED',
        },
      });

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockPrismaClient.note.update).toHaveBeenCalledWith({
        where: { id: 'note-123' },
        data: {
          transcriptionStatus: 'FAILED',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should update timestamp for IN_PROGRESS status', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([mockNote]);
      mockAwsTranscribeService.getTranscriptionJobStatus.mockResolvedValue({
        TranscriptionJob: {
          TranscriptionJobStatus: 'IN_PROGRESS',
        },
      });

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockPrismaClient.note.update).toHaveBeenCalledWith({
        where: { id: 'note-123' },
        data: {
          transcriptionStatus: 'IN_PROGRESS',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should skip notes without transcriptionJobId', async () => {
      // Arrange
      const noteWithoutJobId = { ...mockNote, transcriptionJobId: null };
      mockPrismaClient.note.findMany.mockResolvedValue([noteWithoutJobId]);

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockAwsTranscribeService.getTranscriptionJobStatus).not.toHaveBeenCalled();
    });

    it('should continue processing other notes if one fails', async () => {
      // Arrange
      const note1 = { ...mockNote, id: 'note-1', transcriptionJobId: 'job-1' };
      const note2 = { ...mockNote, id: 'note-2', transcriptionJobId: 'job-2' };
      
      mockPrismaClient.note.findMany.mockResolvedValue([note1, note2]);
      
      // First note fails
      mockAwsTranscribeService.getTranscriptionJobStatus
        .mockRejectedValueOnce(new Error('AWS error'))
        .mockResolvedValueOnce({
          TranscriptionJob: {
            TranscriptionJobStatus: 'COMPLETED',
          },
        });
      
      mockAwsTranscribeService.getTranscriptionFromS3.mockResolvedValue('Transcription text');

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockAwsTranscribeService.getTranscriptionJobStatus).toHaveBeenCalledTimes(2);
      expect(mockPrismaClient.note.update).toHaveBeenCalledTimes(1); // Only for successful note
    });

    it('should handle database errors gracefully', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockRejectedValue(new Error('Database error'));

      // Act
      await checkTranscriptionStatus();

      // Assert
      expect(mockAwsTranscribeService.getTranscriptionJobStatus).not.toHaveBeenCalled();
    });
  });

  describe('startTranscriptionPolling', () => {
    it('should schedule cron job and run initial check', () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([]);

      // Act
      startTranscriptionPolling();

      // Assert
      expect(mockCronSchedule).toHaveBeenCalledWith('* * * * *', checkTranscriptionStatus);
    });
  });
});

