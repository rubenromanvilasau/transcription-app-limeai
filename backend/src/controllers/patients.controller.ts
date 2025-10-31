import type { Request, Response } from 'express';
import patientsService from '../services/patients.service.js';
import { ApiError } from '../middleware/errorHandler.js';

class PatientsController {
  async getPatients(req: Request, res: Response) {
    const patients = await patientsService.getPatients();
    res.json(patients);
  }

  async getPatientById(req: Request, res: Response) {
    const { id } = req.params;
    const patient = await patientsService.getPatientById(id!);
    
    if (!patient) {
      throw new ApiError(404, 'Patient not found');
    }
    
    res.json(patient);
  }
}

export default new PatientsController();