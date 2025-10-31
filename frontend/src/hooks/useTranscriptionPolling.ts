import { useCallback, useEffect, useState } from 'react';
import notesService from '../services/notes.service';
import type { Note } from '../types';

interface UseTranscriptionPollingProps {
  noteId: string;
  enabled?: boolean;
  onStatusChange?: (status: Note['transcriptionStatus']) => void;
  pollInterval?: number; // in milliseconds, default 5000ms (5 seconds)
}

export function useTranscriptionPolling({
  noteId,
  enabled = true,
  onStatusChange,
  pollInterval = 5000,
}: UseTranscriptionPollingProps) {
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  const fetchNoteStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const updatedNote = await notesService.getNoteById(noteId);
      setNote(updatedNote);

      // Call the callback if status changed
      if (onStatusChange) {
        onStatusChange(updatedNote.transcriptionStatus);
      }

      // Stop polling if transcription is completed or failed
      if (
        updatedNote.transcriptionStatus === 'COMPLETED' ||
        updatedNote.transcriptionStatus === 'FAILED'
      ) {
        setIsPolling(false);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch note status';
      setError(message);
      console.error('[useTranscriptionPolling] Error:', err);
    } finally {
      setLoading(false);
    }
  }, [noteId, onStatusChange]);

  useEffect(() => {
    if (!enabled || !noteId) return;

    setIsPolling(true);

    fetchNoteStatus();

    const interval = setInterval(() => fetchNoteStatus(), pollInterval);

    return () => clearInterval(interval);
  }, [enabled, noteId, pollInterval, fetchNoteStatus]);

  return {
    note,
    loading,
    error,
    isPolling,
    status: note?.transcriptionStatus,
    transcription: note?.transcription,
    refetch: fetchNoteStatus,
  };
}
