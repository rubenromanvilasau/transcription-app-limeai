import { Router } from 'express';
import notesController from '../controllers/notes.controller.js';
import { upload, uploadToS3 } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { validateParams } from '../middleware/validateParams.js';
import { requireFile } from '../middleware/validateFile.js';
import { createNoteSchema } from '../schemas/note.schema.js';
import { idParamSchema } from '../schemas/params.schema.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import type { Request, Response } from 'express';
const router = Router();

router.get('/', asyncHandler((req: Request, res: Response) => notesController.getAllNotes(req, res)));
router.get('/:id', validateParams(idParamSchema), asyncHandler((req: Request, res: Response) => notesController.getNoteById(req, res)));
router.get('/:id/audio', validateParams(idParamSchema), asyncHandler((req: Request, res: Response) => notesController.getAudio(req, res)));
router.post(
  '/',
  upload.single('audio'),
  uploadToS3,
  requireFile('audio'),
  validate(createNoteSchema),
  asyncHandler((req: Request, res: Response) => notesController.createNote(req, res))
);

export default router;

