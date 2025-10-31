import { ArrowLeft } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import type { Patient } from '../types'

interface PatientHeaderProps {
  patient: Patient
};

export default function PatientHeader({ patient }: PatientHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="bg-linear-to-r from-lime-500 to-lime-600 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <button
          onClick={() => navigate({ to: '/' })}
          className="flex items-center gap-2 text-white hover:text-lime-100 transition-colors mb-4 hover:cursor-pointer hover:underline"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Patients
        </button>
        <div className="flex items-center gap-4">
          <div className="bg-white/20 backdrop-blur-sm w-16 h-16 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg">
            {patient.name.charAt(0).toUpperCase() || 'P'}
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">{patient.name}</h1>
            <p className="text-lime-100 text-sm">Patient ID: {patient.id.slice(0, 8)}</p>
          </div>
        </div>
      </div>
    </header>
  )
}

