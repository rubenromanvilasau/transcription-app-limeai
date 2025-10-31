import { useState } from 'react';
import { Clock, FileText, Loader, Mic, Plus } from 'lucide-react';
import TranscriptionDetailModal from './TranscriptionDetailModal';
import type { Note } from '../types';

interface TranscriptionListProps {
  notes: Array<Note>;
  onCreateNew: () => void;
};

export default function TranscriptionList({ notes, onCreateNew }: TranscriptionListProps) {
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const handleViewDetails = (note: Note) => {
    setSelectedNote(note);
    setIsDetailModalOpen(true);
  }

  const handleCloseModal = () => {
    setIsDetailModalOpen(false);
    setSelectedNote(null);
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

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
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medical Transcriptions</h2>
          <p className="text-slate-600 text-sm mt-1">
            {notes.length} {notes.length === 1 ? 'transcription' : 'transcriptions'} available
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="flex items-center hover:cursor-pointer gap-2 bg-linear-to-r from-lime-500 to-lime-600 text-white px-6 py-3 rounded-xl font-medium hover:from-lime-600 hover:to-lime-700 transition-all shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          New Transcription
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No transcriptions yet</h3>
          <p className="text-slate-600 mb-6">Start by creating a new medical transcription for this patient.</p>
          <button
            onClick={onCreateNew}
            className="inline-flex items-center hover:cursor-pointer gap-2 bg-linear-to-r from-lime-500 to-lime-600 text-white px-6 py-3 rounded-xl font-medium hover:from-lime-600 hover:to-lime-700 transition-all"
          >
            <Plus className="w-5 h-5" />
            Create First Transcription
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => {
            const statusBadge = getStatusBadge(note.transcriptionStatus);
            return (
              <div
                key={note.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="bg-linear-to-br from-lime-400 to-lime-600 p-3 rounded-xl shadow-sm">
                      <Mic className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-slate-900 group-hover:text-lime-600 transition-colors">
                        {note.title}
                      </h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {formatDate(note.createdAt)}
                        </div>
                        <div className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {note.fileName}
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}>
                    {statusBadge.icon === 'spinner' && (
                      <Loader className="w-3 h-3 animate-spin" />
                    )}
                    {statusBadge.label}
                  </span>
                </div>

                {note.transcription && (
                  <div className="bg-slate-50 rounded-xl p-4 mt-4">
                    <p className="text-sm text-slate-700 line-clamp-3">
                      {note.transcription}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                  <button 
                    onClick={() => handleViewDetails(note)}
                    className="text-sm hover:cursor-pointer text-lime-600 hover:text-lime-700 font-medium"
                  >
                    View Details →
                  </button>
                  <button 
                    onClick={() => handleViewDetails(note)}
                    className="text-sm hover:cursor-pointer text-slate-600 hover:text-slate-700"
                  >
                    Play Audio
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TranscriptionDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleCloseModal}
        note={selectedNote}
      />
    </div>
  )
}

