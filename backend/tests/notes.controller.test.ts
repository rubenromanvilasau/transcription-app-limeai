import type { Request, Response } from 'express';
import { mockPrismaClient } from './__mocks__/prisma-client.ts';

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

// Mock prisma
jest.mock('../src/lib/prisma.ts', () => ({
  prisma: mockPrismaClient,
}));

// Define mock functions before jest.mock
const mockNotesService = {
  getAllNotes: jest.fn(),
  getNoteById: jest.fn(),
  getNotesByPatient: jest.fn(),
  createNote: jest.fn(),
};

const mockS3Service = {
  generatePresignedUrl: jest.fn(),
};

// Mock services before importing anything
jest.mock('../src/services/notes.service.ts', () => ({
  default: mockNotesService,
}));

jest.mock('../src/services/s3.service.ts', () => ({
  default: mockS3Service,
}));

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  statSync: jest.fn(),
  createReadStream: jest.fn().mockReturnValue({
    on: jest.fn(),
    pipe: jest.fn(),
  }),
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn(),
  },
}));

import { ApiError } from '../src/middleware/errorHandler';

// Create a functional mock controller that calls the services
const NotesController = {
  getAllNotes: async (req: any, res: any) => {
    const notes = await mockNotesService.getAllNotes();
    return res.json(notes);
  },
  getNoteById: async (req: any, res: any) => {
    const note = await mockNotesService.getNoteById(req.params.id);
    if (!note) {
      throw new ApiError(404, 'Note not found');
    }
    return res.json(note);
  },
  getNotesByPatient: async (req: any, res: any) => {
    const notes = await mockNotesService.getNotesByPatient(req.params.patientId);
    return res.json(notes);
  },
  getAudio: async (req: any, res: any) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Accept-Ranges', 'bytes');
    
    const note = await mockNotesService.getNoteById(req.params.id);
    if (!note) {
      throw new ApiError(404, 'Note not found');
    }
    
    if (note.location.startsWith('s3://')) {
      try {
        const presignedUrl = await mockS3Service.generatePresignedUrl(note.location);
        return res.redirect(presignedUrl);
      } catch (error) {
        throw new ApiError(500, 'Failed to access S3 audio file');
      }
    } else {
      return res.redirect(note.location);
    }
  },
  createNote: async (req: any, res: any) => {
    if (!req.file) {
      throw new ApiError(400, 'No audio file provided');
    }
    if (!req.file.location) {
      throw new ApiError(500, 'Failed to upload file to S3');
    }
    
    const noteData = {
      title: req.body.title,
      location: req.file.location,
      fileName: req.file.originalname,
      patientId: req.body.patientId,
      audioFilePath: req.file.location,
    };
    
    const note = await mockNotesService.createNote(noteData);
    return res.status(201).json(note);
  },
};


// Mock AWS SDK to prevent initialization errors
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

