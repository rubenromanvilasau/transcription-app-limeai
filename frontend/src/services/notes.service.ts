import { api } from '../lib/axios';
import type { CreateNoteInput, Note } from '../types';

class NotesService {
  async getAllNotes(): Promise<Array<Note>> {
    const response = await api.get<Array<Note>>('/notes');
    return response.data;
  }

  async getNotesByPatient(patientId: string): Promise<Array<Note>> {
    const response = await api.get<Array<Note>>(`/patients/${patientId}/notes`);
    return response.data;
  }

  async getNoteById(noteId: string): Promise<Note> {
    const response = await api.get<Note>(`/notes/${noteId}`);
    return response.data;
  }

  async createNote(data: CreateNoteInput): Promise<Note> {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('patientId', data.patientId);
    formData.append('audio', data.audio);
    
    if (data.transcription) {
      formData.append('transcription', data.transcription);
    }

    if (data.notesText) {
      formData.append('notesText', data.notesText);
    }

    const response = await api.post<Note>('/notes', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  }
}

export default new NotesService();

