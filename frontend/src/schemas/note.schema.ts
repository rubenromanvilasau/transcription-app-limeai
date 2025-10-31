import { z } from 'zod';

export const createTranscriptionSchema = z.object({
  title: z
    .string({ message: 'Title is required' })
    .min(1, 'Title is required')
    .max(255, 'Title cannot exceed 255 characters'),
  audio: z
    .custom<FileList>((val) => val instanceof FileList, {
      message: 'Audio file is required',
    })
    .refine((files) => files.length > 0, {
      message: 'Audio file is required',
    })
    .refine(
      (files) => files[0].type.startsWith('audio/'),
      {
        message: 'Please select a valid audio file',
      }
    ),
  notesText: z
    .string()
    .max(2000, 'Additional notes cannot exceed 2000 characters')
    .optional(),
});

export type CreateTranscriptionFormData = z.infer<typeof createTranscriptionSchema>;

