import type { Request, Response, NextFunction } from 'express';
import { ApiError, errorHandler, asyncHandler } from '../src/middleware/errorHandler.ts';

describe('ErrorHandler Middleware', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;
  let consoleErrorSpy: jest.SpiedFunction<typeof console.error>;
  let consoleLogSpy: jest.SpiedFunction<typeof console.log>;

  beforeEach(() => {
    mockReq = {
      path: '/test',
      method: 'GET',
    };

    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    mockNext = jest.fn() as NextFunction;

    // Spy on console methods
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  describe('ApiError', () => {
    it('should create ApiError with statusCode and message', () => {
      // Act
      const error = new ApiError(404, 'Not found');

      // Assert
      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(ApiError);
      expect(error.statusCode).toBe(404);
      expect(error.message).toBe('Not found');
      expect(error.name).toBe('ApiError');
    });

    it('should create ApiError with details', () => {
      // Arrange
      const details = { field: 'email', issue: 'invalid format' };

      // Act
      const error = new ApiError(400, 'Validation failed', details);

      // Assert
      expect(error.statusCode).toBe(400);
      expect(error.message).toBe('Validation failed');
      expect(error.details).toEqual(details);
    });
  });

  describe('errorHandler', () => {
    it('should handle ApiError correctly', () => {
      // Arrange
      const error = new ApiError(400, 'Bad Request', { field: 'test' });
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      // Act
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Bad Request',
          statusCode: 400,
          timestamp: expect.any(String),
        })
      );

      // Restore
      process.env.NODE_ENV = originalEnv;
    });

    it('should include details in development mode', () => {
      // Arrange
      const error = new ApiError(400, 'Bad Request', { field: 'test' });
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      // Act
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Bad Request',
          statusCode: 400,
          details: { field: 'test' },
        })
      );

      // Restore
      process.env.NODE_ENV = originalEnv;
    });

    it('should handle generic Error as 500 Internal Server Error', () => {
      // Arrange
      const error = new Error('Something went wrong');
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      // Act
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Internal Server Error',
          statusCode: 500,
          timestamp: expect.any(String),
        })
      );

      // Restore
      process.env.NODE_ENV = originalEnv;
    });

    it('should include error message in development mode for generic errors', () => {
      // Arrange
      const error = new Error('Database connection failed');
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      // Act
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: 'Internal Server Error',
          statusCode: 500,
          message: 'Database connection failed',
        })
      );

      // Restore
      process.env.NODE_ENV = originalEnv;
    });

    it('should log error details', () => {
      // Arrange
      const error = new ApiError(404, 'Not found');

      // Act
      errorHandler(error, mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });

  describe('asyncHandler', () => {
    it('should call async function and return result', async () => {
      // Arrange
      const asyncFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = asyncHandler(asyncFn);

      // Act
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(asyncFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should catch errors and call next with error', async () => {
      // Arrange
      const error = new Error('Async error');
      const asyncFn = jest.fn().mockRejectedValue(error);
      const wrappedFn = asyncHandler(asyncFn);

      // Act
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(asyncFn).toHaveBeenCalledWith(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledWith(error);
    });

    it('should handle rejected promises', async () => {
      // Arrange
      const error = new Error('Rejected promise error');
      const asyncFn = jest.fn().mockRejectedValue(error);
      const wrappedFn = asyncHandler(asyncFn);

      // Act
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalledWith(error);
    });

    it('should work with ApiError', async () => {
      // Arrange
      const apiError = new ApiError(403, 'Forbidden');
      const asyncFn = jest.fn().mockRejectedValue(apiError);
      const wrappedFn = asyncHandler(asyncFn);

      // Act
      await wrappedFn(mockReq as Request, mockRes as Response, mockNext);

      // Assert
      expect(mockNext).toHaveBeenCalledWith(apiError);
    });
  });
});

