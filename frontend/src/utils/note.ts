import type { Note } from '../types';

/**
 * Gets a preview of the transcription text
 * @param note - Note object
 * @param maxLength - Maximum length of the preview (default: 150)
 * @returns Preview text with ellipsis if truncated
 */
export function getPreview(note: Note, maxLength: number = 150): string {
  if (!note.transcription) {
    return 'No transcription available';
  }
  if (note.transcription.length <= maxLength) {
    return note.transcription;
  }
  return note.transcription.slice(0, maxLength) + '...';
}

/**
 * Gets the label for a transcription status
 * @param status - Transcription status
 * @returns Human-readable label
 */
export function getStatusLabel(
  status?: Note['transcriptionStatus']
): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'IN_PROGRESS':
      return 'Transcribing...';
    case 'COMPLETED':
      return 'Completed';
    case 'FAILED':
      return 'Failed';
    default:
      return 'Unknown';
  }
}

/**
 * Gets the color class for a transcription status badge
 * @param status - Transcription status
 * @returns Tailwind color classes
 */
export function getStatusColor(
  status?: Note['transcriptionStatus']
): string {
  switch (status) {
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-800';
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-800';
    case 'COMPLETED':
      return 'bg-green-100 text-green-800';
    case 'FAILED':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}


