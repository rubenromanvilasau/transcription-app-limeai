import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calculateAge, formatDate, formatDateShort } from '../../src/utils/date';

describe('date utilities', () => {
  describe('formatDate', () => {
    it('should format date correctly', () => {
      const date = '2024-01-15T12:00:00';

      const result = formatDate(date);

      expect(result).toMatch(/January \d+, 2024/);
      expect(result).toContain('2024');
    });

    it('should handle different dates', () => {
      const date = '2023-12-25T12:00:00';

      const result = formatDate(date);

      expect(result).toMatch(/December \d+, 2023/);
      expect(result).toContain('2023');
    });

    it('should handle date string without time', () => {
      const date = '2024-06-15';

      const result = formatDate(date);

      expect(result).toContain('June');
      expect(result).toContain('2024');
    });
  });

  describe('formatDateShort', () => {
    it('should format date in short format', () => {
      const date = '2024-01-15T12:00:00';

      const result = formatDateShort(date);

      expect(result).toMatch(/Jan \d+, 2024/);
      expect(result).toContain('2024');
    });

    it('should handle different months', () => {
      const date = '2024-12-25T12:00:00';

      const result = formatDateShort(date);

      expect(result).toMatch(/Dec \d+, 2024/);
      expect(result).toContain('2024');
    });
  });

  describe('calculateAge', () => {
    beforeEach(() => {
      // Mock current date to 2024-06-15 for consistent testing
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-06-15'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should calculate age correctly for person born before birthday this year', () => {
      const birthDate = '1990-01-15';

      const result = calculateAge(birthDate);

      expect(result).toBe(34);
    });

    it('should calculate age correctly for person born after birthday this year', () => {
      const birthDate = '1990-12-25';

      const result = calculateAge(birthDate);

      expect(result).toBe(33);
    });

    it('should calculate age correctly for person with birthday today', () => {
      const birthDate = '1990-06-15';

      const result = calculateAge(birthDate);

      expect(result).toBe(34);
    });

    it('should calculate age correctly for person with birthday tomorrow', () => {
      const birthDate = '1990-06-16';

      const result = calculateAge(birthDate);

      expect(result).toBe(33);
    });

    it('should handle leap year birthdays', () => {
      const birthDate = '2000-02-29';

      const result = calculateAge(birthDate);

      expect(result).toBe(24);
    });

    it('should handle same month different day', () => {
      const birthDate = '2000-06-20';

      const result = calculateAge(birthDate);

      expect(result).toBe(23);
    });
  });
});

