import { Router } from 'express';
import patientRoutes from './patient.routes.js';
import noteRoutes from './note.routes.js';

const router = Router();

router.use('/patients', patientRoutes);
router.use('/notes', noteRoutes);

export default router;