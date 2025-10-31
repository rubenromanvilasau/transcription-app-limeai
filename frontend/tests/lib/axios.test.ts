import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { api, getErrorMessage } from '../../src/lib/axios';
import type { AxiosError } from 'axios';

describe('Axios Configuration', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('api instance', () => {
    it('should have baseURL set', () => {
      expect(api.defaults.baseURL).toBeDefined();
      expect(typeof api.defaults.baseURL).toBe('string');
    });

    it('should have correct timeout', () => {
      expect(api.defaults.timeout).toBe(30000);
    });

    it('should have JSON content type header', () => {
      expect(api.defaults.headers['Content-Type']).toBe('application/json');
    });
  });

  describe('getErrorMessage', () => {
    it('should extract error message from Axios error with response data', () => {
      const mockError = {
        response: {
          data: {
            message: 'Custom error message',
          },
        },
        isAxiosError: true,
      } as any;
      
      // Mock axios.isAxiosError to return true for this error
      vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

      const result = getErrorMessage(mockError);

      expect(result).toBe('Custom error message');
    });

    it('should extract error message from Axios error with error field', () => {
      const mockError = {
        response: {
          data: {
            error: 'Error field message',
          },
        },
        isAxiosError: true,
      } as any;
      
      vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

      const result = getErrorMessage(mockError);

      expect(result).toBe('Error field message');
    });

    it('should use error.message as fallback for Axios errors', () => {
      const mockError = {
        message: 'Network error',
        response: {
          data: {},
        },
        isAxiosError: true,
      } as any;
      
      vi.spyOn(axios, 'isAxiosError').mockReturnValue(true);

      const result = getErrorMessage(mockError);

      expect(result).toBe('Network error');
    });

    it('should extract message from Error instance', () => {
      const error = new Error('Standard error message');

      const result = getErrorMessage(error);

      expect(result).toBe('Standard error message');
    });

    it('should return default message for unknown error types', () => {
      const unknownError = { someProperty: 'value' };

      const result = getErrorMessage(unknownError);

      expect(result).toBe('An unexpected error occurred');
    });

    it('should handle null/undefined errors', () => {
      const result = getErrorMessage(null);

      expect(result).toBe('An unexpected error occurred');
    });
  });

  describe('response interceptor', () => {
    it('should handle successful responses', async () => {
      const mockResponse = { data: { success: true }, status: 200 };

      const response = await api.interceptors.response.handlers[0].fulfilled(mockResponse);

      expect(response).toEqual(mockResponse);
    });

    it('should handle 400 Bad Request errors', async () => {
      const mockError = {
        response: {
          status: 400,
          data: { message: 'Bad request' },
        },
      } as AxiosError;

      await expect(
        api.interceptors.response.handlers[0].rejected(mockError)
      ).rejects.toEqual(mockError);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle 401 Unauthorized errors', async () => {
      const mockError = {
        response: {
          status: 401,
          data: {},
        },
      } as AxiosError;

      await expect(
        api.interceptors.response.handlers[0].rejected(mockError)
      ).rejects.toEqual(mockError);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle 404 Not Found errors', async () => {
      const mockError = {
        response: {
          status: 404,
          data: {},
        },
      } as AxiosError;

      await expect(
        api.interceptors.response.handlers[0].rejected(mockError)
      ).rejects.toEqual(mockError);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle 500 Internal Server Error', async () => {
      const mockError = {
        response: {
          status: 500,
          data: {},
        },
      } as AxiosError;

      await expect(
        api.interceptors.response.handlers[0].rejected(mockError)
      ).rejects.toEqual(mockError);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('should handle network errors (no response)', async () => {
      const mockError = {
        request: {},
        message: 'Network Error',
      } as AxiosError;

      await expect(
        api.interceptors.response.handlers[0].rejected(mockError)
      ).rejects.toEqual(mockError);
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });
});
