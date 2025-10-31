import { prisma } from '../lib/prisma.js';

class PatientsService {
  async getPatients() {
    try {
      const patients = await prisma.patient.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return patients;
    } catch (error) {
      console.error('[PatientsService] Error getting patients:', error);
      throw error;
    }
  }

  async getPatientById(id: string) {
    try {
      const patient = await prisma.patient.findUnique({
        where: { id },
      });
      return patient;
    } catch (error) {
      console.error('[PatientsService] Error getting patient:', error);
      throw error;
    }
  }
}

export default new PatientsService();