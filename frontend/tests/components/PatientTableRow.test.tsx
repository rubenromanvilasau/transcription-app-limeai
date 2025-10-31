import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PatientTableRow from '../../src/components/PatientTableRow';
import type { Patient } from '../../src/types';

// Mock TanStack Router BEFORE component import
const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

describe('PatientTableRow', () => {
  const mockPatient: Patient = {
    id: 'patient-123',
    name: 'John Doe',
    dateOfBirth: '1990-01-01',
    email: 'john@example.com',
    phone: '555-0100',
    address: '123 Main St',
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render patient name', () => {
    render(<PatientTableRow patient={mockPatient} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should render patient initial in avatar', () => {
    render(<PatientTableRow patient={mockPatient} />);

    expect(screen.getByText('J')).toBeInTheDocument();
  });

  it('should render email when provided', () => {
    render(<PatientTableRow patient={mockPatient} />);

    expect(screen.getByText('john@example.com')).toBeInTheDocument();
  });

  it('should render phone when provided', () => {
    render(<PatientTableRow patient={mockPatient} />);

    expect(screen.getByText('555-0100')).toBeInTheDocument();
  });

  it('should render address when provided', () => {
    render(<PatientTableRow patient={mockPatient} />);

    expect(screen.getByText('123 Main St')).toBeInTheDocument();
  });

  it('should display "No address" when address is not provided', () => {
    const patientWithoutAddress: Patient = {
      ...mockPatient,
      address: undefined,
    };

    render(<PatientTableRow patient={patientWithoutAddress} />);

    expect(screen.getByText('No address')).toBeInTheDocument();
  });

  it('should calculate and display age', () => {
    render(<PatientTableRow patient={mockPatient} />);

    const ageText = screen.getByText(/\d+ years/);
    expect(ageText).toBeInTheDocument();
  });

  it('should navigate to patient page when row is clicked', async () => {
    const user = userEvent.setup();
    render(<PatientTableRow patient={mockPatient} />);

    const row = screen.getByText('John Doe').closest('tr');
    if (row) {
      await user.click(row);
    }

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/patients/patient-123' });
  });

  it('should handle patient without email', () => {
    const patientWithoutEmail: Patient = {
      ...mockPatient,
      email: undefined,
    };

    render(<PatientTableRow patient={patientWithoutEmail} />);

    expect(screen.queryByText('john@example.com')).not.toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should handle patient without phone', () => {
    const patientWithoutPhone: Patient = {
      ...mockPatient,
      phone: undefined,
    };

    render(<PatientTableRow patient={patientWithoutPhone} />);

    expect(screen.queryByText('555-0100')).not.toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });
});
