import cron from 'node-cron';
import { prisma } from '../lib/prisma.js';
import awsTranscribeService from '../services/aws-transcribe.service.js';
import type { Note } from '@prisma/client';

const LOG_PREFIX = '[TranscriptionPolling]';
const CRON_SCHEDULE = '* * * * *'; // Every minute
const TRANSCRIPTION_STATUSES = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
} as const;

type TranscriptionStatus = typeof TRANSCRIPTION_STATUSES[keyof typeof TRANSCRIPTION_STATUSES];

const log = {
  info: (message: string) => console.log(`${LOG_PREFIX} ${message}`),
  warn: (message: string) => console.warn(`${LOG_PREFIX} ${message}`),
  error: (message: string, error?: unknown) => 
    console.error(`${LOG_PREFIX}  ${message}`, error || ''),
  success: (message: string) => console.log(`${LOG_PREFIX} ${message}`),
};

/**
 * Fetch all notes with pending or in-progress transcriptions
 */
async function fetchPendingNotes(): Promise<Note[]> {
  return prisma.note.findMany({
    where: {
      OR: [
        { transcriptionStatus: TRANSCRIPTION_STATUSES.PENDING },
        { transcriptionStatus: TRANSCRIPTION_STATUSES.IN_PROGRESS }
      ],
      transcriptionJobId: { not: null }
    }
  });
}

/**
 * Update note transcription status in database
 */
async function updateNoteStatus(
  noteId: string,
  status: TranscriptionStatus,
  transcription?: string
): Promise<void> {
  await prisma.note.update({
    where: { id: noteId },
    data: {
      transcriptionStatus: status,
      ...(transcription && { transcription }),
      updatedAt: new Date(),
    }
  });
}

/**
 * Handle completed transcription job
 */
async function handleCompletedJob(note: Note): Promise<void> {
  log.info(`Transcription completed for note ${note.id}`);

  try {
    const transcription = await awsTranscribeService.getTranscriptionFromS3(
      note.transcriptionJobId!
    );

    await updateNoteStatus(note.id, TRANSCRIPTION_STATUSES.COMPLETED, transcription);
    log.success(`Transcription saved for note ${note.id}, length: ${transcription.length}`);
  } catch (error) {
    log.error(`Error fetching/saving transcription for note ${note.id}:`, error);
    // Mark as completed anyway, but without transcription text
    await updateNoteStatus(note.id, TRANSCRIPTION_STATUSES.COMPLETED);
  }
}

/**
 * Handle failed transcription job
 */
async function handleFailedJob(note: Note): Promise<void> {
  log.error(`Transcription failed for note ${note.id}`);
  await updateNoteStatus(note.id, TRANSCRIPTION_STATUSES.FAILED);
}

/**
 * Handle in-progress transcription job
 */
async function handleInProgressJob(note: Note): Promise<void> {
  log.info(`⏳ Still in progress for note ${note.id}`);
  await updateNoteStatus(note.id, TRANSCRIPTION_STATUSES.IN_PROGRESS);
}
/**
 * Process a single note's transcription status
 */
async function processNote(note: Note): Promise<void> {
  if (!note.transcriptionJobId) {
    log.warn(`Note ${note.id} has no transcriptionJobId`);
    return;
  }

  log.info(`Checking job ${note.transcriptionJobId} for note ${note.id}`);

  const jobStatus = await awsTranscribeService.getTranscriptionJobStatus(
    note.transcriptionJobId
  );

  const status = jobStatus.TranscriptionJob.TranscriptionJobStatus;
  log.info(`Job ${note.transcriptionJobId} status: ${status}`);

  switch (status) {
    case TRANSCRIPTION_STATUSES.COMPLETED:
      await handleCompletedJob(note);
      break;
    case TRANSCRIPTION_STATUSES.FAILED:
      await handleFailedJob(note);
      break;
    case TRANSCRIPTION_STATUSES.IN_PROGRESS:
      await handleInProgressJob(note);
      break;
    default:
      log.warn(`Unknown status "${status}" for job ${note.transcriptionJobId}`);
  }
}

/**
 * Poll AWS Transcribe for transcription status
 * Updates PostgreSQL when transcriptions are completed
 */
export async function checkTranscriptionStatus(): Promise<void> {
  try {
    log.info('Checking transcription status...');

    const pendingNotes = await fetchPendingNotes();

    if (pendingNotes.length === 0) {
      log.info('No pending transcriptions');
      return;
    }

    log.info(`Found ${pendingNotes.length} pending transcriptions`);

    for (const note of pendingNotes) {
      try {
        await processNote(note);
      } catch (error) {
        log.error(`Error checking job ${note.transcriptionJobId}:`, error);
      }
    }

    log.info('Status check completed');
  } catch (error) {
    log.error('Error checking transcription status:', error);
  }
}

/**
 * Start the transcription polling job
 * Runs every minute
 */
export function startTranscriptionPolling(): void {
  log.info(`Starting transcription polling job (every 1 minute)`);
  
  cron.schedule(CRON_SCHEDULE, checkTranscriptionStatus);
  
  // Run immediately on startup
  log.info('Running initial check...');
  checkTranscriptionStatus();
}

