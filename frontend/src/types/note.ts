export interface Note {
  id: string;
  title: string;
  transcription: string;
  notesText?: string | null;
  location: string;
  fileName: string;
  patientId: string;
  transcriptionJobId?: string;
  transcriptionStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  updatedAt: string;
  patient?: {
    id: string;
    name: string;
  };
}

export interface CreateNoteInput {
  title: string;
  transcription?: string;
  patientId: string;
  audio: File;
  notesText?: string;
}

