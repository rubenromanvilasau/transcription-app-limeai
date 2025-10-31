import { describe, expect, it } from 'vitest';
import { getPreview, getStatusColor, getStatusLabel } from '../../src/utils/note';
import type { Note } from '../../src/types';

describe('note utilities', () => {
  describe('getPreview', () => {
    it('should return full text if shorter than maxLength', () => {
      const note: Note = {
        id: 'note-1',
        title: 'Test Note',
        transcription: 'Short text',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-1',
        transcriptionStatus: 'COMPLETED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const result = getPreview(note, 150);

      expect(result).toBe('Short text');
    });

    it('should truncate text longer than maxLength', () => {
      const longText = 'A'.repeat(200);
      const note: Note = {
        id: 'note-1',
        title: 'Test Note',
        transcription: longText,
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-1',
        transcriptionStatus: 'COMPLETED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const result = getPreview(note, 150);

      expect(result).toHaveLength(153); // 150 + '...'
      expect(result.endsWith('...')).toBe(true);
    });

    it('should use custom maxLength', () => {
      const text = 'A'.repeat(100);
      const note: Note = {
        id: 'note-1',
        title: 'Test Note',
        transcription: text,
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-1',
        transcriptionStatus: 'COMPLETED',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const result = getPreview(note, 50);

      expect(result).toHaveLength(53); // 50 + '...'
      expect(result.endsWith('...')).toBe(true);
    });

    it('should return message when transcription is empty', () => {
      const note: Note = {
        id: 'note-1',
        title: 'Test Note',
        transcription: '',
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-1',
        transcriptionStatus: 'PENDING',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const result = getPreview(note);

      expect(result).toBe('No transcription available');
    });

    it('should return message when transcription is undefined', () => {
      const note: Note = {
        id: 'note-1',
        title: 'Test Note',
        transcription: undefined as any,
        location: 's3://bucket/audio.mp3',
        fileName: 'audio.mp3',
        patientId: 'patient-1',
        transcriptionStatus: 'PENDING',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      const result = getPreview(note);

      expect(result).toBe('No transcription available');
    });
  });

  describe('getStatusLabel', () => {
    it('should return correct label for PENDING', () => {
      const result = getStatusLabel('PENDING');

      expect(result).toBe('Pending');
    });

    it('should return correct label for IN_PROGRESS', () => {
      const result = getStatusLabel('IN_PROGRESS');

      expect(result).toBe('Transcribing...');
    });

    it('should return correct label for COMPLETED', () => {
      const result = getStatusLabel('COMPLETED');

      expect(result).toBe('Completed');
    });

    it('should return correct label for FAILED', () => {
      const result = getStatusLabel('FAILED');

      expect(result).toBe('Failed');
    });

    it('should return "Unknown" for undefined status', () => {
      const result = getStatusLabel(undefined);

      expect(result).toBe('Unknown');
    });
  });

  describe('getStatusColor', () => {
    it('should return correct color classes for PENDING', () => {
      const result = getStatusColor('PENDING');

      expect(result).toBe('bg-yellow-100 text-yellow-800');
    });

    it('should return correct color classes for IN_PROGRESS', () => {
      const result = getStatusColor('IN_PROGRESS');

      expect(result).toBe('bg-blue-100 text-blue-800');
    });

    it('should return correct color classes for COMPLETED', () => {
      const result = getStatusColor('COMPLETED');

      expect(result).toBe('bg-green-100 text-green-800');
    });

    it('should return correct color classes for FAILED', () => {
      const result = getStatusColor('FAILED');

      expect(result).toBe('bg-red-100 text-red-800');
    });

    it('should return default color classes for undefined status', () => {
      const result = getStatusColor(undefined);

      expect(result).toBe('bg-gray-100 text-gray-800');
    });
  });
});

