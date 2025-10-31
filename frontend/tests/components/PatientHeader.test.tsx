import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PatientHeader from '../../src/components/PatientHeader';
import type { Patient } from '../../src/types';

// Mock TanStack Router BEFORE component import
const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

describe('PatientHeader', () => {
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
    render(<PatientHeader patient={mockPatient} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should render patient initial in avatar', () => {
    render(<PatientHeader patient={mockPatient} />);

    expect(screen.getByText('J')).toBeInTheDocument();
  });

  it('should navigate to home when back button is clicked', async () => {
    const user = userEvent.setup();
    render(<PatientHeader patient={mockPatient} />);

    const backButton = screen.getByText('Back to Patients');
    await user.click(backButton);

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/' });
  });

  it('should render back button', () => {
    render(<PatientHeader patient={mockPatient} />);

    expect(screen.getByText('Back to Patients')).toBeInTheDocument();
  });
});
