import type { Request, Response } from "express";
import notesService from "../services/notes.service.js";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { ApiError } from "../middleware/errorHandler.js";
import s3Service from "../services/s3.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class NotesController {

  async getAllNotes(req: Request, res: Response) {
    const notes = await notesService.getAllNotes();
    res.json(notes);
  }

  async getNoteById(req: Request, res: Response) {
    const { id } = req.params;
    const note = await notesService.getNoteById(id!);

    if (!note) {
      throw new ApiError(404, 'Note not found');
    }

    res.json(note);
  }

  async getNotesByPatient(req: Request, res: Response) {
    const { patientId } = req.params;
    const notes = await notesService.getNotesByPatient(patientId!);
    res.json(notes);
  }

  async getAudio(req: Request, res: Response) {
    const { id } = req.params;
    const note = await notesService.getNoteById(id!);

    if (!note) {
      throw new ApiError(404, 'Note not found');
    }

    // Set CORS headers for audio streaming
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Accept-Ranges', 'bytes');

    // Handle S3 URLs (s3:// or https://)
    if (note.location.startsWith('s3://')) {
      try {
        // Generate presigned URL for S3
        const presignedUrl = await s3Service.generatePresignedUrl(note.location);
        console.log('[NotesController] Redirecting to S3 presigned URL for note:', id);
        return res.redirect(presignedUrl);
      } catch (error) {
        console.error('[NotesController] Error generating S3 presigned URL:', error);
        throw new ApiError(500, 'Failed to access S3 audio file');
      }
    }

    if (note.location.startsWith('http')) {
      console.log('[NotesController] Redirecting to HTTP URL for note:', id);
      return res.redirect(note.location);
    }

    // Serve local file
    const filePath = path.join(__dirname, '../../', note.location);
    
    if (!fs.existsSync(filePath)) {
      console.error('[NotesController] Audio file not found at:', filePath);
      throw new ApiError(404, 'Audio file not found');
    }

    // Determine MIME type based on file extension
    const ext = path.extname(note.fileName).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.webm': 'audio/webm',
      '.m4a': 'audio/mp4',
      '.flac': 'audio/flac',
      '.aac': 'audio/aac'
    };

    const contentType = mimeTypes[ext] || 'audio/mpeg';
    
    // Get file size for Content-Length header
    const stats = fs.statSync(filePath);
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', stats.size);
    res.setHeader('Content-Disposition', `inline; filename="${note.fileName}"`);
    
    console.log('[NotesController] Serving local audio file:', { filePath, contentType, size: stats.size });
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.on('error', (error: Error) => {
      console.error('[NotesController] Error reading file stream:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream audio file' });
      }
    });
    
    fileStream.pipe(res);
  }


  async createNote(req: Request, res: Response) {
    const { title, patientId, notesText } = req.body;

    if (!req.file) {
      throw new ApiError(400, 'No audio file provided');
    }

    // Get S3 location (multer-s3 stores it in 'location')
    const fileLocation = (req.file as any).location;
    if (!fileLocation) {
      throw new ApiError(500, 'Failed to upload file to S3');
    }

    const fileName = (req.file as any).key?.split('/').pop() || req.file!.filename;

    const noteData = {
      title,
      location: fileLocation,
      fileName,
      patientId,
      audioFilePath: fileLocation, // S3 URL for transcription
      notesText: notesText?.trim() || undefined,
    };

    const newNote = await notesService.createNote(noteData);
    res.status(201).json(newNote);
  }

};

export default new NotesController();