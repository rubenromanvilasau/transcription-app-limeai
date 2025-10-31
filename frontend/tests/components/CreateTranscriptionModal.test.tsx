import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CreateTranscriptionModal from '../../src/components/CreateTranscriptionModal';
import notesService from '../../src/services/notes.service';
import { getErrorMessage } from '../../src/lib/axios';

// Import mocks BEFORE the component
vi.mock('../../src/services/notes.service', () => ({
  default: {
    createNote: vi.fn(),
  },
}));

vi.mock('../../src/lib/axios', () => ({
  getErrorMessage: vi.fn((err) => err?.message || 'An error occurred'),
}));

describe('CreateTranscriptionModal', () => {
  const mockProps = {
    isOpen: true,
    onClose: vi.fn(),
    patientId: 'patient-123',
    onSuccess: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render modal when isOpen is true', () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    expect(screen.getByText('New Transcription')).toBeInTheDocument();
  });

  it('should not render modal when isOpen is false', () => {
    render(<CreateTranscriptionModal {...mockProps} isOpen={false} />);
    expect(screen.queryByText('New Transcription')).not.toBeInTheDocument();
  });

  it('should render title input field', () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    expect(screen.getByLabelText(/Title/i)).toBeInTheDocument();
  });

  it('should render audio file upload field', () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    expect(screen.getByText(/Click to upload audio file/i)).toBeInTheDocument();
  });

  it('should render cancel button', () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('should render submit button', () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    expect(screen.getByRole('button', { name: /create transcription/i })).toBeInTheDocument();
  });

  it('should call onClose when cancel button is clicked', async () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    
    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await userEvent.click(cancelButton);

    await waitFor(() => {
      expect(mockProps.onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('should call onClose when close button is clicked', async () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    
    const closeButton = screen.getByRole('button', { name: /close/i });
    await userEvent.click(closeButton);

    await waitFor(() => {
      expect(mockProps.onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('should show error when title is empty on form submission', async () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    
    const form = screen.getByRole('button', { name: /create transcription/i }).closest('form');
    expect(form).toBeInTheDocument();

    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByText(/Title is required/i)).toBeInTheDocument();
    });
  });

  it('should show error when audio file is not selected', async () => {
    render(<CreateTranscriptionModal {...mockProps} />);
    
    const titleInput = screen.getByLabelText(/Title/i);
    await userEvent.type(titleInput, 'Test Note');
    
    const form = screen.getByRole('button', { name: /create transcription/i }).closest('form');
    fireEvent.submit(form!);

    await waitFor(() => {
      expect(screen.getByText(/Audio file is required/i)).toBeInTheDocument();
    });
  });

  it('should display selected file name after file upload', async () => {
    const user = userEvent.setup();
    render(<CreateTranscriptionModal {...mockProps} />);
    
    const file = new File(['audio content'], 'test-audio.mp3', { type: 'audio/mpeg' });
    const fileInput = (screen.getByLabelText(/Audio File/i).closest('label')?.querySelector('input[type="file"]') || 
                      document.querySelector('input[type="file"][id="audio-upload"]')) as HTMLInputElement;
    
    expect(fileInput).toBeTruthy();
    
    // Use userEvent.upload which properly handles FileList for react-hook-form
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText('test-audio.mp3')).toBeInTheDocument();
    });
  });

  it('should submit form with valid data and call onSuccess', async () => {
    const mockNote = {
      id: 'note-123',
      title: 'Test Note',
      transcription: '',
      location: 's3://bucket/audio.mp3',
      fileName: 'test-audio.mp3',
      patientId: 'patient-123',
      transcriptionStatus: 'PENDING' as const,
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    };

    vi.mocked(notesService.createNote).mockResolvedValue(mockNote);

    const user = userEvent.setup();
    render(<CreateTranscriptionModal {...mockProps} />);

    const titleInput = screen.getByLabelText(/Title/i);
    await user.type(titleInput, 'Test Note');

    const file = new File(['audio content'], 'test-audio.mp3', { type: 'audio/mpeg' });
    const fileInput = (screen.getByLabelText(/Audio File/i).closest('label')?.querySelector('input[type="file"]') || 
                      document.querySelector('input[type="file"][id="audio-upload"]')) as HTMLInputElement;
    
    expect(fileInput).toBeTruthy();
    
    // Use userEvent.upload which properly handles FileList for react-hook-form
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText('test-audio.mp3')).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /create transcription/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(notesService.createNote).toHaveBeenCalledWith({
        title: 'Test Note',
        patientId: 'patient-123',
        audio: file,
      });
    }, { timeout: 3000 });

    await waitFor(() => {
      expect(mockProps.onSuccess).toHaveBeenCalled();
      expect(mockProps.onClose).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('should display loading state during submission', async () => {
    vi.mocked(notesService.createNote).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({} as any), 100))
    );

    const user = userEvent.setup();
    render(<CreateTranscriptionModal {...mockProps} />);

    const titleInput = screen.getByLabelText(/Title/i);
    await user.type(titleInput, 'Test Note');

    const file = new File(['audio content'], 'test-audio.mp3', { type: 'audio/mpeg' });
    const fileInput = (screen.getByLabelText(/Audio File/i).closest('label')?.querySelector('input[type="file"]') || 
                      document.querySelector('input[type="file"][id="audio-upload"]')) as HTMLInputElement;
    
    expect(fileInput).toBeTruthy();
    
    // Use userEvent.upload which properly handles FileList for react-hook-form
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText('test-audio.mp3')).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /create transcription/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Creating...')).toBeInTheDocument();
    }, { timeout: 2000 });
  });

  it('should display error message when submission fails', async () => {
    const error = new Error('Upload failed');
    vi.mocked(notesService.createNote).mockRejectedValue(error);
    vi.mocked(getErrorMessage).mockReturnValue('Upload failed');

    const user = userEvent.setup();
    render(<CreateTranscriptionModal {...mockProps} />);

    const titleInput = screen.getByLabelText(/Title/i);
    await user.type(titleInput, 'Test Note');

    const file = new File(['audio content'], 'test-audio.mp3', { type: 'audio/mpeg' });
    const fileInput = (screen.getByLabelText(/Audio File/i).closest('label')?.querySelector('input[type="file"]') || 
                      document.querySelector('input[type="file"][id="audio-upload"]')) as HTMLInputElement;
    
    expect(fileInput).toBeTruthy();
    
    // Use userEvent.upload which properly handles FileList for react-hook-form
    await user.upload(fileInput, file);

    await waitFor(() => {
      expect(screen.getByText('test-audio.mp3')).toBeInTheDocument();
    });

    const submitButton = screen.getByRole('button', { name: /create transcription/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Upload failed')).toBeInTheDocument();
    }, { timeout: 3000 });
  });
});
