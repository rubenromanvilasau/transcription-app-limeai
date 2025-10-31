import type { Request, Response, NextFunction } from 'express';
import { requireFile } from '../src/middleware/validateFile.ts';

describe('ValidateFile Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      file: undefined,
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockNext = jest.fn() as NextFunction;
  });

  describe('requireFile', () => {
    it('should call next when file is present', () => {
      // Arrange
      mockReq.file = {
        fieldname: 'file',
        originalname: 'test.mp3',
        encoding: '7bit',
        mimetype: 'audio/mpeg',
        size: 1024,
        buffer: Buffer.from('test'),
      } as Express.Multer.File;

      const middleware = requireFile('file');

      // Act
      middleware(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockRes.status).not.toHaveBeenCalled();
      expect(mockRes.json).not.toHaveBeenCalled();
    });

    it('should return 400 error when file is missing', () => {
      // Arrange
      mockReq.file = undefined;
      const middleware = requireFile('file');

      // Act
      middleware(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [{ path: 'file', message: 'File is required' }],
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should use custom field name in error message', () => {
      // Arrange
      mockReq.file = undefined;
      const middleware = requireFile('audioFile');

      // Act
      middleware(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [{ path: 'audioFile', message: 'File is required' }],
      });
    });

    it('should use default field name when not provided', () => {
      // Arrange
      mockReq.file = undefined;
      const middleware = requireFile();

      // Act
      middleware(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith({
        error: 'Validation failed',
        details: [{ path: 'file', message: 'File is required' }],
      });
    });

    it('should not call next when file is missing', () => {
      // Arrange
      mockReq.file = undefined;
      const middleware = requireFile();

      // Act
      middleware(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).not.toHaveBeenCalled();
    });
  });
});

