import type { Note } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import awsTranscribeService from "./aws-transcribe.service.js";

interface TranscriptionResult {
  jobId: string;
  s3Url: string;
  status: string;
}

class NotesService {

  async getAllNotes() {
    try {
      const notes = await prisma.note.findMany({
        include: {
          patient: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return notes;
    } catch (error) {
      console.error('[NotesService] Error getting all notes:', error);
      throw error;
    }
  }

  async getNoteById(id: string) {
    try {
      const note = await prisma.note.findUnique({
        where: { id },
        include: {
          patient: true
        }
      });
      return note;
    } catch (error) {
      console.error('[NotesService] Error getting note:', error);
      throw error;
    }
  }

  async getNotesByPatient(patientId: string) {
    try {
      const notes = await prisma.note.findMany({
        where: {
          patientId
        },
        include: {
          patient: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });
      return notes;
    } catch (error) {
      console.error('[NotesService] Error getting notes by patient:', error);
      throw error;
    }
  }

  /**
   * Process audio file: upload to S3 and start AWS Transcribe job
   * @private
   */
  private async processAudioFile(audioFilePath: string, fileName: string): Promise<TranscriptionResult> {
    console.log('[NotesService] Processing audio file with AWS Transcribe...', { fileName });

    // Upload to S3 and start transcription job
    const result = await awsTranscribeService.processAudioFile(audioFilePath, fileName);
    console.log('[NotesService] AWS Transcribe job started:', result);

    return result;
  }

  /**
   * Save note to database
   * @private
   */
  private async saveNote(data: {
    title: string;
    transcriptionJobId: string;
    s3Url: string;
    status: string;
    location: string;
    fileName: string;
    patientId: string;
    notesText?: string;
  }) {
    try {
      const note = await prisma.note.create({
        data: {
          title: data.title,
          transcription: '', // Will be updated when transcription completes
          notesText: data.notesText || null,
          location: data.s3Url, // Store S3 URL
          fileName: data.fileName,
          patientId: data.patientId,
          transcriptionJobId: data.transcriptionJobId,
          transcriptionStatus: data.status,
        },
        include: {
          patient: true
        }
      });
      return note;
    } catch (error) {
      console.error('[NotesService] Error saving note:', error);
      throw error;
    }
  }

  /**
   * Create a new note with audio transcription
   */
  async createNote(noteData: {
    title: string;
    location: string;
    fileName: string;
    patientId: string;
    audioFilePath?: string;
    notesText?: string;
  }) {
    try {
      console.log('[NotesService] Creating note...');

      // Process audio if available
      let transcriptionJobId = '';
      let s3Url = noteData.location;
      let status = 'PENDING';

      if (noteData.audioFilePath) {
        const result = await this.processAudioFile(noteData.audioFilePath, noteData.fileName);
        transcriptionJobId = result.jobId;
        s3Url = result.s3Url;
        status = result.status;
      }

      // Save note to database
      const newNote = await this.saveNote({
        title: noteData.title,
        transcriptionJobId,
        s3Url,
        status,
        location: s3Url,
        fileName: noteData.fileName,
        patientId: noteData.patientId,
        ...(noteData.notesText !== undefined && { notesText: noteData.notesText }),
      });

      console.log('[NotesService] Note created successfully with ID:', newNote.id);
      return newNote;
    } catch (error) {
      console.error('[NotesService] Error creating note:', error);
      throw error;
    }
  }
}

export default new NotesService();