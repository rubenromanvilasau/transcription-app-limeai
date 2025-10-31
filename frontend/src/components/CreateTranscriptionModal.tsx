import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mic, Upload, X } from 'lucide-react';
import notesService from '../services/notes.service';
import { getErrorMessage } from '../lib/axios';
import { createTranscriptionSchema } from '../schemas/note.schema';
import type { CreateTranscriptionFormData } from '../schemas/note.schema';

interface CreateTranscriptionModalProps {
  isOpen: boolean
  onClose: () => void
  patientId: string
  onSuccess: () => void
}

export default function CreateTranscriptionModal({
  isOpen,
  onClose,
  patientId,
  onSuccess
}: CreateTranscriptionModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateTranscriptionFormData>({
    resolver: zodResolver(createTranscriptionSchema),
  })

  const onSubmit = async (data: CreateTranscriptionFormData) => {
    const audioFile = data.audio[0];

    setLoading(true)
    setError('')

    try {
      await notesService.createNote({
        title: data.title,
        patientId,
        audio: audioFile,
        notesText: data.notesText || undefined
      });

      reset();
      setSelectedFile(null);
      onSuccess();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const handleClose = () => {
    if (!loading) {
      reset();
      setSelectedFile(null);
      setError('');
      onClose();
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file);
      setError('');
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-linear-to-r from-lime-500 to-lime-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Mic className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white">New Transcription</h2>
          </div>
          <button
            onClick={handleClose}
            disabled={loading}
            aria-label="close"             
            className="text-white hover:cursor-pointer hover:bg-white/20 p-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-semibold text-slate-900 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              {...register('title')}
              placeholder="e.g., Annual Checkup, Follow-up Visit"
              maxLength={255}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-transparent ${
                errors.title ? 'border-red-300' : 'border-slate-300'
              }`}
              disabled={loading}
            />
            {errors.title && (
              <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>
            )}
          </div>

          {/* Audio File */}
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">
              Audio File <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="file"
                accept="audio/*"
                {...register('audio', {
                  onChange: (e) => handleFileChange(e)
                })}
                className="hidden"
                id="audio-upload"
                disabled={loading}
              />
              <label
                htmlFor="audio-upload"
                className={`flex items-center justify-center gap-3 w-full px-4 py-8 border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
                  selectedFile
                    ? 'border-lime-500 bg-lime-50'
                    : errors.audio
                    ? 'border-red-300 bg-red-50/50'
                    : 'border-slate-300 hover:border-lime-400 hover:bg-lime-50/50'
                } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Upload className={`w-6 h-6 ${selectedFile ? 'text-lime-600' : errors.audio ? 'text-red-400' : 'text-slate-400'}`} />
                <div className="text-center">
                  {selectedFile ? (
                    <>
                      <p className="font-medium text-lime-600">{selectedFile.name}</p>
                      <p className="text-sm text-slate-600 mt-1">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-medium text-slate-700">Click to upload audio file</p>
                      <p className="text-sm text-slate-500 mt-1">MP3, WAV, OGG, WEBM (max 50MB)</p>
                    </>
                  )}
                </div>
              </label>
            </div>
            {errors.audio && (
              <p className="text-red-600 text-sm mt-1">{errors.audio.message}</p>
            )}
          </div>

          {/* Notes Text - Optional */}
          <div>
            <label htmlFor="notesText" className="block text-sm font-semibold text-slate-900 mb-2">
              Additional Notes <span className="text-slate-400 text-xs font-normal">(optional)</span>
            </label>
            <textarea
              id="notesText"
              {...register('notesText')}
              placeholder="Enter any additional notes or observations..."
              rows={4}
              maxLength={2000}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-transparent resize-none disabled:opacity-50 ${
                errors.notesText ? 'border-red-300' : 'border-slate-300'
              }`}
              disabled={loading}
            />
            {errors.notesText && (
              <p className="text-red-600 text-sm mt-1">{errors.notesText.message}</p>
            )}
            <p className="text-slate-500 text-xs mt-1">
              Maximum 2000 characters
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="px-6 py-3 hover:cursor-pointer text-slate-700 hover:bg-slate-200 rounded-xl font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 hover:cursor-pointer bg-linear-to-r from-lime-500 to-lime-600 text-white rounded-xl font-medium hover:from-lime-600 hover:to-lime-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  Create Transcription
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

