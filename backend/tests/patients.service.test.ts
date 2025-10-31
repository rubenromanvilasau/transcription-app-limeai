import type { Patient } from '@prisma/client';
import { mockPrismaClient } from './__mocks__/prisma-client.ts';
import PatientsService from '../src/services/patients.service';

// Mock prisma
jest.mock('../src/lib/prisma.ts', () => ({
  prisma: mockPrismaClient,
}));

// Mock AWS SDK (in case it's imported anywhere)
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
}));

describe('PatientsService', () => {
  const patientsService = PatientsService;

  beforeEach(() => {
    jest.clearAllMocks();
    // Silenciar console.error durante los tests para evitar ruido
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restaurar console.error después de cada test
    jest.restoreAllMocks();
  });

  describe('getPatients', () => {
    it('should return all patients ordered by createdAt desc', async () => {
      // Arrange
      const mockPatients: Patient[] = [
        {
          id: '1',
          name: 'John Doe',
          dateOfBirth: new Date('1990-01-01'),
          email: 'john@example.com',
          phone: '555-0100',
          address: '123 Main St',
          createdAt: new Date('2024-01-02'),
          updatedAt: new Date('2024-01-02'),
        },
        {
          id: '2',
          name: 'Jane Smith',
          dateOfBirth: new Date('1985-05-15'),
          email: 'jane@example.com',
          phone: '555-0101',
          address: '456 Oak Ave',
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ];

      mockPrismaClient.patient.findMany.mockResolvedValue(mockPatients);

      // Act
      const result = await patientsService.getPatients();

      // Assert
      expect(result).toEqual(mockPatients);
      expect(mockPrismaClient.patient.findMany).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
      expect(mockPrismaClient.patient.findMany).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no patients exist', async () => {
      // Arrange
      mockPrismaClient.patient.findMany.mockResolvedValue([]);

      // Act
      const result = await patientsService.getPatients();

      // Assert
      expect(result).toEqual([]);
      expect(mockPrismaClient.patient.findMany).toHaveBeenCalledTimes(1);
    });

    it('should throw error when database fails', async () => {
      // Arrange
      const dbError = new Error('Database connection failed');
      mockPrismaClient.patient.findMany.mockRejectedValue(dbError);

      // Act & Assert
      await expect(patientsService.getPatients()).rejects.toThrow('Database connection failed');
      expect(mockPrismaClient.patient.findMany).toHaveBeenCalledTimes(1);
    });
  });

  describe('getPatientById', () => {
    it('should return patient when found', async () => {
      // Arrange
      const mockPatient: Patient = {
        id: '123',
        name: 'John Doe',
        dateOfBirth: new Date('1990-01-01'),
        email: 'john@example.com',
        phone: '555-0100',
        address: '123 Main St',
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      mockPrismaClient.patient.findUnique.mockResolvedValue(mockPatient);

      // Act
      const result = await patientsService.getPatientById('123');

      // Assert
      expect(result).toEqual(mockPatient);
      expect(mockPrismaClient.patient.findUnique).toHaveBeenCalledWith({
        where: { id: '123' },
      });
      expect(mockPrismaClient.patient.findUnique).toHaveBeenCalledTimes(1);
    });

    it('should return null when patient not found', async () => {
      // Arrange
      mockPrismaClient.patient.findUnique.mockResolvedValue(null);

      // Act
      const result = await patientsService.getPatientById('non-existent-id');

      // Assert
      expect(result).toBeNull();
      expect(mockPrismaClient.patient.findUnique).toHaveBeenCalledWith({
        where: { id: 'non-existent-id' },
      });
    });

    it('should throw error when database fails', async () => {
      // Arrange
      const dbError = new Error('Database error');
      mockPrismaClient.patient.findUnique.mockRejectedValue(dbError);

      // Act & Assert
      await expect(patientsService.getPatientById('123')).rejects.toThrow('Database error');
      expect(mockPrismaClient.patient.findUnique).toHaveBeenCalledTimes(1);
    });
  });
});

