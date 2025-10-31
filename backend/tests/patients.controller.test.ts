import type { Request, Response } from 'express';
import { ApiError } from '../src/middleware/errorHandler.ts';
import { mockPrismaClient } from './__mocks__/prisma-client.ts';
import PatientsController from '../src/controllers/patients.controller';
import PatientsService from '../src/services/patients.service';

// Mock prisma
jest.mock('../src/lib/prisma.ts', () => ({
  prisma: mockPrismaClient,
}));

jest.mock('../src/services/patients.service.ts');

const mockPatientsService = PatientsService as jest.Mocked<typeof PatientsService>;

// Mock AWS SDK (in case it's imported anywhere)
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
}));

describe('PatientsController', () => {
  const patientsController = PatientsController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockReq = {
      params: {},
    };

    mockRes = {
      json: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
    };
  });

  describe('getPatients', () => {
    it('should return all patients successfully', async () => {
      // Arrange
      const mockPatients = [
        {
          id: '1',
          name: 'John Doe',
          dateOfBirth: new Date('1990-01-01'),
          email: 'john@example.com',
          phone: '555-0100',
          address: '123 Main St',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPatientsService.getPatients.mockResolvedValue(mockPatients);

      // Act
      await patientsController.getPatients(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockPatientsService.getPatients).toHaveBeenCalledTimes(1);
      expect(mockRes.json).toHaveBeenCalledWith(mockPatients);
    });

    it('should return empty array when no patients exist', async () => {
      // Arrange
      mockPatientsService.getPatients.mockResolvedValue([]);

      // Act
      await patientsController.getPatients(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockRes.json).toHaveBeenCalledWith([]);
    });

    it('should propagate service errors', async () => {
      // Arrange
      const error = new Error('Service error');
      mockPatientsService.getPatients.mockRejectedValue(error);

      // Act & Assert
      await expect(
        patientsController.getPatients(mockReq as Request, mockRes as Response)
      ).rejects.toThrow('Service error');
    });
  });

  describe('getPatientById', () => {
    it('should return patient when found', async () => {
      // Arrange
      const mockPatient = {
        id: '123',
        name: 'John Doe',
        dateOfBirth: new Date('1990-01-01'),
        email: 'john@example.com',
        phone: '555-0100',
        address: '123 Main St',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockReq.params = { id: '123' };
      mockPatientsService.getPatientById.mockResolvedValue(mockPatient);

      // Act
      await patientsController.getPatientById(mockReq as Request, mockRes as Response);

      // Assert
      expect(mockPatientsService.getPatientById).toHaveBeenCalledWith('123');
      expect(mockRes.json).toHaveBeenCalledWith(mockPatient);
    });

    it('should throw ApiError 404 when patient not found', async () => {
      // Arrange
      mockReq.params = { id: 'non-existent' };
      mockPatientsService.getPatientById.mockResolvedValue(null);

      // Act & Assert
      await expect(
        patientsController.getPatientById(mockReq as Request, mockRes as Response)
      ).rejects.toThrow(ApiError);

      await expect(
        patientsController.getPatientById(mockReq as Request, mockRes as Response)
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Patient not found',
      });
    });

    it('should propagate service errors', async () => {
      // Arrange
      mockReq.params = { id: '123' };
      mockPatientsService.getPatientById.mockRejectedValue(new Error('DB error'));

      // Act & Assert
      await expect(
        patientsController.getPatientById(mockReq as Request, mockRes as Response)
      ).rejects.toThrow('DB error');
    });
  });
});

