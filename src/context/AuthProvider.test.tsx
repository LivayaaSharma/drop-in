import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useContext } from 'react';
import { AuthProvider } from './AuthProvider';
import { AuthContext } from './AuthContext';

// Mock Supabase requests and authentication functions.
const {
  mockGetSession,
  mockOnAuthStateChange,
  mockSignOut,
  mockSelect,
  mockEq,
  mockSingle,
  mockUnsubscribe,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockOnAuthStateChange: vi.fn(),
  mockSignOut: vi.fn(),
  mockSelect: vi.fn(),
  mockEq: vi.fn(),
  mockSingle: vi.fn(),
  mockUnsubscribe: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signOut: mockSignOut,
    },
    from: vi.fn(() => ({
      select: mockSelect,
    })),
  },
}));

// Component that displays the current authentication information.
function TestConsumer() {
  const auth = useContext(AuthContext);

  if (!auth) {
    throw new Error('AuthContext is missing');
  }

  return (
    <div>
      <p>Loading: {String(auth.loading)}</p>
      <p>User: {auth.user?.id ?? 'No user'}</p>
      <p>Role: {auth.profile?.role ?? 'No profile'}</p>

      <button onClick={auth.signOut}>Log out</button>
    </div>
  );
}

function renderAuthProvider() {
  return render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockGetSession.mockResolvedValue({
      data: { session: null },
    });

    mockSelect.mockReturnValue({
      eq: mockEq,
    });

    mockEq.mockReturnValue({
      single: mockSingle,
    });

    mockOnAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: mockUnsubscribe,
        },
      },
    });

    mockSignOut.mockResolvedValue({
      error: null,
    });
  });

  it('starts with no user when there is no existing session', async () => {
    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByText('Loading: false')).toBeInTheDocument();
    });

    expect(screen.getByText('User: No user')).toBeInTheDocument();
    expect(screen.getByText('Role: No profile')).toBeInTheDocument();
  });

  it('loads the existing user session and profile', async () => {
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'student-123' },
        },
      },
    });

    mockSingle.mockResolvedValue({
      data: {
        id: 'student-123',
        full_name: 'Test Student',
        email: 'student@ucr.edu',
        role: 'student',
      },
      error: null,
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByText('User: student-123')).toBeInTheDocument();
      expect(screen.getByText('Role: student')).toBeInTheDocument();
      expect(screen.getByText('Loading: false')).toBeInTheDocument();
    });

    expect(mockGetSession).toHaveBeenCalled();
    expect(mockSingle).toHaveBeenCalled();
  });

  it('clears the profile when the user logs out', async () => {
    const user = userEvent.setup();

    mockGetSession.mockResolvedValue({
      data: {
        session: {
          user: { id: 'student-123' },
        },
      },
    });

    mockSingle.mockResolvedValue({
      data: {
        id: 'student-123',
        full_name: 'Test Student',
        email: 'student@ucr.edu',
        role: 'student',
      },
      error: null,
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByText('Role: student')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /log out/i }));

    await waitFor(() => {
      expect(screen.getByText('Role: No profile')).toBeInTheDocument();
    });

    expect(mockSignOut).toHaveBeenCalled();
  });

  it('unsubscribes from authentication changes when unmounted', async () => {
    const { unmount } = renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByText('Loading: false')).toBeInTheDocument();
    });

    unmount();

    expect(mockUnsubscribe).toHaveBeenCalled();
  });
});