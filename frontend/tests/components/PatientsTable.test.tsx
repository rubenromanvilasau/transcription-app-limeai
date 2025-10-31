import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PatientsTable from '../../src/components/PatientsTable';
import type { Patient } from '../../src/types';

// Mock TanStack Router
const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

describe('PatientsTable', () => {
  const mockPatients: Array<Patient> = [
    {
      id: 'patient-1',
      name: 'John Doe',
      dateOfBirth: '1990-01-01',
      email: 'john@example.com',
      phone: '555-0100',
      address: '123 Main St',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    {
      id: 'patient-2',
      name: 'Jane Smith',
      dateOfBirth: '1985-05-15',
      email: 'jane@example.com',
      createdAt: '2024-01-02T00:00:00Z',
      updatedAt: '2024-01-02T00:00:00Z',
    },
  ];

  it('should render table header', () => {
    render(<PatientsTable patients={mockPatients} loading={false} error="" />);

    expect(screen.getByText('Patients')).toBeInTheDocument();
  });

  it('should render patients when not loading and no error', () => {
    render(<PatientsTable patients={mockPatients} loading={false} error="" />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('should show loading spinner when loading', () => {
    render(<PatientsTable patients={[]} loading={true} error="" />);

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should show error message when error exists', () => {
    render(<PatientsTable patients={[]} loading={false} error="Failed to load patients" />);

    expect(screen.getByText('Failed to load patients')).toBeInTheDocument();
  });

  it('should show empty state when no patients', () => {
    render(<PatientsTable patients={[]} loading={false} error="" />);

    expect(screen.getByText('No patients found')).toBeInTheDocument();
  });

  it('should render table headers', () => {
    render(<PatientsTable patients={mockPatients} loading={false} error="" />);

    expect(screen.getByText('Patient')).toBeInTheDocument();
    expect(screen.getByText('Contact')).toBeInTheDocument();
    expect(screen.getByText('Age')).toBeInTheDocument();
    expect(screen.getByText('Date of Birth')).toBeInTheDocument();
    expect(screen.getByText('Location')).toBeInTheDocument();
  });
});


