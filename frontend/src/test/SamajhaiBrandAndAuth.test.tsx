import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SamajhaiLogo } from '@/components/brand/SamajhaiLogo';
import { MasteryBadge } from '@/components/ui/MotionPrimitives';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('Samajhai Brand & UI Components', () => {
  it('renders the custom samajhai. wordmark across variants', () => {
    render(
      <ThemeProvider>
        <SamajhaiLogo variant="horizontal" />
      </ThemeProvider>
    );
    expect(screen.getByText(/samajhai/i)).toBeInTheDocument();
  });

  it('renders deterministic mastery badges accurately', () => {
    render(
      <>
        <MasteryBadge level="strong" score={92} />
        <MasteryBadge level="not_assessed" />
      </>
    );
    expect(screen.getByText('Strong')).toBeInTheDocument();
    expect(screen.getByText('Not Enough Data')).toBeInTheDocument();
  });

  it('renders the Samajhai landing page hero and interactive gap demo', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getByText("Don't Just Learn. Understand.")).toBeInTheDocument();
    expect(screen.getAllByText('Start Learning').length).toBeGreaterThan(0);

    const toggleUrdu = screen.getByRole('button', { name: /Urdu Conceptual Bridge/i });
    fireEvent.click(toggleUrdu);
    expect(screen.getByRole('button', { name: /Show Urdu Conceptual Bridge/i })).toBeInTheDocument();
  });

  it('validates auth mode switching between Sign in and Create account', () => {
    renderWithProviders(<AuthPage />);
    expect(screen.getByText('Welcome back')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Start understanding deeply')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toBeInTheDocument();
  });
});
