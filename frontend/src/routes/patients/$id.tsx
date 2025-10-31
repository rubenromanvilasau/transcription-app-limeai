import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import patientsService from '../../services/patients.service';
import notesService from '../../services/notes.service';
import { getErrorMessage } from '../../lib/axios';
import PatientHeader from '../../components/PatientHeader';
import PatientInfoSidebar from '../../components/PatientInfoSidebar';
import TranscriptionList from '../../components/TranscriptionList';
import CreateTranscriptionModal from '../../components/CreateTranscriptionModal';
import type { Note, Patient } from '../../types';

export const Route = createFileRoute('/patients/$id')({
  component: PatientDetail,
})

function PatientDetail() {
  const { id } = Route.useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<Patient | null>(null)
  const [notes, setNotes] = useState<Array<Note>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)

  const fetchNotes = async () => {
    try {
      const notesData = await notesService.getNotesByPatient(id)
      setNotes(notesData)
    } catch (err) {
      console.error('Error fetching notes:', err)
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [patientData, notesData] = await Promise.all([
          patientsService.getPatientById(id),
          notesService.getNotesByPatient(id)
        ])
        setPatient(patientData)
        setNotes(notesData)
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [id])

  const handleCreateTranscription = () => {
    setIsModalOpen(true)
  }

  const handleModalSuccess = () => {
    fetchNotes()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 to-lime-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-lime-500 border-t-transparent"></div>
      </div>
    )
  }

  if (error || !patient) {
    return (
      <div className="min-h-screen bg-linear-to-br from-slate-50 to-lime-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Patient not found'}</p>
          <button
            onClick={() => navigate({ to: '/' })}
            className="text-lime-600 hover:text-lime-700 font-medium"
          >
            Go back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-lime-50">
      <PatientHeader patient={patient} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <PatientInfoSidebar patient={patient} />
          </div>

          <div className="lg:col-span-2">
            <TranscriptionList notes={notes} onCreateNew={handleCreateTranscription} />
          </div>
        </div>
      </main>

      <CreateTranscriptionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        patientId={id}
        onSuccess={handleModalSuccess}
      />
    </div>
  )
}
