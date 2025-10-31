import { useNavigate } from '@tanstack/react-router';
import { Calendar, Mail, MapPin, Phone } from 'lucide-react';
import type { Patient } from '../types';

interface PatientTableRowProps {
  patient: Patient
};

export default function PatientTableRow({ patient }: PatientTableRowProps) {
  const navigate = useNavigate()

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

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

  const handleClick = () => {
    navigate({ to: `/patients/${patient.id}` });
  }

  return (
    <tr 
      className="hover:bg-lime-50/50 transition-colors cursor-pointer"
      onClick={handleClick}
    >
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="bg-linear-to-br from-lime-400 to-lime-600 w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
            {patient.name.charAt(0).toUpperCase() || 'P'}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{patient.name}</p>
            <p className="text-sm text-slate-500">ID: {patient.id.slice(0, 8)}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="space-y-1">
          {patient.email && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" />
              {patient.email}
            </div>
          )}
          {patient.phone && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" />
              {patient.phone}
            </div>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-lime-100 text-lime-800">
          {calculateAge(patient.dateOfBirth)} years
        </span>
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Calendar className="w-4 h-4 text-slate-400" />
          {formatDate(patient.dateOfBirth)}
        </div>
      </td>
      <td className="px-6 py-4">
        {patient.address ? (
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400" />
            <span className="max-w-xs truncate">{patient.address}</span>
          </div>
        ) : (
          <span className="text-slate-400 text-sm">No address</span>
        )}
      </td>
    </tr>
  )
}

