import { describe, it, expect, vi, beforeEach } from 'vitest';
import notesService from '../../src/services/notes.service';
import { api } from '../../src/lib/axios';
import type { Note, CreateNoteInput } from '../../src/types';

// Mock axios
vi.mock('../../src/lib/axios', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('NotesService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAllNotes', () => {
    it('should return all notes successfully', async () => {
      const mockNotes: Note[] = [
        {
          id: 'note-1',
          title: 'Medical Note 1',
          transcription: 'Patient reports headache',
          location: 's3://bucket/audio1.mp3',
          fileName: 'audio1.mp3',
          patientId: 'patient-1',
          transcriptionStatus: 'COMPLETED',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: 'note-2',
          title: 'Medical Note 2',
          transcription: 'Patient feels better',
          location: 's3://bucket/audio2.mp3',
          fileName: 'audio2.mp3',
          patientId: 'patient-1',
          transcriptionStatus: 'COMPLETED',
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
        },
      ];

      vi.mocked(api.get).mockResolvedValue({ data: mockNotes });

      const result = await notesService.getAllNotes();

      expect(result).toEqual(mockNotes);
      expect(api.get).toHaveBeenCalledWith('/notes');
      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no notes exist', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: [] });

      const result = await notesService.getAllNotes();

      expect(result).toEqual([]);
      expect(api.get).toHaveBeenCalledWith('/notes');
    });

    it('should throw error when API call fails', async () => {
      const error = new Error('Network error');
      vi.mocked(api.get).mockRejectedValue(error);

      await expect(notesService.getAllNotes()).rejects.toThrow('Network error');
    });
  });

  describe('getNotesByPatient', () => {
    it('should return notes for a specific patient', async () => {
      const patientId = 'patient-123';
      const mockNotes: Note[] = [
        {
          id: 'note-1',
          title: 'Medical Note',
          transcription: 'Patient reports symptoms',
          location: 's3://bucket/audio.mp3',
          fileName: 'audio.mp3',
          patientId: patientId,
          transcriptionStatus: 'COMPLETED',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
      ];

      vi.mocked(api.get).mockResolvedValue({ data: mockNotes });

      const result = await notesService.getNotesByPatient(patientId);

      expect(result).toEqual(mockNotes);
      expect(api.get).toHaveBeenCalledWith(`/patients/${patientId}/notes`);
      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when patient has no notes', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: [] });

      const result = await notesService.getNotesByPatient('patient-123');

      expect(result).toEqual([]);
      expect(api.get).toHaveBeenCalledWith('/patients/patient-123/notes');
    });
  });

  describe('getNoteById', () => {
    it('should return note by id successfully', async () => {
      const mockNote: Note = {
        id: 'note-123',
        title: 'Medical Note',
        transcription: 'Patient reports headache',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        transcriptionStatus: 'COMPLETED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(api.get).mockResolvedValue({ data: mockNote });

      const result = await notesService.getNoteById('note-123');

      expect(result).toEqual(mockNote);
      expect(api.get).toHaveBeenCalledWith('/notes/note-123');
      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('should throw error when note not found', async () => {
      const error = new Error('Not Found');
      vi.mocked(api.get).mockRejectedValue(error);

      await expect(notesService.getNoteById('non-existent')).rejects.toThrow('Not Found');
    });
  });

  describe('createNote', () => {
    it('should create note successfully with audio file', async () => {
      const mockNote: Note = {
        id: 'note-123',
        title: 'New Medical Note',
        transcription: '',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        transcriptionStatus: 'PENDING',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const audioFile = new File(['audio content'], 'audio.mp3', { type: 'audio/mpeg' });
      const createNoteInput: CreateNoteInput = {
        title: 'New Medical Note',
        patientId: 'patient-123',
        audio: audioFile,
      };

      vi.mocked(api.post).mockResolvedValue({ data: mockNote });

      const result = await notesService.createNote(createNoteInput);

      expect(result).toEqual(mockNote);
      expect(api.post).toHaveBeenCalledTimes(1);
      const callArgs = vi.mocked(api.post).mock.calls[0];
      expect(callArgs[0]).toBe('/notes');
      expect(callArgs[1]).toBeInstanceOf(FormData);
      expect(callArgs[2]?.headers?.['Content-Type']).toBe('multipart/form-data');
    });

    it('should create note with transcription if provided', async () => {
      const mockNote: Note = {
        id: 'note-123',
        title: 'New Medical Note',
        transcription: 'Patient reports symptoms',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-123',
        transcriptionStatus: 'COMPLETED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const audioFile = new File(['audio content'], 'audio.mp3', { type: 'audio/mpeg' });
      const createNoteInput: CreateNoteInput = {
        title: 'New Medical Note',
        patientId: 'patient-123',
        audio: audioFile,
        transcription: 'Patient reports symptoms',
      };

      vi.mocked(api.post).mockResolvedValue({ data: mockNote });

      const result = await notesService.createNote(createNoteInput);

      expect(result).toEqual(mockNote);
      expect(api.post).toHaveBeenCalledTimes(1);
    });

    it('should throw error when creation fails', async () => {
      const audioFile = new File(['audio content'], 'audio.mp3', { type: 'audio/mpeg' });
      const createNoteInput: CreateNoteInput = {
        title: 'New Medical Note',
        patientId: 'patient-123',
        audio: audioFile,
      };

      const error = new Error('Failed to create note');
      vi.mocked(api.post).mockRejectedValue(error);

      await expect(notesService.createNote(createNoteInput)).rejects.toThrow('Failed to create note');
    });
  });
});
