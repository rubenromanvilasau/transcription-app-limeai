import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TranscriptionDetailModal from '../../src/components/TranscriptionDetailModal';
import type { Note } from '../../src/types';

vi.mock('../../src/hooks/useTranscriptionPolling', () => ({
  useTranscriptionPolling: vi.fn(() => ({
    status: 'COMPLETED' as const,
    transcription: 'Test transcription text',
    isPolling: false,
  })),
}));

describe('TranscriptionDetailModal', () => {
  const mockNote: Note = {
    id: 'note-123',
    title: 'Test Note',
    transcription: 'Test transcription text',
    location: 's3://bucket/audio.mp3',
    fileName: 'test-audio.mp3',
    patientId: 'patient-123',
    transcriptionStatus: 'COMPLETED',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  it('should not render when isOpen is false', () => {
    render(
      <TranscriptionDetailModal
        isOpen={false}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.queryByText('Test Note')).not.toBeInTheDocument();
  });

  it('should not render when note is null', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={null}
      />
    );

    expect(screen.queryByText('Test Note')).not.toBeInTheDocument();
  });

  it('should render modal when isOpen is true and note exists', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.getByText('Test Note')).toBeInTheDocument();
  });

  it('should render note title', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.getByText('Test Note')).toBeInTheDocument();
  });

  it('should render transcription text', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.getByText('Test transcription text')).toBeInTheDocument();
  });

  it('should render file name', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.getByText('test-audio.mp3')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={onClose}
        note={mockNote}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close/i });
    await user.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should render audio player', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    const audioElement = document.querySelector('audio');
    expect(audioElement).toBeInTheDocument();
  });

  it('should display status badge', () => {
    render(
      <TranscriptionDetailModal
        isOpen={true}
        onClose={vi.fn()}
        note={mockNote}
      />
    );

    expect(screen.getByText(/Completed|In Progress|Pending|Failed/i)).toBeInTheDocument();
  });
});

