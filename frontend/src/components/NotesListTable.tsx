import { useState } from 'react';
import { Clock, FileText, Loader, User } from 'lucide-react';
import TranscriptionDetailModal from './TranscriptionDetailModal';
import type { Note } from '../types';

interface NotesListTableProps {
  notes: Array<Note>;
  loading: boolean;
  error: string;
}

export default function NotesListTable({ notes, loading, error }: NotesListTableProps) {
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const handleViewDetails = (note: Note) => {
    setSelectedNote(note);
    setIsDetailModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsDetailModalOpen(false);
    setSelectedNote(null);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPreview = (note: Note, maxLength: number = 150) => {
    const text = note.transcription;
    if (!text) return 'No summary or transcription available';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  };

  const getStatusBadge = (status?: Note['transcriptionStatus']) => {
    switch (status) {
      case 'COMPLETED':
        return {
          bg: 'bg-green-100',
          text: 'text-green-800',
          label: 'Completed',
          icon: null
        };
      case 'IN_PROGRESS':
        return {
          bg: 'bg-blue-100',
          text: 'text-blue-800',
          label: 'Transcribing...',
          icon: 'spinner'
        };
      case 'PENDING':
        return {
          bg: 'bg-yellow-100',
          text: 'text-yellow-800',
          label: 'Pending',
          icon: null
        };
      case 'FAILED':
        return {
          bg: 'bg-red-100',
          text: 'text-red-800',
          label: 'Failed',
          icon: null
        };
      default:
        return {
          bg: 'bg-lime-100',
          text: 'text-lime-800',
          label: 'Audio Available',
          icon: null
        };
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h2 className="text-xl font-semibold text-slate-900">All Medical Notes</h2>
          <p className="text-slate-600 text-sm mt-1">Complete list of transcribed medical notes</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-lime-500 border-t-transparent"></div>
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center">
            <p className="text-red-600">{error}</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600">No notes found</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {notes.map((note) => {
              const statusBadge = getStatusBadge(note.transcriptionStatus);
              return (
                <div
                  key={note.id}
                  onClick={() => handleViewDetails(note)}
                  className="px-6 py-5 hover:bg-lime-50/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: Note info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="bg-gradient-to-br from-lime-400 to-lime-600 p-2 rounded-lg shadow-sm flex-shrink-0">
                          <FileText className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-slate-900 truncate">
                            {note.title}
                          </h3>
                        </div>
                      </div>

                      {/* Patient and date */}
                      <div className="flex items-center gap-4 text-sm text-slate-600 mb-3">
                        <div className="flex items-center gap-1.5">
                          <User className="w-4 h-4 text-slate-400" />
                          <span className="font-medium">{note.patient?.name || 'Unknown Patient'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>{formatDate(note.createdAt)}</span>
                        </div>
                      </div>

                      {/* Preview */}
                      <div className="bg-slate-50 rounded-lg p-3">
                        <p className="text-sm text-slate-700 line-clamp-2">
                          {getPreview(note)}
                        </p>
                      </div>
                    </div>

                    {/* Right: Status badge */}
                    <div className="flex-shrink-0">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}>
                        {statusBadge.icon === 'spinner' && (
                          <Loader className="w-3 h-3 animate-spin" />
                        )}
                        {statusBadge.label}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TranscriptionDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleCloseModal}
        note={selectedNote}
      />
    </>
  );
}

