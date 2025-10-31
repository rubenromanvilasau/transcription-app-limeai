import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TranscriptionList from '../../src/components/TranscriptionList';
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

describe('TranscriptionList', () => {
  const mockNotes: Array<Note> = [
    {
      id: 'note-1',
      title: 'First Transcription',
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
      title: 'Second Transcription',
      transcription: 'Another transcription.',
      location: 's3://bucket/audio2.mp3',
      fileName: 'audio2.mp3',
      patientId: 'patient-2',
      transcriptionStatus: 'IN_PROGRESS',
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z',
    },
  ];

  it('should render header with title', () => {
    render(<TranscriptionList notes={mockNotes} onCreateNew={vi.fn()} />);

    expect(screen.getByText('Medical Transcriptions')).toBeInTheDocument();
  });

  it('should display transcription count', () => {
    render(<TranscriptionList notes={mockNotes} onCreateNew={vi.fn()} />);

    expect(screen.getByText('2 transcriptions available')).toBeInTheDocument();
  });

  it('should display singular form for one transcription', () => {
    const singleNote = [mockNotes[0]];

    render(<TranscriptionList notes={singleNote} onCreateNew={vi.fn()} />);

    expect(screen.getByText('1 transcription available')).toBeInTheDocument();
  });

  it('should render empty state when no transcriptions', () => {
    render(<TranscriptionList notes={[]} onCreateNew={vi.fn()} />);

    expect(screen.getByText('No transcriptions yet')).toBeInTheDocument();
    expect(screen.getByText(/Start by creating a new medical transcription/)).toBeInTheDocument();
  });

  it('should call onCreateNew when "New Transcription" button is clicked', async () => {
    const onCreateNew = vi.fn();
    const user = userEvent.setup();
    render(<TranscriptionList notes={mockNotes} onCreateNew={onCreateNew} />);

    await user.click(screen.getByText('New Transcription'));

    expect(onCreateNew).toHaveBeenCalledTimes(1);
  });

  it('should call onCreateNew when "Create First Transcription" button is clicked', async () => {
    const onCreateNew = vi.fn();
    const user = userEvent.setup();
    render(<TranscriptionList notes={[]} onCreateNew={onCreateNew} />);

    await user.click(screen.getByText('Create First Transcription'));

    expect(onCreateNew).toHaveBeenCalledTimes(1);
  });

  it('should render status badges correctly', () => {
    render(<TranscriptionList notes={mockNotes} onCreateNew={vi.fn()} />);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Transcribing...')).toBeInTheDocument();
  });

  it('should render transcription text when available', () => {
    render(<TranscriptionList notes={mockNotes} onCreateNew={vi.fn()} />);

    expect(screen.getByText('This is a test transcription.')).toBeInTheDocument();
    expect(screen.getByText('Another transcription.')).toBeInTheDocument();
  });

  it('should render file names', () => {
    render(<TranscriptionList notes={mockNotes} onCreateNew={vi.fn()} />);

    expect(screen.getByText('audio1.mp3')).toBeInTheDocument();
    expect(screen.getByText('audio2.mp3')).toBeInTheDocument();
  });
});