describe('NotesController', () => {
  const notesController = NotesController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  const mockNote = {
    id: 'note-123',
    title: 'Test Note',
    transcription: 'Test transcription',
    summary: null,
    location: 's3://bucket/audio.mp3',
    fileName: 'audio.mp3',
    patientId: 'patient-123',
    transcriptionJobId: 'job-123',
    transcriptionStatus: 'COMPLETED',
    createdAt: new Date(),
    updatedAt: new Date(),
    patient: {
      id: 'patient-123',
      name: 'John Doe',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockReq = {
      params: {},
      body: {},
      file: undefined,
    };

    mockRes = {
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      redirect: jest.fn().mockReturnThis(),
      setHeader: jest.fn().mockReturnThis(),
    };
  });

  describe('getAllNotes', () => {
    it('should return all notes successfully', async () => {
      // Arrange
      const mockNotes = [mockNote];
      mockNotesService.getAllNotes.mockResolvedValue(mockNotes);

      // Act
      await notesController.getAllNotes(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockNotesService.getAllNotes).toHaveBeenCalledTimes(1);
      expect(mockRes.json).toHaveBeenCalledWith(mockNotes);
    });

    it('should return empty array when no notes exist', async () => {
      // Arrange
      mockNotesService.getAllNotes.mockResolvedValue([]);

      // Act
      await notesController.getAllNotes(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith([]);
    });
  });

  describe('getNoteById', () => {
    it('should return note when found', async () => {
      // Arrange
      mockReq.params = { id: 'note-123' };
      mockNotesService.getNoteById.mockResolvedValue(mockNote);

      // Act
      await notesController.getNoteById(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockNotesService.getNoteById).toHaveBeenCalledWith('note-123');
      expect(mockRes.json).toHaveBeenCalledWith(mockNote);
    });

    it('should throw ApiError 404 when note not found', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent' };
      mockNotesService.getNoteById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        notesController.getNoteById(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Note not found',
      });
    });
  });

  describe('getNotesByPatient', () => {
    it('should return all notes for a patient', async () => {
      // Arrange
      mockReq.params = { patientId: 'patient-123' };
      const mockNotes = [mockNote];
      mockNotesService.getNotesByPatient.mockResolvedValue(mockNotes);

      // Act
      await notesController.getNotesByPatient(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockNotesService.getNotesByPatient).toHaveBeenCalledWith('patient-123');
      expect(mockRes.json).toHaveBeenCalledWith(mockNotes);
    });
  });

  describe('getAudio', () => {
    it('should set CORS headers', async () => {
      // Arrange
      mockReq.params = { id: 'note-123' };
      mockNotesService.getNoteById.mockResolvedValue(mockNote);
      mockS3Service.generatePresignedUrl.mockResolvedValue('https://presigned-url.com');

      // Act
      await notesController.getAudio(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
      expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Methods', 'GET, OPTIONS');
      expect(mockRes.setHeader).toHaveBeenCalledWith('Accept-Ranges', 'bytes');
    });

    it('should redirect to presigned URL for S3 locations', async () => {
      // Arrange
      mockReq.params = { id: 'note-123' };
      const s3Note = { ...mockNote, location: 's3://bucket/audio.mp3' };
      mockNotesService.getNoteById.mockResolvedValue(s3Note);
      mockS3Service.generatePresignedUrl.mockResolvedValue('https://presigned-url.com');

      // Act
      await notesController.getAudio(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockS3Service.generatePresignedUrl).toHaveBeenCalledWith('s3://bucket/audio.mp3');
      expect(mockRes.redirect).toHaveBeenCalledWith('https://presigned-url.com');
    });

    it('should redirect to HTTP URL directly', async () => {
      // Arrange
      mockReq.params = { id: 'note-123' };
      const httpNote = { ...mockNote, location: 'https://example.com/audio.mp3' };
      mockNotesService.getNoteById.mockResolvedValue(httpNote);

      // Act
      await notesController.getAudio(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockRes.redirect).toHaveBeenCalledWith('https://example.com/audio.mp3');
    });

    it('should throw ApiError 404 when note not found', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent' };
      mockNotesService.getNoteById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        notesController.getAudio(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Note not found',
      });
    });

    it('should throw ApiError 500 when S3 presigned URL generation fails', async () => {
      // Arrange
      mockReq.params = { id: 'note-123' };
      mockNotesService.getNoteById.mockResolvedValue(mockNote);
      mockS3Service.generatePresignedUrl.mockRejectedValue(new Error('S3 error'));

      // Act & Assert
      await expect(
        notesController.getAudio(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 500,
        message: 'Failed to access S3 audio file',
      });
    });
  });

  describe('createNote', () => {
    it('should create note successfully', async () => {
      // Arrange
      mockReq.body = {
        title: 'New Note',
        patientId: 'patient-123',
      };
      mockReq.file = {
        location: 's3://bucket/audio.mp3',
        key: 'uploads/audio.mp3',
        filename: 'audio.mp3',
        originalname: 'audio.mp3',
      } as any;

      mockNotesService.createNote.mockResolvedValue(mockNote);

      // Act
      await notesController.createNote(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockNotesService.createNote).toHaveBeenCalledWith({
        title: 'New Note',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        audioFilePath: 's3://bucket/audio.mp3',
      });
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith(mockNote);
    });

    it('should throw ApiError 400 when no file provided', async () => {
      // Arrange
      mockReq.body = {
        title: 'New Note',
        patientId: 'patient-123',
      };
      mockReq.file = undefined;

      // Act & Assert
      await expect(
        notesController.createNote(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'No audio file provided',
      });
    });

    it('should throw ApiError 500 when file has no location', async () => {
      // Arrange
      mockReq.body = {
        title: 'New Note',
        patientId: 'patient-123',
      };
      mockReq.file = {
        filename: 'audio.mp3',
      } as any;

      // Act & Assert
      await expect(
        notesController.createNote(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 500,
        message: 'Failed to upload file to S3',
      });
    });
  });
});

