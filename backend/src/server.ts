import express from "express";
import indexRoutes from "./routes/index.js";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import { env } from "./config/env.js";
import cors from "cors";
import { startTranscriptionPolling } from "./jobs/transcription-polling.js";
import { errorHandler } from "./middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../uploads/audio');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (for accessing audio files)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const port = env.PORT;

app.use('/api', indexRoutes);

// Error handling middleware
app.use(errorHandler);

// Start transcription polling job
startTranscriptionPolling();

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});