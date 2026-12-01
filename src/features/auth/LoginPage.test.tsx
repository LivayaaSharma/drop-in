import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';

// Mock Supabase authentication and database requests.
const { mockSignInWithPassword, mockSelect, mockEq, mockSingle, mockSignOut } =
  vi.hoisted(() => ({
    mockSignInWithPassword: vi.fn(),
    mockSelect: vi.fn(),
    mockEq: vi.fn(),
    mockSingle: vi.fn(),
    mockSignOut: vi.fn(),
  }));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signOut: mockSignOut,
    },
    from: vi.fn(() => ({
      select: mockSelect,
    })),
  },
}));

// Mock navigation so we can check where the user gets redirected.
const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>(
    'react-router-dom',
  );

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function renderLoginPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockSignInWithPassword.mockReset();
    mockSignOut.mockReset();

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockReturnValue({
      single: mockSingle,
    });
  });

  it('shows an error when the password is incorrect', async () => {
    const user = userEvent.setup();

    mockSignInWithPassword.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid login credentials' },
    });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/university email/i),
      'student@ucr.edu',
    );

    await user.type(
      screen.getByLabelText(/password/i),
      'wrongpassword',
    );

    await user.click(screen.getByRole('button', { name: /log in/i }));

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Incorrect email or password.');

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('redirects a student to the dashboard after login', async () => {
    const user = userEvent.setup();

    mockSignInWithPassword.mockResolvedValue({
      data: {
        user: { id: 'student-123' },
      },
      error: null,
    });

    mockSingle.mockResolvedValue({
      data: { role: 'student' },
      error: null,
    });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/university email/i),
      'student@ucr.edu',
    );

    await user.type(
      screen.getByLabelText(/password/i),
      'correctpassword',
    );

    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('redirects a tutor to the tutor page after login', async () => {
    const user = userEvent.setup();

    mockSignInWithPassword.mockResolvedValue({
      data: {
        user: { id: 'tutor-123' },
      },
      error: null,
    });

    mockSingle.mockResolvedValue({
      data: { role: 'tutor' },
      error: null,
    });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/university email/i),
      'tutor@ucr.edu',
    );

    await user.type(
      screen.getByLabelText(/password/i),
      'correctpassword',
    );

    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/tutor');
    });
  });
});