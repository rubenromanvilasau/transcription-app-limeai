import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  // Server (port)
  PORT: z.string().default('3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Database (PostgreSQL)
  DATABASE_URL: z.string().url(),
  
  // AWS Transcribe Configuration
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_TRANSCRIBE_INPUT_BUCKET: z.string().optional(),
  AWS_TRANSCRIBE_OUTPUT_BUCKET: z.string().optional(),
  AWS_TRANSCRIBE_ROLE_ARN: z.string().optional(),
}).refine((data) => {
  // If AWS credentials are provided, all are required
  if (data.AWS_ACCESS_KEY_ID) {
    return !!(
      data.AWS_REGION &&
      data.AWS_ACCESS_KEY_ID &&
      data.AWS_SECRET_ACCESS_KEY &&
      data.AWS_TRANSCRIBE_INPUT_BUCKET &&
      data.AWS_TRANSCRIBE_OUTPUT_BUCKET &&
      data.AWS_TRANSCRIBE_ROLE_ARN
    );
  }
  return true;
}, {
  message: 'All AWS configuration is required when AWS_ACCESS_KEY_ID is set',
});

export type Env = z.infer<typeof envSchema>;

// Validate environment variables at startup
const parseEnv = () => {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Invalid environment variables:');
      error.errors.forEach((err) => {
        console.error(`  - ${err.path.join('.')}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
};

export const env = parseEnv();

