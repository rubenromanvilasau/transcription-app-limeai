import { Router } from 'express';
import patientsController from '../controllers/patients.controller.js';
import notesController from '../controllers/notes.controller.js';
import { validateParams } from '../middleware/validateParams.js';
import { idParamSchema, patientIdParamSchema } from '../schemas/params.schema.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import type { Request, Response } from 'express';
const router = Router();

router.get('/', asyncHandler((req: Request, res: Response) => patientsController.getPatients(req, res)));
router.get('/:id', validateParams(idParamSchema), asyncHandler((req: Request, res: Response) => patientsController.getPatientById(req, res)));
router.get('/:patientId/notes', validateParams(patientIdParamSchema), asyncHandler((req: Request, res: Response) => notesController.getNotesByPatient(req, res)));

export default router;