import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import DashboardHeader from '../../src/components/DashboardHeader';

describe('DashboardHeader', () => {
  it('should render header with title', () => {
    render(<DashboardHeader />);

    expect(screen.getByText('Medical Transcriptions')).toBeInTheDocument();
  });

  it('should render subtitle', () => {
    render(<DashboardHeader />);

    expect(screen.getByText('Patient Management System')).toBeInTheDocument();
  });

  it('should have correct header structure', () => {
    render(<DashboardHeader />);

    const header = screen.getByText('Medical Transcriptions').closest('header');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('bg-gradient-to-r', 'from-lime-500', 'to-lime-600', 'shadow-lg');
  });

  it('should render header elements', () => {
    render(<DashboardHeader />);

    expect(screen.getByText('Medical Transcriptions')).toBeInTheDocument();
    expect(screen.getByText('Patient Management System')).toBeInTheDocument();
  });
});
