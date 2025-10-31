import { api } from '../lib/axios';
import type { Patient } from '../types';

class PatientsService {
  async getAllPatients(): Promise<Array<Patient>> {
    const response = await api.get<Array<Patient>>('/patients');
    return response.data;
  }

  async getPatientById(id: string): Promise<Patient> {
    const response = await api.get<Patient>(`/patients/${id}`);
    return response.data;
  }
}

export default new PatientsService();
