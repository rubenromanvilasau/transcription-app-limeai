import { Calendar, FileAudio, Loader, User, X } from 'lucide-react';
import { useTranscriptionPolling } from '../hooks/useTranscriptionPolling';
import type { Note } from '../types';

interface TranscriptionDetailModalProps {
  isOpen: boolean
  onClose: () => void
  note: Note | null
}

export default function TranscriptionDetailModal({
  isOpen,
  onClose,
  note
}: TranscriptionDetailModalProps) {
  // Enable polling when modal is open and note exists
  const { status, transcription, isPolling } = useTranscriptionPolling({
    noteId: note?.id || '',
    enabled: isOpen && !!note,
    pollInterval: 5000, // Poll every 5 seconds
  });

  if (!isOpen || !note) return null;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  const getStatusColor = (transcriptionStatus?: Note['transcriptionStatus']) => {
    switch (transcriptionStatus) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-700';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-700';
      case 'FAILED':
        return 'bg-red-100 text-red-700';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (transcriptionStatus?: Note['transcriptionStatus']) => {
    switch (transcriptionStatus) {
      case 'COMPLETED':
        return 'Completed';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'FAILED':
        return 'Failed';
      case 'PENDING':
        return 'Pending';
      default:
        return 'Unknown';
    }
  };

  const audioUrl = `${import.meta.env.VITE_API_URL || '/api'}/notes/${note.id}/audio`;
  const displayTranscription = transcription || note.transcription;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-linear-to-r from-lime-500 to-lime-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <div className="bg-white/20 p-2 rounded-lg">
              <FileAudio className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white">{note.title}</h2>
              <p className="text-lime-100 text-sm">Transcription Details</p>
            </div>
          </div>
          
          {/* Status Badge */}
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status)}`}>
            {isPolling && status === 'IN_PROGRESS' && (
              <Loader className="w-4 h-4 animate-spin" />
            )}
            {status === 'COMPLETED' && !isPolling && (
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            )}
            {status === 'PENDING' && !isPolling && (
              <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
            )}
            {getStatusLabel(status)}
          </div>

          <button
            onClick={onClose}
            className="text-white hover:cursor-pointer hover:bg-white/20 p-2 rounded-lg transition-colors ml-2"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {/* Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
              <Calendar className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-sm text-slate-600 font-medium">Created</p>
                <p className="text-slate-900">{formatDate(note.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
              <User className="w-5 h-5 text-slate-600" />
              <div>
                <p className="text-sm text-slate-600 font-medium">Patient</p>
                <p className="text-slate-900">{note.patient?.name || 'Unknown'}</p>
              </div>
            </div>
          </div>

          {/* Additional Notes */}
          {note.notesText && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <h3 className="text-lg font-semibold text-blue-900">Additional Notes</h3>
              </div>
              <div className="bg-white rounded-lg p-4 border border-blue-100">
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {note.notesText}
                </p>
              </div>
            </div>
          )}

          {/* Audio Player */}
          <div className="bg-linear-to-br from-lime-50 to-lime-100 p-6 rounded-xl border border-lime-200">
            <div className="flex items-center gap-3 mb-4">
              <FileAudio className="w-5 h-5 text-lime-700" />
              <h3 className="text-lg font-semibold text-lime-900">Audio Recording</h3>
            </div>
            <div className="bg-white rounded-lg p-4 shadow-sm">
              <audio
                controls
                className="w-full"
                style={{ outline: 'none' }}
              >
                <source src={audioUrl} type="audio/mpeg" />
                <source src={audioUrl} type="audio/wav" />
                <source src={audioUrl} type="audio/ogg" />
                Your browser does not support the audio element.
              </audio>
              <p className="text-sm text-slate-600 mt-2">
                <span className="font-medium">File:</span> {note.fileName}
              </p>
            </div>
          </div>

          {/* Status Message */}
          {status === 'PENDING' || status === 'IN_PROGRESS' ? (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-center gap-2">
                <Loader className="w-5 h-5 text-blue-600 animate-spin" />
                <p className="text-blue-700">
                  {status === 'PENDING' ? 'Waiting for transcription to start...' : 'Transcribing audio...'}
                </p>
              </div>
            </div>
          ) : status === 'FAILED' ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-red-700">Transcription failed. Please try uploading again.</p>
            </div>
          ) : null}

          {/* Content Grid: Transcription */}
          <div className="w-full">
            {/* Transcription Section */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <span className="w-2 h-2 bg-slate-500 rounded-full"></span>
                Full Transcription
              </h3>
              <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 h-[400px] overflow-y-auto">
                {displayTranscription ? (
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {displayTranscription}
                  </p>
                ) : status === 'PENDING' || status === 'IN_PROGRESS' ? (
                  <p className="text-slate-400 italic">Waiting for transcription...</p>
                ) : (
                  <p className="text-slate-400 italic">No transcription available</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-6 py-3 hover:cursor-pointer bg-linear-to-r from-lime-500 to-lime-600 text-white rounded-xl font-medium hover:from-lime-600 hover:to-lime-700 transition-all shadow-lg"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

