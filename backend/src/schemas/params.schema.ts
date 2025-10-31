import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID format'),
});

export const patientIdParamSchema = z.object({
  patientId: z.string().uuid('Invalid patient ID format'),
});

export type IdParam = z.infer<typeof idParamSchema>;
export type PatientIdParam = z.infer<typeof patientIdParamSchema>;

