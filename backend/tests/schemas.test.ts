import { createPatientSchema } from '../src/schemas/patient.schema.ts';
import { createNoteSchema } from '../src/schemas/note.schema.ts';

describe('Patient Schema', () => {
  describe('createPatientSchema', () => {
    it('should validate correct patient data', () => {
      // Arrange
      const validData = {
        name: 'John Doe',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
        email: 'john@example.com',
        phone: '555-0100',
        address: '123 Main St',
      };

      // Act
      const result = createPatientSchema.safeParse(validData);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validData);
      }
    });

    it('should validate patient with minimal required fields', () => {
      // Arrange
      const minimalData = {
        name: 'John Doe',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
      };

      // Act
      const result = createPatientSchema.safeParse(minimalData);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject empty name', () => {
      // Arrange
      const invalidData = {
        name: '',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
      };

      // Act
      const result = createPatientSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Name is required');
      }
    });

    it('should reject name that is too long', () => {
      // Arrange
      const invalidData = {
        name: 'A'.repeat(256),
        dateOfBirth: '1990-01-01T00:00:00.000Z',
      };

      // Act
      const result = createPatientSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Name is too long');
      }
    });

    it('should reject missing name', () => {
      // Arrange
      const invalidData = {
        dateOfBirth: '1990-01-01T00:00:00.000Z',
      };

      // Act
      const result = createPatientSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject invalid email format', () => {
      // Arrange
      const invalidData = {
        name: 'John Doe',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
        email: 'not-an-email',
      };

      // Act
      const result = createPatientSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Invalid email');
      }
    });

    it('should accept valid email', () => {
      // Arrange
      const validData = {
        name: 'John Doe',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
        email: 'john.doe@example.com',
      };

      // Act
      const result = createPatientSchema.safeParse(validData);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should accept Date object for dateOfBirth', () => {
      // Arrange
      const validData = {
        name: 'John Doe',
        dateOfBirth: new Date('1990-01-01'),
      };

      // Act
      const result = createPatientSchema.safeParse(validData);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should accept optional fields as undefined', () => {
      // Arrange
      const validData = {
        name: 'John Doe',
        dateOfBirth: '1990-01-01T00:00:00.000Z',
        email: undefined,
        phone: undefined,
        address: undefined,
      };

      // Act
      const result = createPatientSchema.safeParse(validData);

      // Assert
      expect(result.success).toBe(true);
    });
  });
});

describe('Note Schema', () => {
  describe('createNoteSchema', () => {
    it('should validate correct note data', () => {
      // Arrange
      const validData = {
        title: 'Medical Consultation',
        patientId: '550e8400-e29b-41d4-a716-446655440000',
      };

      // Act
      const result = createNoteSchema.safeParse(validData);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validData);
      }
    });

    it('should reject empty title', () => {
      // Arrange
      const invalidData = {
        title: '',
        patientId: '550e8400-e29b-41d4-a716-446655440000',
      };

      // Act
      const result = createNoteSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Title is required');
      }
    });

    it('should reject title that is too long', () => {
      // Arrange
      const invalidData = {
        title: 'A'.repeat(256),
        patientId: '550e8400-e29b-41d4-a716-446655440000',
      };

      // Act
      const result = createNoteSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Title is too long');
      }
    });

    it('should reject invalid UUID for patientId', () => {
      // Arrange
      const invalidData = {
        title: 'Medical Consultation',
        patientId: 'not-a-uuid',
      };

      // Act
      const result = createNoteSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Invalid patient ID');
      }
    });

    it('should reject missing title', () => {
      // Arrange
      const invalidData = {
        patientId: '550e8400-e29b-41d4-a716-446655440000',
      };

      // Act
      const result = createNoteSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject missing patientId', () => {
      // Arrange
      const invalidData = {
        title: 'Medical Consultation',
      };

      // Act
      const result = createNoteSchema.safeParse(invalidData);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should validate with trimmed whitespace', () => {
      // Arrange
      const validData = {
        title: '  Medical Consultation  ',
        patientId: '550e8400-e29b-41d4-a716-446655440000',
      };

      // Act
      const result = createNoteSchema.safeParse(validData);

      // Assert
      // Zod doesn't automatically trim, so this will pass with spaces
      expect(result.success).toBe(true);
    });
  });
});

