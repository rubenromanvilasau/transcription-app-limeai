import { Calendar, Mail, MapPin, Phone, User } from 'lucide-react'
import type { Patient } from '../types'

interface PatientInfoSidebarProps {
  patient: Patient
}

export default function PatientInfoSidebar({ patient }: PatientInfoSidebarProps) {
  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sticky top-8">
      <h2 className="text-lg font-semibold text-slate-900 mb-4">Patient Information</h2>
      
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="bg-lime-100 p-2 rounded-lg">
            <User className="w-5 h-5 text-lime-600" />
          </div>
          <div>
            <p className="text-sm text-slate-600">Full Name</p>
            <p className="font-medium text-slate-900">{patient.name}</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <Calendar className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-slate-600">Age / Date of Birth</p>
            <p className="font-medium text-slate-900">
              {calculateAge(patient.dateOfBirth)} years
            </p>
            <p className="text-sm text-slate-500">
              {new Date(patient.dateOfBirth).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>
        </div>

        {patient.email && (
          <div className="flex items-start gap-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <Mail className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Email</p>
              <p className="font-medium text-slate-900 break-all">{patient.email}</p>
            </div>
          </div>
        )}

        {patient.phone && (
          <div className="flex items-start gap-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <Phone className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Phone</p>
              <p className="font-medium text-slate-900">{patient.phone}</p>
            </div>
          </div>
        )}

        {patient.address && (
          <div className="flex items-start gap-3">
            <div className="bg-orange-100 p-2 rounded-lg">
              <MapPin className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-slate-600">Address</p>
              <p className="font-medium text-slate-900">{patient.address}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

