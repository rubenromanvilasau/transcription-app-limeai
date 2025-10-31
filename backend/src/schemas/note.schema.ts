import { z } from 'zod';

export const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title cannot exceed 255 characters'),
  patientId: z.string().uuid('Invalid patient ID'),
  notesText: z.string().max(2000, 'Additional notes cannot exceed 2000 characters').optional().nullable(),
});

export type CreateNoteInput = z.infer<typeof createNoteSchema>;

