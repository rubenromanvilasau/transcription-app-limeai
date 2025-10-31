  import { describe, expect, it, vi } from 'vitest';
  import { render, screen } from '@testing-library/react';
import NotesListTable from '../../src/components/NotesListTable';
import type { Note } from '../../src/types';

vi.mock('../../src/components/TranscriptionDetailModal', () => ({
  default: ({ isOpen, onClose, note }: any) =>
    isOpen ? (
      <div data-testid="detail-modal">
        <button onClick={onClose}>Close</button>
        <div>{note?.title}</div>
      </div>
    ) : null,
}));

describe('NotesListTable', () => {
  const mockNotes: Array<Note> = [
    {
      id: 'note-1',
      title: 'First Note',
      transcription: 'This is a test transcription.',
      location: 's3://bucket/audio1.mp3',
      fileName: 'audio1.mp3',
      patientId: 'patient-1',
      transcriptionStatus: 'COMPLETED',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'note-2',
      title: 'Second Note',
      transcription: 'Another transcription.',
      location: 's3://bucket/audio2.mp3',
      fileName: 'audio2.mp3',
      patientId: 'patient-2',
      transcriptionStatus: 'IN_PROGRESS',
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z',
    },
  ];

  it('should render table header', () => {
    render(<NotesListTable notes={mockNotes} loading={false} error="" />);

    expect(screen.getByText('All Medical Notes')).toBeInTheDocument();
  });

  it('should render notes when not loading and no error', () => {
    render(<NotesListTable notes={mockNotes} loading={false} error="" />);

    expect(screen.getByText('First Note')).toBeInTheDocument();
    expect(screen.getByText('Second Note')).toBeInTheDocument();
  });

  it('should show loading spinner when loading', () => {
    render(<NotesListTable notes={[]} loading={true} error="" />);

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should show error message when error exists', () => {
    render(<NotesListTable notes={[]} loading={false} error="Failed to load notes" />);

    expect(screen.getByText('Failed to load notes')).toBeInTheDocument();
  });

  it('should show empty state when no notes', () => {
    render(<NotesListTable notes={[]} loading={false} error="" />);

    expect(screen.getByText('No notes found')).toBeInTheDocument();
  });

  it('should render status badges correctly', () => {
    render(<NotesListTable notes={mockNotes} loading={false} error="" />);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Transcribing...')).toBeInTheDocument();
  });

  it('should display transcription preview', () => {
    render(<NotesListTable notes={mockNotes} loading={false} error="" />);

    expect(screen.getByText('This is a test transcription.')).toBeInTheDocument();
    expect(screen.getByText('Another transcription.')).toBeInTheDocument();
  });
});


