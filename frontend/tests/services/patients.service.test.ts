import { describe, it, expect, vi, beforeEach } from 'vitest';
import patientsService from '../../src/services/patients.service';
import { api } from '../../src/lib/axios';
import type { Patient } from '../../src/types';

// Mock axios
vi.mock('../../src/lib/axios', () => ({
  api: {
    get: vi.fn(),
  },
}));

describe('PatientsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAllPatients', () => {
    it('should return all patients successfully', async () => {
      const mockPatients: Patient[] = [
        {
          id: '1',
          name: 'John Doe',
          dateOfBirth: '1990-01-01',
          email: 'john@example.com',
          phone: '555-0100',
          address: '123 Main St',
          createdAt: '2024-01-01T00:00:00Z',
          updatedAt: '2024-01-01T00:00:00Z',
        },
        {
          id: '2',
          name: 'Jane Smith',
          dateOfBirth: '1985-05-15',
          email: 'jane@example.com',
          createdAt: '2024-01-02T00:00:00Z',
          updatedAt: '2024-01-02T00:00:00Z',
        },
      ];

      vi.mocked(api.get).mockResolvedValue({ data: mockPatients });

      const result = await patientsService.getAllPatients();

      expect(result).toEqual(mockPatients);
      expect(api.get).toHaveBeenCalledWith('/patients');
      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('should return empty array when no patients exist', async () => {
      vi.mocked(api.get).mockResolvedValue({ data: [] });

      const result = await patientsService.getAllPatients();

      expect(result).toEqual([]);
      expect(api.get).toHaveBeenCalledWith('/patients');
    });

    it('should throw error when API call fails', async () => {
      const error = new Error('Network error');
      vi.mocked(api.get).mockRejectedValue(error);

      await expect(patientsService.getAllPatients()).rejects.toThrow('Network error');
      expect(api.get).toHaveBeenCalledWith('/patients');
    });
  });

  describe('getPatientById', () => {
    it('should return patient by id successfully', async () => {
      const mockPatient: Patient = {
        id: '123',
        name: 'John Doe',
        dateOfBirth: '1990-01-01',
        email: 'john@example.com',
        phone: '555-0100',
        address: '123 Main St',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
      };

      vi.mocked(api.get).mockResolvedValue({ data: mockPatient });

      const result = await patientsService.getPatientById('123');

      expect(result).toEqual(mockPatient);
      expect(api.get).toHaveBeenCalledWith('/patients/123');
      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('should throw error when patient not found', async () => {
      const error = new Error('Not Found');
      vi.mocked(api.get).mockRejectedValue(error);

      await expect(patientsService.getPatientById('non-existent')).rejects.toThrow('Not Found');
      expect(api.get).toHaveBeenCalledWith('/patients/non-existent');
    });

    it('should throw error when API call fails', async () => {
      const error = new Error('Network error');
      vi.mocked(api.get).mockRejectedValue(error);

      await expect(patientsService.getPatientById('123')).rejects.toThrow('Network error');
    });
  });
});
