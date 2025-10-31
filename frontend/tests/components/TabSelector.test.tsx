import { FileText, User } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TabSelector from '../../src/components/TabSelector';

describe('TabSelector', () => {
  const mockTabs = [
    {
      id: 'patients',
      label: 'Patients',
      icon: <User className="w-5 h-5" />,
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: <FileText className="w-5 h-5" />,
    },
  ];

  it('should render all tabs', () => {
    render(
      <TabSelector tabs={mockTabs} activeTab="patients" onChange={() => {}} />
    );

    expect(screen.getByText('Patients')).toBeInTheDocument();
    expect(screen.getByText('Notes')).toBeInTheDocument();
  });

  it('should highlight active tab', () => {
    render(
      <TabSelector tabs={mockTabs} activeTab="patients" onChange={() => {}} />
    );

    const patientsTab = screen.getByText('Patients').closest('button');
    const notesTab = screen.getByText('Notes').closest('button');

    expect(patientsTab).toHaveClass('bg-gradient-to-r', 'from-lime-500', 'to-lime-600', 'text-white');
    expect(notesTab).not.toHaveClass('bg-gradient-to-r', 'from-lime-500', 'to-lime-600');
  });

  it('should call onChange when tab is clicked', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <TabSelector tabs={mockTabs} activeTab="patients" onChange={handleChange} />
    );

    const notesTab = screen.getByText('Notes');
    await user.click(notesTab);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('notes');
  });

  it('should call onChange with correct tab id when different tab is clicked', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <TabSelector tabs={mockTabs} activeTab="notes" onChange={handleChange} />
    );

    const patientsTab = screen.getByText('Patients');
    await user.click(patientsTab);

    expect(handleChange).toHaveBeenCalledWith('patients');
  });

  it('should render tabs with icons', () => {
    render(
      <TabSelector tabs={mockTabs} activeTab="patients" onChange={() => {}} />
    );

    const patientsTab = screen.getByText('Patients').closest('button');
    expect(patientsTab).toBeInTheDocument();
    expect(patientsTab?.querySelector('svg')).toBeInTheDocument();
  });

  it('should apply correct classes to inactive tab', () => {
    render(
      <TabSelector tabs={mockTabs} activeTab="patients" onChange={() => {}} />
    );

    const notesTab = screen.getByText('Notes').closest('button');
    expect(notesTab).toHaveClass('text-slate-600', 'hover:bg-slate-50', 'hover:text-slate-900');
  });
});
