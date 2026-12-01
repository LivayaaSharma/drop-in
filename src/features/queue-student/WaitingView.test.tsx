import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WaitingView from './WaitingView';

// WaitingView wires itself to a shared in-memory FakeQueueService seeded with our
// mock data: the current student (CURRENT_STUDENT_ID) is the 2nd of three waiting
// students in session oh-1. These tests assert what that student sees on screen.
//
// Order note: the last test clicks Leave, which mutates the shared service, so it
// is deliberately placed last. The earlier tests only read or use local state.

describe('WaitingView', () => {
  it('shows the student their position and who is ahead', () => {
    render(<WaitingView />);
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('1 person ahead of you')).toBeInTheDocument();
  });

  it('shows the student their topic and question', () => {
    render(<WaitingView />);
    expect(screen.getByText('useEffect cleanup')).toBeInTheDocument();
    expect(
      screen.getByText(/subscription listener keeps firing twice/i)
    ).toBeInTheDocument();
  });

  it('offers Edit and Leave while waiting', () => {
    render(<WaitingView />);
    expect(screen.getByRole('button', { name: 'Edit question' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Leave line' })).toBeInTheDocument();
  });

  it('reveals an editable field with the current question when Edit is clicked', async () => {
    const user = userEvent.setup();
    render(<WaitingView />);

    await user.click(screen.getByRole('button', { name: 'Edit question' }));

    expect(screen.getByRole('textbox')).toHaveValue(
      'My subscription listener keeps firing twice after re-render'
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });

  // LAST on purpose: leaving mutates the shared service.
  it('shows the left-the-line message after Leave is clicked', async () => {
    const user = userEvent.setup();
    render(<WaitingView />);

    await user.click(screen.getByRole('button', { name: 'Leave line' }));

    expect(await screen.findByText(/You left the line/i)).toBeInTheDocument();
  });
});
