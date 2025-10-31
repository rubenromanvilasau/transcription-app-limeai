import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import PatientInfoSidebar from '../../src/components/PatientInfoSidebar';
import type { Patient } from '../../src/types';

describe('PatientInfoSidebar', () => {
  const mockPatient: Patient = {
    id: 'patient-123',
    name: 'John Doe',
    dateOfBirth: '1990-01-15',
    email: 'john@example.com',
    phone: '555-0100',
    address: '123 Main St',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  it('should render patient name', () => {
    render(<PatientInfoSidebar patient={mockPatient} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should render patient age and date of birth', () => {
    render(<PatientInfoSidebar patient={mockPatient} />);

    expect(screen.getByText(/\d+ years/)).toBeInTheDocument();
  });

  it('should render email when provided', () => {
    render(<PatientInfoSidebar patient={mockPatient} />);

    expect(screen.getByText('john@example.com')).toBeInTheDocument();
  });

  it('should render phone when provided', () => {
    render(<PatientInfoSidebar patient={mockPatient} />);

    expect(screen.getByText('555-0100')).toBeInTheDocument();
  });

  it('should render address when provided', () => {
    render(<PatientInfoSidebar patient={mockPatient} />);

    expect(screen.getByText('123 Main St')).toBeInTheDocument();
  });

  it('should not render email when not provided', () => {
    const patientWithoutEmail: Patient = {
      ...mockPatient,
      email: undefined,
    };

    render(<PatientInfoSidebar patient={patientWithoutEmail} />);

    expect(screen.queryByText('john@example.com')).not.toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should not render phone when not provided', () => {
    const patientWithoutPhone: Patient = {
      ...mockPatient,
      phone: undefined,
    };

    render(<PatientInfoSidebar patient={patientWithoutPhone} />);

    expect(screen.queryByText('555-0100')).not.toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should not render address when not provided', () => {
    const patientWithoutAddress: Patient = {
      ...mockPatient,
      address: undefined,
    };

    render(<PatientInfoSidebar patient={patientWithoutAddress} />);

    expect(screen.queryByText('123 Main St')).not.toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});


