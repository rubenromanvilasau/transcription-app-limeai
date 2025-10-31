import type { Note, Patient } from '@prisma/client';
import { mockPrismaClient } from './__mocks__/prisma-client.ts';
import NotesService from '../src/services/notes.service';
import AwsTranscribeService from '../src/services/aws-transcribe.service';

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

const mockAwsTranscribeService = AwsTranscribeService as jest.Mocked<typeof AwsTranscribeService>;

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

describe('NotesService', () => {
  const notesService = NotesService;

  const mockNote: Note = {
    id: 'note-123',
    title: 'Medical Note',
    transcription: 'Patient reports headache',
    summary: null,
    location: 's3://bucket/audio.mp3',
    fileName: 'audio.mp3',
    patientId: 'patient-123',
    transcriptionJobId: 'job-123',
    transcriptionStatus: 'COMPLETED',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockPatient: Patient = {
    id: 'patient-123',
    name: 'John Doe',
    dateOfBirth: new Date('1990-01-01'),
    email: 'john@example.com',
    phone: '555-0100',
    address: '123 Main St',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Silenciar console.error y console.log durante los tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaurar console después de cada test
    jest.restoreAllMocks();
  });

  describe('getAllNotes', () => {
    it('should return all notes with patient data', async () => {
      // Arrange
      const mockNotes = [
        { ...mockNote, patient: mockPatient },
      ];
      mockPrismaClient.note.findMany.mockResolvedValue(mockNotes);

      // Act
      const result = await notesService.getAllNotes();

      // Assert
      expect(result).toEqual(mockNotes);
      expect(mockPrismaClient.note.findMany).toHaveBeenCalledWith({
        include: { patient: true },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return empty array when no notes exist', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([]);

      // Act
      const result = await notesService.getAllNotes();

      // Assert
      expect(result).toEqual([]);
    });

    it('should throw error when database fails', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(notesService.getAllNotes()).rejects.toThrow('DB error');
    });
  });

  describe('getNoteById', () => {
    it('should return note with patient when found', async () => {
      // Arrange
      const noteWithPatient = { ...mockNote, patient: mockPatient };
      mockPrismaClient.note.findUnique.mockResolvedValue(noteWithPatient);

      // Act
      const result = await notesService.getNoteById('note-123');

      // Assert
      expect(result).toEqual(noteWithPatient);
      expect(mockPrismaClient.note.findUnique).toHaveBeenCalledWith({
        where: { id: 'note-123' },
        include: { patient: true },
      });
    });

    it('should return null when note not found', async () => {
      // Arrange
      mockPrismaClient.note.findUnique.mockResolvedValue(null);

      // Act
      const result = await notesService.getNoteById('non-existent');

      // Assert
      expect(result).toBeNull();
    });

    it('should throw error when database fails', async () => {
      // Arrange
      mockPrismaClient.note.findUnique.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(notesService.getNoteById('note-123')).rejects.toThrow('DB error');
    });
  });

  describe('getNotesByPatient', () => {
    it('should return all notes for a patient', async () => {
      // Arrange
      const mockNotes = [
        { ...mockNote, patient: mockPatient },
      ];
      mockPrismaClient.note.findMany.mockResolvedValue(mockNotes);

      // Act
      const result = await notesService.getNotesByPatient('patient-123');

      // Assert
      expect(result).toEqual(mockNotes);
      expect(mockPrismaClient.note.findMany).toHaveBeenCalledWith({
        where: { patientId: 'patient-123' },
        include: { patient: true },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('should return empty array when patient has no notes', async () => {
      // Arrange
      mockPrismaClient.note.findMany.mockResolvedValue([]);

      // Act
      const result = await notesService.getNotesByPatient('patient-123');

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe('createNote', () => {
    it('should create note with audio processing', async () => {
      // Arrange
      const noteData = {
        title: 'Test Note',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        audioFilePath: '/tmp/audio.mp3',
      };

      const transcriptionResult = {
        jobId: 'job-123',
        s3Url: 's3://bucket/audio.mp3',
        status: 'PENDING',
      };

      mockAwsTranscribeService.processAudioFile.mockResolvedValue(transcriptionResult);
      mockPrismaClient.note.create.mockResolvedValue({ ...mockNote, patient: mockPatient });

      // Act
      const result = await notesService.createNote(noteData);

      // Assert
      expect(mockAwsTranscribeService.processAudioFile).toHaveBeenCalledWith(
        '/tmp/audio.mp3',
        'audio.mp3'
      );
      expect(mockPrismaClient.note.create).toHaveBeenCalledWith({
        data: {
          title: 'Test Note',
          transcription: '',
          location: 's3://bucket/audio.mp3',
          fileName: 'audio.mp3',
          patientId: 'patient-123',
          transcriptionJobId: 'job-123',
          transcriptionStatus: 'PENDING',
        },
        include: { patient: true },
      });
      expect(result).toEqual({ ...mockNote, patient: mockPatient });
    });

    it('should create note without audio processing when no audioFilePath', async () => {
      // Arrange
      const noteData = {
        title: 'Test Note',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
      };

      mockPrismaClient.note.create.mockResolvedValue({ ...mockNote, patient: mockPatient });

      // Act
      const result = await notesService.createNote(noteData);

      // Assert
      expect(mockAwsTranscribeService.processAudioFile).not.toHaveBeenCalled();
      expect(mockPrismaClient.note.create).toHaveBeenCalledWith({
        data: {
          title: 'Test Note',
          transcription: '',
          location: 's3://bucket/audio.mp3',
          fileName: 'audio.mp3',
          patientId: 'patient-123',
          transcriptionJobId: '',
          transcriptionStatus: 'PENDING',
        },
        include: { patient: true },
      });
    });

    it('should throw error when AWS Transcribe fails', async () => {
      // Arrange
      const noteData = {
        title: 'Test Note',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        audioFilePath: '/tmp/audio.mp3',
      };

      mockAwsTranscribeService.processAudioFile.mockRejectedValue(
        new Error('AWS Transcribe error')
      );

      // Act & Assert
      await expect(notesService.createNote(noteData)).rejects.toThrow('AWS Transcribe error');
    });

    it('should throw error when database fails', async () => {
      // Arrange
      const noteData = {
        title: 'Test Note',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
      };

      mockPrismaClient.note.create.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(notesService.createNote(noteData)).rejects.toThrow('DB error');
    });
  });
});

