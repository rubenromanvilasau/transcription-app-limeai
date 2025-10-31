import type { Request, Response, NextFunction } from 'express';

export const requireFile = (fieldName: string = 'file') => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'Validation failed',
        details: [{ path: fieldName, message: 'File is required' }]
      });
    }
    next();
  };
};


