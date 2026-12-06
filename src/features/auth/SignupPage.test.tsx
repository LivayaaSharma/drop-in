import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import SignupPage from './SignupPage';

const { mockSignUp, mockNavigate } = vi.hoisted(() => ({
  mockSignUp: vi.fn(),
  mockNavigate: vi.fn(),
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: mockSignUp,
    },
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>(
    'react-router-dom',
  );

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function renderSignupPage() {
  return render(
    <MemoryRouter>
      <SignupPage />
    </MemoryRouter>,
  );
}

async function fillSignupForm(
  user: ReturnType<typeof userEvent.setup>,
  password = 'password123',
  confirmPassword = password,
) {
  await user.type(screen.getByLabelText(/full name/i), 'Test Student');
  await user.type(screen.getByLabelText(/university email/i), 'student@ucr.edu');
  await user.type(screen.getByLabelText(/^password$/i), password);
  await user.type(
    screen.getByLabelText(/confirm password/i),
    confirmPassword,
  );
}

describe('SignupPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSignUp.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows an error when passwords do not match', async () => {
    const user = userEvent.setup();

    renderSignupPage();

    await fillSignupForm(user, 'password123', 'different123');

    await user.click(
      screen.getByRole('button', { name: /create account/i }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Passwords do not match.',
    );

    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('shows an error when the password is too short', async () => {
    const user = userEvent.setup();

    renderSignupPage();

    await fillSignupForm(user, '12345', '12345');

    await user.click(
      screen.getByRole('button', { name: /create account/i }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Password must be at least 6 characters.',
    );

    expect(mockSignUp).not.toHaveBeenCalled();
  });

  it('shows an error when Supabase signup fails', async () => {
    const user = userEvent.setup();

    mockSignUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'User already registered' },
    });

    renderSignupPage();

    await fillSignupForm(user);

    await user.click(
      screen.getByRole('button', { name: /create account/i }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'User already registered',
    );

    expect(mockSignUp).toHaveBeenCalled();
  });

  it('creates an account without sending a role', async () => {
    const user = userEvent.setup();

    mockSignUp.mockResolvedValue({
      data: {
        user: { id: 'student-123' },
        session: { access_token: 'test-token' },
      },
      error: null,
    });

    renderSignupPage();

    await fillSignupForm(user);

    await user.click(
      screen.getByRole('button', { name: /create account/i }),
    );

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'student@ucr.edu',
        password: 'password123',
        options: {
          data: {
            full_name: 'Test Student',
          },
        },
      });
    });

    expect(mockSignUp.mock.calls[0][0].options.data).not.toHaveProperty(
      'role',
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Account created successfully!',
    );
  });
});