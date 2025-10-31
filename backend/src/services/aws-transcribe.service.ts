import { TranscribeClient, StartTranscriptionJobCommand, GetTranscriptionJobCommand, MediaFormat, LanguageCode } from '@aws-sdk/client-transcribe';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env.js';
import s3Service from './s3.service.js';

class AWSTranscribeService {
  private transcribeClient: TranscribeClient;
  private inputBucket: string;
  private outputBucket: string;
  private transcribeRoleArn: string;

  constructor() {
    // Initialize Transcribe client
    this.transcribeClient = new TranscribeClient({
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
      },
    });

    // Get configuration from environment
    this.inputBucket = env.AWS_TRANSCRIBE_INPUT_BUCKET!;
    this.outputBucket = env.AWS_TRANSCRIBE_OUTPUT_BUCKET!;
    this.transcribeRoleArn = env.AWS_TRANSCRIBE_ROLE_ARN!;

    // Validate required environment variables
    if (!this.inputBucket || !this.outputBucket || !this.transcribeRoleArn) {
      throw new Error('Missing required AWS environment variables for Transcribe service');
    }
  }

  /**
   * Upload audio file to S3 input bucket
   * Uses s3Service to handle the upload
   */
  private async uploadAudioToS3(audioFilePath: string, fileName: string): Promise<string> {
    try {
      const fileKey = `audio-uploads/${uuidv4()}/${fileName}`;
      const fileContent = fs.readFileSync(audioFilePath);
      const contentType = this.getContentType(fileName);
      
      const s3Url = await s3Service.uploadFile(
        this.inputBucket,
        fileKey,
        fileContent,
        contentType
      );
      
      console.log(`[AWSTranscribeService] Audio uploaded to S3: ${s3Url}`);
      return s3Url;
    } catch (error) {
      console.error('[AWSTranscribeService] Error uploading to S3:', error);
      throw new Error('Failed to upload audio to S3', { cause: error });
    }
  }

  /**
   * Start transcription job with AWS Transcribe
   */
  private async startTranscriptionJob(
    s3AudioUrl: string, 
    fileName: string, 
    languageCode: LanguageCode = LanguageCode.EN_US
  ): Promise<string> {
    try {
      const jobId = `transcription-${uuidv4()}`;

      const command = new StartTranscriptionJobCommand({
        TranscriptionJobName: jobId,
        Media: {
          MediaFileUri: s3AudioUrl,
        },
        MediaFormat: this.getMediaFormat(fileName),
        LanguageCode: languageCode,
        OutputBucketName: this.outputBucket,
        OutputKey: `transcriptions/${jobId}/`,
        Settings: {
          ShowSpeakerLabels: true,
          MaxSpeakerLabels: 10,
        },
        JobExecutionSettings: {
          AllowDeferredExecution: false,
          DataAccessRoleArn: this.transcribeRoleArn,
        },
        ContentRedaction: {
          RedactionType: 'PII',
          RedactionOutput: 'redacted',
        },
      });

      await this.transcribeClient.send(command);
      
      console.log(`[AWSTranscribeService] Transcription job started: ${jobId}`);
      
      return jobId;
    } catch (error) {
      console.error('[AWSTranscribeService] Error starting transcription job:', error);
      throw new Error('Failed to start transcription job', { cause: error });
    }
  }

  /**
   * Get transcription job status from AWS Transcribe
   */
  async getTranscriptionJobStatus(jobId: string): Promise<any> {
    try {
      const command = new GetTranscriptionJobCommand({
        TranscriptionJobName: jobId,
      });

      const response = await this.transcribeClient.send(command);
      return response;
    } catch (error) {
      console.error('[AWSTranscribeService] Error getting job status:', error);
      throw new Error('Failed to get transcription job status', { cause: error });
    }
  }

  /**
   * Fetch transcription text from S3 output bucket
   * AWS Transcribe outputs a JSON file with the transcript
   * Formats output with speaker labels if available
   */
  async getTranscriptionFromS3(jobId: string): Promise<string> {
    try {
      console.log(`[AWSTranscribeService] Fetching transcription for job: ${jobId}`);

      // List files in the job output directory
      const objects = await s3Service.listObjectsWithMetadata(
        this.outputBucket,
        `transcriptions/${jobId}/`
      );

      if (objects.length === 0) {
        throw new Error(`No files found for job ${jobId}`);
      }

      // Find the JSON transcript file (usually redacted.json or .json)
      const jsonFile = objects.find(
        (file) => file.Key?.endsWith('.json') && file.Key?.includes('redacted')
      ) || objects.find((file) => file.Key?.endsWith('.json'));

      if (!jsonFile?.Key) {
        throw new Error(`No JSON transcript found for job ${jobId}`);
      }

      console.log(`[AWSTranscribeService] Found transcript file: ${jsonFile.Key}`);

      // Download and parse the JSON file using s3Service
      const jsonText = await s3Service.getObject(this.outputBucket, jsonFile.Key);
      const transcriptData = JSON.parse(jsonText);

      // Check if we have speaker labels and items
      const hasItems = transcriptData.results?.items && transcriptData.results.items.length > 0;
      const hasSpeakerLabels = hasItems && transcriptData.results.items.some((item: any) => item.speaker_label);

      let formattedTranscript: string;

      if (hasSpeakerLabels) {
        // Format transcription with speaker labels
        formattedTranscript = this.formatTranscriptWithSpeakers(transcriptData.results.items);
      } else {
        // Fall back to simple transcript if no speaker labels available
        const transcript = transcriptData.results.transcripts[0].transcript;
        if (!transcript) {
          throw new Error(`No transcript text found in file: ${jsonFile.Key}`);
        }
        formattedTranscript = transcript;
      }

      console.log(`[AWSTranscribeService] Transcription fetched successfully, length: ${formattedTranscript.length}`);

      return formattedTranscript;
    } catch (error) {
      console.error('[AWSTranscribeService] Error fetching transcription from S3:', error);
      throw new Error('Failed to fetch transcription from S3', { cause: error });
    }
  }

  /**
   * Format transcript with speaker labels for better readability
   * Groups words by speaker and formats as "Speaker X: text"
   */
  private formatTranscriptWithSpeakers(items: any[]): string {
    const lines: string[] = [];
    let currentSpeaker: string | null = null;
    let currentText: string[] = [];

    for (const item of items) {
      // Skip non-pronunciation items
      if (item.type !== 'pronunciation') {
        continue;
      }

      const speaker = item.speaker_label || 'Unknown';
      const word = item.alternatives?.[0]?.content || '';

      // If speaker changed, save previous speaker's line
      if (speaker !== currentSpeaker && currentText.length > 0 && currentSpeaker) {
        const speakerName = this.formatSpeakerLabel(currentSpeaker);
        lines.push(`${speakerName}: ${currentText.join(' ')}`);
        currentText = [];
      }

      currentSpeaker = speaker;
      if (word) {
        currentText.push(word);
      }
    }

    // Add the last speaker's line
    if (currentText.length > 0 && currentSpeaker) {
      const speakerName = this.formatSpeakerLabel(currentSpeaker);
      lines.push(`${speakerName}: ${currentText.join(' ')}`);
    }

    return lines.join('\n\n');
  }

  /**
   * Convert speaker label to human-readable format
   * spk_0 -> Person 1, spk_1 -> Person 2, etc.
   */
  private formatSpeakerLabel(label: string | null | undefined): string {
    if (!label) return 'Unknown';
    
    const match = label.match(/spk_(\d+)/);
    if (match && match[1]) {
      const speakerNumber = parseInt(match[1], 10) + 1;
      return `Person ${speakerNumber}`;
    }
    
    return label;
  }

  /**
   * Get content type based on file extension
   */
  private getContentType(fileName: string): string {
    const ext = path.extname(fileName).toLowerCase();
    const contentTypes: { [key: string]: string } = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.webm': 'audio/webm',
      '.m4a': 'audio/mp4',
      '.flac': 'audio/flac',
    };
    return contentTypes[ext] || 'audio/mpeg';
  }

  /**
   * Get media format for Transcribe based on file extension
   */
  private getMediaFormat(fileName: string): MediaFormat {
    const ext = path.extname(fileName).toLowerCase();
    const formats: { [key: string]: MediaFormat } = {
      '.mp3': 'mp3',
      '.wav': 'wav',
      '.ogg': 'ogg',
      '.webm': 'webm',
      '.m4a': 'mp4',
      '.flac': 'flac',
    };
    return formats[ext] || 'mp3';
  }

  /**
   * Process audio file: upload to S3 and start transcription
   * If audioFilePath is already an S3 URL (s3://...), use it directly
   * If it's a local path, upload it first
   */
  async processAudioFile(audioFilePath: string, fileName: string): Promise<{
    jobId: string;
    s3Url: string;
    status: string;
  }> {
    try {
      console.log('[AWSTranscribeService] Processing audio file...', { fileName, audioFilePath });

      let s3Url: string;

      // Check if audioFilePath is already an S3 URL
      if (audioFilePath.startsWith('s3://')) {
        console.log('[AWSTranscribeService] Audio already in S3, skipping upload');
        s3Url = audioFilePath;
      } else {
        // Upload local file to S3
        console.log('[AWSTranscribeService] Uploading local file to S3...');
        s3Url = await this.uploadAudioToS3(audioFilePath, fileName);
      }
      
      // Start transcription job
      const jobId = await this.startTranscriptionJob(s3Url, fileName);
      
      console.log('[AWSTranscribeService] Audio processing initiated:', { jobId, s3Url });
      
      return {
        jobId,
        s3Url,
        status: 'PENDING',
      };
    } catch (error) {
      console.error('[AWSTranscribeService] Error processing audio file:', error);
      throw new Error('Failed to process audio file', { cause: error });
    }
  }
}

export default new AWSTranscribeService();
