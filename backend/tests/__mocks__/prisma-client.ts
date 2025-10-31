// Mock de Prisma Client para tests
export const mockPrismaClient = {
  patient: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  note: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  $disconnect: jest.fn(),
  $connect: jest.fn(),
};

export class PrismaClient {
  patient = mockPrismaClient.patient;
  note = mockPrismaClient.note;
  $disconnect = mockPrismaClient.$disconnect;
  $connect = mockPrismaClient.$connect;
}

export type { Patient, Note } from '@prisma/client';
