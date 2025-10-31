import type { Request, Response, NextFunction } from 'express';

// Custom error class for API errors
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Error handling middleware
export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.log(err);
  console.error('[ErrorHandler]', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    details: err instanceof ApiError ? err.details : undefined,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      statusCode: err.statusCode,
      ...(process.env.NODE_ENV === 'development' && { details: err.details }),
      timestamp: new Date().toISOString()
    });
  }

  // Generic error handling
  res.status(500).json({
    error: 'Internal Server Error',
    statusCode: 500,
    ...(process.env.NODE_ENV === 'development' && { message: err.message }),
    timestamp: new Date().toISOString()
  });
};

// Wrapper to convert async functions to express handlers
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
