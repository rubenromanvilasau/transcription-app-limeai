import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { FileText, Users } from 'lucide-react';
import notesService from '../services/notes.service';
import patientsService from '../services/patients.service';
import { getErrorMessage } from '../lib/axios';
import DashboardHeader from '../components/DashboardHeader';
import NotesListTable from '../components/NotesListTable';
import PatientsTable from '../components/PatientsTable';
import TabSelector from '../components/TabSelector';
import type { Note, Patient } from '../types';

export const Route = createFileRoute('/')({
  component: App,
});

function App() {
  const [notes, setNotes] = useState<Array<Note>>([]);
  const [patients, setPatients] = useState<Array<Patient>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'patients' | 'notes'>('patients');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [notesData, patientsData] = await Promise.all([
          notesService.getAllNotes(),
          patientsService.getAllPatients()
        ]);
        setNotes(notesData);
        setPatients(patientsData);
      } catch (err) {
        setError(getErrorMessage(err));
        setNotes([]);
        setPatients([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const tabs = [
    {
      id: 'patients',
      label: 'Patients',
      icon: <Users className="w-5 h-5" />
    },
    {
      id: 'notes',
      label: 'Transcriptions',
      icon: <FileText className="w-5 h-5" />
    }
  ];

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 to-lime-50">
      <DashboardHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <TabSelector 
          tabs={tabs} 
          activeTab={activeTab} 
          onChange={(tabId) => setActiveTab(tabId as 'patients' | 'notes')} 
        />

        {activeTab === 'patients' ? (
          <PatientsTable patients={patients} loading={loading} error={error} />
        ) : (
          <NotesListTable notes={notes} loading={loading} error={error} />
        )}
      </main>
    </div>
  );
}
